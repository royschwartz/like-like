// Random play with magic on every level: every act known (dim or clear), five by heart and changed
// as play goes on, books carried, plenty of love; the acts done, hurried and with care, aimed at
// random squares, offerings toggled, books read. Nothing throws, an action says two wrapped lines
// at most, hp stays in bounds, the way back stays last on a page.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { abilityIds } from '../src/core/abilities.js';
import { statusLines as logLines } from '../src/core/log.js';
import { makeRng, float, int, pick } from '../src/rng.js';
import { ms } from '../src/sys/magic/state.js';
import { S, idx, randomAction } from './helpers.mjs';

const SEEDS = Number(process.env.MAGIC_FUZZ_SEEDS) || 2;
const STEPS = Number(process.env.MAGIC_FUZZ_STEPS) || 220;
const BASE = Number(process.env.MAGIC_FUZZ_BASE) || 0;
const ACTS = Object.keys(KINDS.acts);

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
function heart(g, r) {
  const m = ms(g);
  m.heart = [];
  while (m.heart.length < 5) {
    const a = pick(r, ACTS);
    if (!m.heart.includes(a)) m.heart.push(a);
  }
}

test('random play with every act known breaks no rule', () => {
  const used = new Set();
  let actions = 0;
  for (let depth = 1; depth <= 12; depth++) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const g = newGame({ seed: depth * 71 + seed + BASE });
      const r = makeRng(depth * 13 + seed + BASE);
      const room = pick(r, g.levels[depth].rooms.filter((rm) => openSquare(rm).length));
      const [x, y] = pick(r, openSquare(room));
      goToLevel(g, depth, room.id, x, y);
      g.items = [
        { key: 'pants', at: 'worn', inHand: false },
        { key: 'shirt', at: 'worn', inHand: false },
        { key: 'backpack', at: 'worn', inHand: false },
        { key: seed % 2 ? 'dagger' : 'meat', at: 'hand', inHand: true },
        { key: 'firstPrayerBook', at: 'pack', inHand: false },
        { key: 'pamphletAwareGaze', at: 'pocket', inHand: false },
        { key: 'matches', at: 'pocket', inHand: false },
        { key: 'vial', at: 'pocket', inHand: false, liquid: { what: 'essence', color: 'red', doses: 2 } },
        { key: 'rope', at: 'strap', inHand: false },
      ];
      g.love = 60;
      for (const a of ACTS) ms(g).known[a] = float(r) < 0.5 ? 'clear' : 'dim';
      heart(g, r);
      for (let k = 0; k < STEPS; k++) {
        if (k % 60 === 59) heart(g, r);
        const v = view(g);
        let action;
        const roll = float(r);
        if (g.aiming && roll < 0.8) action = { type: 'travel', x: int(r, 0, S - 1), y: int(r, 0, S - 1) };
        else if (v.event && v.event.options.length && roll < 0.6) action = { type: 'choose', index: int(r, 0, v.event.options.length - 1) };
        else if (!v.event && roll < 0.5) {
          const ids = abilityIds(g).filter((id) => id.startsWith('magic.'));
          action = ids.length ? { type: 'ability', id: pick(r, ids) } : { type: 'menu', id: 'act' };
        } else action = randomAction(r);
        if (action?.type === 'ability') used.add(action.id);
        const from = g.nextLogId;
        const where = `level ${depth} seed ${seed} step ${k} ${JSON.stringify(action)} ${g.event?.id ?? ''}`;
        let ev;
        try {
          ev = act(g, action);
        } catch (e) {
          assert.fail(`${where} threw: ${e.stack}`);
        }
        actions++;
        assert.ok(Array.isArray(ev), where);
        const said = g.log.filter((l) => l.id >= from);
        const wrapped = said.reduce((n, l) => n + logLines(l.text), 0);
        const gained = said.some((l) => l.text === TEXT.life.inspect.purple.gained || l.text.startsWith('gained new ability'));
        assert.ok(gained || wrapped <= CONFIG.saysAtMost, `${where} said ${wrapped} wrapped lines: ${said.map((l) => l.text).join(' | ')}`);
        const w = view(g);
        assert.ok(w.stats.hp <= w.stats.maxHp && (w.stats.hp > 0 || g.over === 'lost'), `${where}: hp ${w.stats.hp}/${w.stats.maxHp}`);
        const t = currentRoom(g).t[idx(g.x, g.y)];
        assert.ok(KINDS.terrain[t]?.walk || g.over, `${where}: you on ${t}`);
        if (w.event && !['waking', 'end'].includes(w.event.id) && !w.event.out) {
          const opts = w.event.options;
          assert.equal(opts.filter((o) => o.kind === 'back').length, 1, `${where}: ${w.event.id} has one way back`);
          assert.equal(opts.at(-1).kind, 'back', `${where}: ${w.event.id}: the way back last`);
        }
        if (g.over) break;
      }
    }
  }
  assert.ok(actions > 3000);
  assert.ok(used.size >= 20, `acts done: ${used.size}`);
});
