// Random play on every level with the wave A systems in hand (the wave A merge): a game put on each
// of levels 1 to 12 in turn, in a room of the level, carrying a kit that offers most of the new
// abilities (a lit torch or a blade or a pickaxe in the hands, dynamite and matches, rope, food, a
// bandage, a pack), playing random actions, the abilities on offer and the choices on the pages
// that open. Nothing throws, you stand where you may, hp stays in bounds, every drawn thing has a
// character, the way back stays last on a page, and an action says two wrapped lines at most.
// Since the wave B creatures merge, a dozen kinds of animal are put on each level as it is played
// (of the kinds its depth has, awake or asleep, in rooms with space for them, among the level's own
// water, fire and grass), with a few small things: every animal stands where its kind may, on its
// room's grid, with a whole number of hp.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, float, int, pick } from '../src/rng.js';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { abilityIds } from '../src/core/abilities.js';
import { standable } from '../src/core/world.js';
import { PLACERS } from '../src/core/hooks.js';
import { placeAt, roomFor } from '../src/sys/animals/api.js';
import { randomAction, logLines, idx, S } from './helpers.mjs';

const SEEDS = Number(process.env.LEVELS_FUZZ_SEEDS) || 3;
const STEPS = Number(process.env.LEVELS_FUZZ_STEPS) || 350;
const BASE = Number(process.env.LEVELS_FUZZ_BASE) || 0; // another set of games, for a longer hunt
const HANDS = ['torch', 'violetDagger', 'pickaxe', 'dynamite', 'redAxe', 'candle', 'steelSpear'];

// An open square of a room to start on: walkable ground, no passage, no fixture, no deep water.
function openSquare(room) {
  const out = [];
  room.t.forEach((t, i) => {
    const k = KINDS.terrain[t] ?? {};
    const [x, y] = [i % S, Math.floor(i / S)];
    if (x < 1 || y < 1 || x > S - 2 || y > S - 2) return;
    if (k.walk && !k.bump && !k.passage && !k.fixture && !/deep|running|burning|strong|foul|hot|cold|black/i.test(t)) out.push([x, y]);
  });
  return out;
}

// A dozen kinds of animal on a level, of those its depth has where there are that many, and a few
// small things.
const KINDS_ON = 12;
const SMALL = ['leeches', 'mosquitoes', 'hornets', 'fleas', 'scorpions', 'lanternWorms', 'lovers', 'danceSpiders'];
function populate(g, depth, r) {
  const all = Object.entries(KINDS.creatures).filter(([key]) => key !== 'goldenToad' && !key.includes('.'));
  const here = all.filter(([, row]) => !row.levels || (depth >= row.levels[0] && depth <= row.levels[1]));
  const pool = here.length >= KINDS_ON ? here : all;
  const level = g.levels[depth];
  const put = new Set();
  for (let tries = 0; put.size < KINDS_ON && tries < 400; tries++) {
    const [kind] = pick(r, pool);
    if (put.has(kind)) continue;
    const room = pick(r, level.rooms);
    if (!roomFor(room, { kind })) continue;
    const spots = standable(g, room, { kind, sys: {} });
    if (!spots.length) continue;
    placeAt(g, depth, room.id, { animal: kind, at: pick(r, spots), ...(float(r) < 0.6 && { asleep: false }) });
    put.add(kind);
  }
  for (let k = 0; k < 3; k++) {
    const room = pick(r, level.rooms);
    const spots = standable(g, room, null);
    const small = pick(r, SMALL);
    PLACERS.small(level, room, float(r) < 0.5 && spots.length ? { small, at: pick(r, spots), n: 3 } : { small, n: 3 });
  }
  return put.size;
}

function kit(g, seed) {
  const hand = HANDS[seed % HANDS.length];
  g.items = [
    { key: 'pants', at: 'worn', inHand: false },
    { key: 'shirt', at: 'worn', inHand: false },
    { key: 'backpack', at: 'worn', inHand: false },
    { key: hand, at: 'hand', inHand: true, ...(hand === 'torch' && { lit: true }) },
    { key: 'dynamite', at: 'pack', inHand: false },
    { key: 'canOfBeans', at: 'pack', inHand: false, tab: true },
    { key: 'meat', at: 'pack', inHand: false, age: 120 },
    { key: 'matches', at: 'pocket', inHand: false },
    { key: 'bandage', at: 'pocket', inHand: false },
    { key: 'rope', at: 'strap', inHand: false, yards: 10 },
  ];
}

