// The golden toad: its fight, its death and its key, the golden door, and its sleep (decisions
// 155 to 193, as the main game has them).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { los } from '../src/fov.js';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { reaches } from '../src/levels/load.js';
import { chebyshev } from '../src/path.js';
import { masksOf, inTheLight, DIRS, STEP, S, idx, TOAD, toadIn } from './helpers.mjs';

const WORM = 5; // level 1's worm ground, the toad's room (east of where you land)

const texts = (g, from) => g.log.filter((l) => l.id >= from).map((l) => l.text);
const open = (c) => c === 'floor' || c === 'grass';
const labels = (g) => view(g).event.options.map((o) => o.label);

// A game in the toad's room, you a straight step from the toad and in its sight.
function atToad(seed = 21) {
  const g = newGame({ seed });
  g.hp = g.maxHp = 100000;
  g.room = WORM;
  const room = currentRoom(g);
  const t = toadIn(room);
  const opaque = masksOf(room.t).opaque;
  let spot = null;
  for (const [dx, dy] of DIRS.map((d) => STEP[d])) {
    const [x, y] = [t.x + dx, t.y + dy];
    if (!spot && open(room.t[idx(x, y)]) && los(opaque, x, y, t.x, t.y)) spot = [x, y];
  }
  assert.ok(spot, 'a spot by the toad');
  [g.x, g.y] = spot;
  return { g, room, t };
}

// Walk into the toad from beside it.
function intoToad(g, t) {
  const dir = DIRS.find((d) => g.x + STEP[d][0] === t.x && g.y + STEP[d][1] === t.y);
  assert.ok(dir, 'beside the toad');
  return act(g, { type: 'move', dir });
}

test('the awake toad fights with its numbers; when you die it is back where it slept, still awake', () => {
  const { g, room, t } = atToad();
  const home = { ...t.home };
  t.asleep = false;
  t.calm = false;
  g.hp = g.maxHp = 3;
  let hits = 0;
  let died = false;
  for (let k = 0; k < 200 && !died; k++) {
    const ev = act(g, { type: 'wait' });
    for (const e of ev) {
      if (e.type === 'attack' && e.by === 'toad' && e.hit) {
        hits++;
        assert.equal(e.dmg, TOAD().blow.much);
      }
    }
    died = ev.some((e) => e.type === 'death');
  }
  assert.ok(died && hits > 0);
  assert.ok(g.log.some((l) => l.text === TEXT.animals.log.toadHits(TOAD().blow.much)));
  assert.equal(t.asleep, false, 'awake and bloodthirsty when you come back (191)');
  assert.equal(t.lastSeen, null);
  assert.deepEqual([t.x, t.y], [home.x, home.y]);
  assert.equal(toadIn(room), t);
  // and you woke beside your bed, at the top
  assert.equal(g.depth, 0);
});

test('the toad dies; its corpse holds the golden key, which was inside it', () => {
  const { g, room, t } = atToad();
  t.hp = 1;
  // a blade: a blunt last blow (fists) knocks it out (part 08 E7)
  g.items.push({ key: 'dagger', at: 'hand', inHand: true });
  intoToad(g, t);
  assert.equal(view(g).event.id, 'toad');
  const ev = act(g, { type: 'choose', index: labels(g).indexOf(TEXT.animals.toad.attack) }); // asleep: a sure hit
  assert.ok(ev.some((e) => e.type === 'kill'));
  assert.equal(toadIn(room), null);
  assert.ok(g.log.some((l) => l.text === TEXT.animals.log.toadDies));
  const corpse = room.corpses.find((c) => c.x === t.x && c.y === t.y);
  assert.deepEqual(corpse.items, [{ key: 'key' }]);
  assert.equal(corpse.kind, 'goldenToad');
});

test('the golden door: locked without the key, opens with it on both its sides, and then the stairs can be reached', () => inTheLight(() => {
  const g = newGame({ seed: 9 });
  g.hp = g.maxHp = 100000;
  g.room = WORM;
  const room = currentRoom(g);
  room.animals = [];
  const tower = g.level.places[2];
  const st = g.level.stairs.find((s) => s.way === 'down');
  assert.deepEqual([st.place, st.x, st.y], [2, 6, 3], 'the stairs in the tower\'s east wall');
  // the step before the door, in the worm ground: from there the stairs can't be reached
  const door = [3, 0];
  [g.x, g.y] = [3, 1];
  assert.ok(!reaches(g.level, { place: WORM, x: g.x, y: g.y }, 2, st.x, st.y, { locked: true }));
  const turn = g.turn;
  let from = g.nextLogId;
  assert.deepEqual(act(g, { type: 'move', dir: 'n' }), []);
  assert.deepEqual(texts(g, from), [TEXT.items.log.golddoorLocked]);
  assert.equal(g.turn, turn);
  assert.equal(room.t[idx(...door)], 'golddoor');
  g.items.push({ key: 'key', inHand: false });
  from = g.nextLogId;
  const ev = act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(ev[0], { type: 'unlock', x: 3, y: 0 });
  assert.deepEqual(texts(g, from), [TEXT.items.log.golddoorOpens]);
  assert.equal(g.turn, turn + 1);
  assert.equal(room.t[idx(...door)], 'opendoor');
  assert.equal(tower.t[idx(3, 6)], 'opendoor', 'open on the tower\'s side too');
  assert.equal(room.pass.n.kind, 'open');
  assert.ok(g.items.some((it) => it.key === 'key'), 'the key is kept');
  assert.ok(reaches(g.level, { place: WORM, x: g.x, y: g.y }, 2, st.x, st.y, { locked: true }), 'the stairs, through it');
  // and holding on it now: a gap's ground, as any open door
  from = g.nextLogId;
  act(g, { type: 'observe', x: 3, y: 0 });
  assert.equal(texts(g, from).length, 1);
  // through it, into the tower
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.room, g.x, g.y], [2, 3, 5]);
}));

test('woken, the toad is against you until it has not seen you for its sleepsAfter turns', () => {
  const { g, t } = atToad();
  intoToad(g, t);
  for (let i = 0; i < 4; i++) act(g, { type: 'choose', index: 0 }); // listen until it wakes
  assert.equal(t.asleep, false);
  assert.equal(t.calm, false);
  act(g, { type: 'back' });
  // away from its room for a while
  const away = g.level.arrive.place;
  assert.notEqual(away, WORM);
  g.room = away;
  [g.x, g.y] = [g.level.arrive.x, g.level.arrive.y];
  const woke = t.sawAt;
  while (g.turn < woke + TOAD().hostile.sleepsAfter - 2) act(g, { type: 'wait' });
  assert.ok(!t.asleep && !t.calm, 'not yet');
  for (let k = 0; k < 4; k++) act(g, { type: 'wait' });
  // long enough out of its sight: its anger is over (with a life of its own, it goes about its day)
  assert.ok(t.asleep || t.calm, 'no longer against you');
  assert.equal(t.stirred, false);
});

test('holding on the toad says its plain line, and never opens its page', () => {
  const { g, t } = atToad();
  const turn = g.turn;
  const from = g.nextLogId;
  act(g, { type: 'observe', x: t.x, y: t.y });
  assert.equal(view(g).event, null);
  assert.equal(g.turn, turn + 1);
  assert.match(texts(g, from)[0], /^toad, sleeping, /);
  assert.ok(chebyshev(g.x, g.y, t.x, t.y) === 1);
  assert.equal(S, 7);
});
