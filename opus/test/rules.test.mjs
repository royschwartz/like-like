// The rules of moving and of the menus, in the one game there is (the archived original's tests
// went with its code, December 6).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { BACK } from '../src/core/pages.js';
import { findSpot, plainFloor, isLegalToadCell, STEP, DIRS, OPP, S, idx, ARRIVAL, DOOR } from './helpers.mjs';

const tough = (g) => {
  g.hp = g.maxHp = 100000;
};
const slot = (s) => ({ label: s.label, kind: s.kind, disabled: s.disabled, ...(s.assumed && { assumed: true }) });

test('unknown actions are ignored', () => {
  const g = newGame({ seed: 3 });
  const before = view(g);
  for (const a of [null, undefined, 5, {}, { type: 'fly' }, { type: 'move', dir: 'up' }, { type: 'menu', id: 'x' }, { type: 'choose', index: 1 }, { type: 'back' }, { type: 'use' }, { type: 'pick', index: 0 }]) {
    assert.deepEqual(act(g, a), []);
  }
  assert.deepEqual(view(g), before);
});

test('bumping a wall takes no turn and returns nothing', () => {
  const g = newGame({ seed: 4 });
  const room = currentRoom(g);
  let dir = null;
  const at = findSpot(g, (x, y, r) => {
    if (!plainFloor(r, x, y)) return false;
    dir = DIRS.find((d) => r.t[idx(x + STEP[d][0], y + STEP[d][1])] === 'wall');
    return !!dir;
  });
  [g.x, g.y] = at;
  const before = view(g);
  assert.deepEqual(act(g, { type: 'move', dir }), []);
  assert.deepEqual(view(g), before);
  assert.equal(room.t[idx(at[0] + STEP[dir][0], at[1] + STEP[dir][1])], 'wall');
});

test('gaps: arrive on the matching square; the room you left stays as it was', () => {
  const g = newGame({ seed: 5 });
  tough(g);
  const room0 = currentRoom(g);
  const d = 'e';
  assert.notEqual(room0.nb[d], null);
  [g.x, g.y] = ARRIVAL[d];
  g.level.rooms[room0.nb[d]].toad = null;
  const ev = act(g, { type: 'move', dir: d });
  assert.deepEqual(ev[0], { type: 'room', dir: d });
  let v = view(g);
  assert.equal(v.room.id, room0.nb[d]);
  assert.deepEqual([v.player.x, v.player.y], ARRIVAL[OPP[d]]);
  assert.equal(v.cells[idx(...DOOR[OPP[d]])].t, 'door');
  const snapshot = structuredClone(room0);
  for (let k = 0; k < 8; k++) act(g, { type: 'wait' });
  assert.deepEqual(room0, snapshot, 'the room you left did not change');
  // and back
  [g.x, g.y] = ARRIVAL[OPP[d]];
  act(g, { type: 'move', dir: OPP[d] });
  v = view(g);
  assert.equal(v.room.id, room0.id);
  assert.deepEqual([v.player.x, v.player.y], ARRIVAL[d]);
  for (let i = 0; i < S * S; i++) if (snapshot.seen[i]) assert.notEqual(v.cells[i].state, 'unknown');
});

test('the toad never stands on gaps, the squares just inside them, or you, even when you wait just inside one', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const g = newGame({ seed });
    tough(g);
    g.room = g.level.toadRoom;
    const room = currentRoom(g);
    const d = DIRS.find((k) => room.nb[k] !== null);
    room.toad.asleep = false;
    [g.x, g.y] = ARRIVAL[d];
    for (let k = 0; k < 40 && room.toad; k++) {
      act(g, { type: 'wait' });
      if (g.room !== g.level.toadRoom) break;
      if (room.toad) assert.ok(isLegalToadCell(g, room), `seed ${seed} turn ${k}`);
    }
  }
});

