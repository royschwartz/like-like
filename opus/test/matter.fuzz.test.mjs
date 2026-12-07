// Random play on every level with part 04 in hand: plants growing where you stand, a squeezer with
// charge and a helping in its hopper, vessels holding essences (one with a stone steeped), stones,
// special things and herbs carried, a puddle and a tainted pool, an essence gas let out. Nothing
// throws, hp stays in bounds, and an action says two wrapped lines at most.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, float, int, pick } from '../src/rng.js';
import { newGame, act, view } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS, PLACERS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { abilityIds } from '../src/core/abilities.js';
import { setTerrain } from '../src/core/world.js';
import { essenceLiquid, pour, letOut } from '../src/sys/matter/api.js';
import { randomAction, logLines, S } from './helpers.mjs';

const STEPS = Number(process.env.MATTER_FUZZ_STEPS) || 150;
const SEEDS = Number(process.env.MATTER_FUZZ_SEEDS) || 1;
const PLANTS = Object.entries(KINDS.materials).filter(([, r]) => ['plant', 'fungus'].includes(r.sort)).map(([k]) => k);
const CARRY = ['kingHerb', 'ditimo', 'lupana', 'fullRoot', 'illioris', 'moonMilk', 'cobweb', 'thread', 'starDrop', 'fireStone', 'moonStone', 'toadStone', 'lionHerb', 'birdFlower', 'breathMoss', 'ash', 'leeches', 'roundFish'];
const COLOURS = ['red', 'flesh', 'deep-green', 'light-green', 'light-yellow', 'deep-yellow', 'deep-blue', 'light-blue', 'violet', 'black', 'white'];

function openSquares(room) {
  const out = [];
  room.t.forEach((t, i) => {
    const k = KINDS.terrain[t] ?? {};
    const [x, y] = [i % S, Math.floor(i / S)];
    if (x < 1 || y < 1 || x > S - 2 || y > S - 2) return;
    if (k.walk && !k.bump && !k.passage && !k.fixture && !/deep|running|burning|strong|foul|hot|cold|black/i.test(t)) out.push([x, y]);
  });
  return out;
}

test('random play on every level with matter in hand breaks no rule', () => {
  let actions = 0;
  for (let depth = 1; depth <= 12; depth++) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const g = newGame({ seed: depth * 7 + seed });
      const r = makeRng(depth * 13 + seed);
      const level = g.levels[depth];
      const rooms = level.rooms.filter((room) => openSquares(room).length >= 4);
      const room = pick(r, rooms);
      const spots = openSquares(room);
      // plants on the room's open ground, one of them where you stand
      for (let k = 0; k < 4; k++) PLACERS.plant(level, room, { plant: pick(r, PLANTS), at: pick(r, spots) });
      const [x, y] = spots[0];
      PLACERS.plant(level, room, { plant: pick(r, PLANTS), at: [x, y] });
      // a squeezer beside you, with charge and a helping
      const [sx, sy] = spots.find(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) === 1) ?? spots[1];
      const i = sy * 7 + sx;
      setTerrain(room, i, 'squeezer');
      room.fx[i] = { kind: 'squeezer', x: sx, y: sy, under: 'floor', items: [{ key: pick(r, ['worms', 'kingHerb', 'pebble', 'hangedRoot']) }], battery: { charges: 8 } };
      pour(g, room, ...pick(r, spots), essenceLiquid(pick(r, COLOURS), 'plain', 1));
      goToLevel(g, depth, room.id, x, y);
      letOut(g, room, pick(r, COLOURS), 'slight', 1);
      g.items = [
        { key: 'pants', at: 'worn', inHand: false, pockets: 3 },
        { key: 'vial', at: 'hand', inHand: true, liquid: essenceLiquid(pick(r, COLOURS), 'plain', 1) },
        { key: 'jar', at: 'pocket', inHand: false, liquid: essenceLiquid(pick(r, COLOURS), 'heavy', 2), stone: 'moonStone' },
        { key: 'canister', at: 'pocket', inHand: false, liquid: essenceLiquid(pick(r, COLOURS), 'plain', 1, true) },
        { key: 'pot', at: 'pocket', inHand: false, liquid: { what: 'shallowWater', color: 'light-blue', doses: 3 } },
        { key: 'torch', at: 'pocket', inHand: false, burnt: 600 },
        ...[0, 1, 2].map(() => ({ key: pick(r, CARRY), at: 'pocket', inHand: false, age: int(r, 0, 900) })),
      ];
      for (let k = 0; k < STEPS; k++) {
        const v = view(g);
        let action;
        const roll = float(r);
        if (v.event && v.event.options.length && roll < 0.55) action = { type: 'choose', index: int(r, 0, v.event.options.length - 1) };
        else if (!v.event && roll < 0.35) {
          const ids = abilityIds(g);
          action = ids.length ? { type: 'ability', id: pick(r, ids) } : { type: 'wait' };
        } else if (!v.event && roll < 0.5) action = { type: 'menu', id: 'inv' };
        else action = randomAction(r);
        const from = g.nextLogId;
        const where = `level ${depth} seed ${seed} step ${k} ${JSON.stringify(action)}`;
        try {
          act(g, action);
        } catch (e) {
          assert.fail(`${where} threw: ${e.stack}`);
        }
        actions++;
        // the same line twice running is one entry on the screen (counted, ×2: decision 351)
        const said = g.log.filter((l) => l.id >= from).filter((l, n, all) => n === 0 || all[n - 1].text !== l.text);
        const wrapped = said.reduce((n, l) => n + logLines(l.text), 0);
        const gained = said.some((l) => l.text === TEXT.life.inspect.purple.gained || l.text.startsWith('gained new ability'));
        assert.ok(gained || wrapped <= CONFIG.saysAtMost, `${where} said ${wrapped} wrapped lines: ${said.map((l) => l.text).join(' | ')}`);
        const w = view(g);
        assert.ok(w.stats.hp <= w.stats.maxHp && (w.stats.hp > 0 || g.over === 'lost'), `${where}: hp ${w.stats.hp}/${w.stats.maxHp}`);
        for (const cell of w.cells) for (const o of cell.over ?? []) assert.ok(typeof o.char === 'string' && o.char.length > 0, `${where}: an over glyph with a char`);
        if (g.over) break;
      }
    }
  }
  assert.ok(actions > 1000);
});