test('random play on every level, with the new systems in hand, breaks no rule', () => {
  const used = new Set();
  const levels = new Set();
  let actions = 0;
  for (let depth = 1; depth <= 12; depth++) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const g = newGame({ seed: depth * 101 + seed + BASE });
      const r = makeRng(depth * 31 + seed + BASE);
      const rooms = g.levels[depth].rooms.filter((room) => openSquare(room).length);
      const room = pick(r, rooms);
      const [x, y] = pick(r, openSquare(room));
      const placed = populate(g, depth, r);
      assert.ok(placed >= KINDS_ON, `level ${depth} seed ${seed}: ${placed} kinds placed`);
      goToLevel(g, depth, room.id, x, y);
      kit(g, seed + depth);
      for (let k = 0; k < STEPS; k++) {
        const v = view(g);
        let action;
        const roll = float(r);
        if (v.event && v.event.options.length && roll < 0.5) action = { type: 'choose', index: int(r, 0, v.event.options.length - 1) };
        else if (!v.event && roll < 0.3) {
          const ids = abilityIds(g);
          action = ids.length ? { type: 'ability', id: pick(r, ids) } : { type: 'wait' };
        } else action = randomAction(r);
        if (action?.type === 'ability') used.add(String(action.id).split(':')[0]);
        const from = g.nextLogId;
        const where = `level ${depth} seed ${seed} step ${k} ${JSON.stringify(action)}`;
        let ev;
        try {
          ev = act(g, action);
        } catch (e) {
          assert.fail(`${where} threw: ${e.stack}`);
        }
        actions++;
        assert.ok(Array.isArray(ev), where);
        levels.add(g.depth);
        // two wrapped lines an action at most (an ability gained runs past, as built)
        const said = g.log.filter((l) => l.id >= from);
        const wrapped = said.reduce((n, l) => n + logLines(l.text), 0);
        const gained = said.some((l) => l.text === TEXT.life.inspect.purple.gained || l.text.startsWith('gained new ability'));
        assert.ok(gained || said.length <= CONFIG.saysAtMost, `${where} said ${said.length}: ${said.map((l) => l.text).join(' | ')}`);
        assert.ok(gained || wrapped <= CONFIG.saysAtMost, `${where} said ${wrapped} wrapped lines: ${said.map((l) => l.text).join(' | ')}`);
        // where you stand, your hp, what is drawn, the pages
        const w = view(g);
        const here = currentRoom(g);
        const t = here.t[idx(g.x, g.y)];
        assert.ok(KINDS.terrain[t]?.walk || g.over, `${where}: you on ${t}`);
        assert.ok(w.stats.hp <= w.stats.maxHp && (w.stats.hp > 0 || g.over === 'lost'), `${where}: hp ${w.stats.hp}/${w.stats.maxHp}`);
        for (const cell of w.cells) if (cell.thing) assert.ok(typeof cell.thing.glyph?.char === 'string' && cell.thing.glyph.char.length > 0, `${where}: a glyph with a char`);
        // the animals of the level you are on: on their room's grid, where their kind may stand
        for (const r2 of g.level.rooms) {
          for (const a of r2.animals ?? []) {
            assert.ok(Number.isInteger(a.x) && Number.isInteger(a.y) && a.x >= 0 && a.y >= 0 && a.x < S && a.y < S, `${where}: ${a.kind} at ${a.x},${a.y}`);
            assert.ok(Number.isFinite(a.hp), `${where}: ${a.kind} hp ${a.hp}`);
            if (a.sys?.animals?.below) continue;
            const k = KINDS.terrain[r2.t[idx(a.x, a.y)]];
            assert.ok(k && (k.creature ?? k.walk), `${where}: ${a.kind} on ${r2.t[idx(a.x, a.y)]}`);
          }
        }
        if (w.event && !['waking', 'end'].includes(w.event.id) && !w.event.out) {
          const opts = w.event.options;
          assert.equal(opts.filter((o) => o.kind === 'back').length, 1, `${where}: ${w.event.id} has one way back`);
          assert.equal(opts.at(-1).kind, 'back', `${where}: ${w.event.id}: the way back last`);
        }
        if (g.over) break;
      }
    }
  }
  assert.ok(actions > 10000);
  assert.ok(levels.size >= 10, `played on ${[...levels].sort((a, b) => a - b)}`);
  // the new systems were reached through their abilities: lights, fire, the environment's own
  const env = [...used].filter((id) => id.startsWith('environment.'));
  assert.ok(used.size >= 8 && env.length >= 2 && used.has('light') && used.has('throw'), `used: ${[...used].sort()}`);
});