test('the settings menu: toggling, the look, restart, and nothing passes time', () => {
  const g = newGame({ seed: 14 });
  act(g, { type: 'menu', id: 'sys' });
  let v = view(g);
  assert.equal(v.menu.title, TEXT.button.sys);
  assert.deepEqual(v.menu.options, [
    { label: TEXT.menu.restart, kind: 'action', disabled: false },
    { label: TEXT.menu.lookDark, kind: 'action', disabled: false },
    { label: TEXT.menu.outlines(CONFIG.outlines.start), kind: 'action', disabled: false },
    slot(BACK),
  ]);
  const turn = g.turn;
  assert.deepEqual(act(g, { type: 'wait' }), [], 'wait does nothing with a menu open');
  assert.equal(g.turn, turn);
  assert.deepEqual(act(g, { type: 'choose', index: 1 }), [{ type: 'look', look: 'dark' }]);
  v = view(g);
  assert.equal(v.look, 'dark');
  assert.equal(v.menu.id, 'sys');
  assert.equal(v.menu.options[1].label, TEXT.menu.lookPaper);
  act(g, { type: 'menu', id: 'sys' });
  assert.equal(view(g).menu, null, 'the same button closes it');
  // play a little, then restart
  for (let k = 0; k < 5; k++) act(g, { type: 'wait' });
  const old = view(g);
  const lastId = old.log[old.log.length - 1].id;
  act(g, { type: 'menu', id: 'sys' });
  assert.deepEqual(act(g, { type: 'choose', index: 0 }), [{ type: 'restart' }]);
  v = view(g);
  assert.notEqual(v.seed, old.seed);
  assert.equal(v.look, 'dark', 'the look is kept');
  assert.equal(v.turn, 0);
  assert.equal(v.depth, 1);
  assert.equal(v.menu, null);
  assert.equal(v.stats.hp, CONFIG.body.player.hp);
  assert.deepEqual(v.log.map((l) => l.text), [TEXT.log.descend[g.level.entrance.ground]]);
  assert.ok(v.log[0].id > lastId, 'log ids keep going up');
  // the same seed restarts the same way
  const h = newGame({ seed: 14 });
  act(h, { type: 'menu', id: 'sys' });
  act(h, { type: 'choose', index: 0 });
  assert.deepEqual(view(h).cells, v.cells);
});

test('a corpse: its menu, eat and take items and back; stepping off closes it', () => {
  const g = newGame({ seed: 10 });
  const turn = g.turn;
  currentRoom(g).corpses.push({ x: g.x, y: g.y, items: [] });
  act(g, { type: 'context' });
  assert.equal(view(g).menu.id, 'corpse');
  assert.deepEqual(view(g).menu.options.map((o) => o?.label ?? null), [TEXT.menu.eat, TEXT.menu.takeItems, null, TEXT.menu.back]);
  act(g, { type: 'move', dir: 'n' }); // stepping off closes it
  assert.equal(view(g).menu, null);
  assert.ok(g.turn > turn);
});

test('the settings menu: the lines round the buttons, a step at a time, round to none, kept on restart', () => {
  const g = newGame({ seed: 14 });
  assert.equal(view(g).outlines, CONFIG.outlines.start);
  act(g, { type: 'menu', id: 'sys' });
  const seen = [];
  for (let k = 0; k <= CONFIG.outlines.levels; k++) {
    const turn = g.turn;
    const ev = act(g, { type: 'choose', index: 2 });
    assert.equal(g.turn, turn, 'it takes no time');
    assert.equal(view(g).menu.id, 'sys', 'the menu stays open to step again');
    seen.push(ev[0].outlines);
    assert.deepEqual(ev, [{ type: 'outlines', outlines: view(g).outlines }]);
    assert.equal(view(g).menu.options[2].label, TEXT.menu.outlines(view(g).outlines));
  }
  const n = CONFIG.outlines.levels;
  assert.deepEqual(seen, Array.from({ length: n + 1 }, (_, k) => (CONFIG.outlines.start + k + 1) % (n + 1)));
  act(g, { type: 'choose', index: 2 });
  const kept = view(g).outlines;
  act(g, { type: 'choose', index: 0 }); // restart
  assert.equal(view(g).outlines, kept, 'kept, as the look is');
  assert.equal(TEXT.menu.outlines(0), 'outlines off');
  assert.equal(newGame({ seed: 1, outlines: 3 }).outlines, 3);
  assert.equal(newGame({ seed: 1, outlines: 99 }).outlines, CONFIG.outlines.start, 'out of range: the start');
});

test('the wait action: one turn, with no menu or page open', () => {
  const g = newGame({ seed: 12 });
  const turn = g.turn;
  act(g, { type: 'wait' });
  assert.equal(g.turn, turn + 1);
  act(g, { type: 'menu', id: 'psy' });
  assert.deepEqual(act(g, { type: 'wait' }), []);
  assert.equal(g.turn, turn + 1);
});
