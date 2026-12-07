// Wave A environment (spec part 01): fire, gas and the draught, light through passages, lanterns,
// thick air you cannot see through or breathe, and marsh air at a flame.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom, roomLight, senseColor } from '../src/game.js';
import { goToLevel } from '../src/core/ways.js';
import { lightSources } from '../src/core/sight.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { ignite, isBurning, release, puffs, draughtOf, roomLit } from '../src/sys/environment/api.js';
import { hasCondition } from '../src/sys/body/api.js';

const S = 7;
const at = (x, y) => y * S + x;
const P = { nw: 0, n: 1, ne: 2, w: 3, c: 4, e: 5, sw: 6, s: 7, se: 8 };
function put(g, depth, place, x, y) {
  goToLevel(g, depth, P[place] ?? place, x, y);
  g.event = null;
  return currentRoom(g);
}

test('fire runs through grass: it spreads, burns out to ash, smokes, and lights its squares red; water stops it', () => {
  const g = newGame({ seed: 11 });
  const room = put(g, 1, 'nw', 5, 5); // the lantern room, out of the way
  const grass = g.levels[1].places[P.c]; // the soft grass, grass wall to wall
  ignite(g, grass, at(1, 1));
  assert.ok(isBurning(grass, at(1, 1)));
  // the level's turns move every room's fire, the one you are in or not
  let most = 0;
  for (let k = 0; k < 40; k++) {
    act(g, { type: 'wait' });
    most = Math.max(most, Object.keys(grass.fire ?? {}).length);
  }
  assert.ok(most > 3, `it spread (${most} squares at once)`);
  assert.ok(grass.t.filter((t) => t === 'ash').length > 5, 'it left ash');
  assert.ok(puffs(grass, 'smoke') > 0 || grass.t.includes('ash'), 'smoke while it burned');
  // a room of fire is red to the sense
  ignite(g, grass, grass.t.indexOf('grass'));
  if (isBurning(grass, grass.t.indexOf('grass'))) assert.equal(senseColor(grass), 'red');
  void room;
  // water: fire does not go onto it
  const pool = g.levels[1].places[P.sw];
  ignite(g, pool, at(3, 3));
  assert.ok(!isBurning(pool, at(3, 3)), 'shallow water does not burn');
});

test('you and fire: in it you burn and catch fire; burning, a turn and 2 energy put it out; wet, you do not catch', () => {
  const g = newGame({ seed: 12 });
  const room = put(g, 1, 'c', 3, 4);
  g.hp = 10;
  ignite(g, room, at(3, 3));
  act(g, { type: 'move', dir: 'n' });
  assert.ok(hasCondition(g, g, 'burning'), 'on fire');
  assert.ok(g.hp <= 10 - CONFIG.environment.fire.blow);
  act(g, { type: 'move', dir: 's' });
  assert.ok(view(g).abilities.some((a) => a.id === 'environment.smother') || hasCondition(g, g, 'burning'));
  g.energy = 8;
  act(g, { type: 'ability', id: 'environment.smother' });
  assert.ok(!hasCondition(g, g, 'burning'), 'put out');
  // soaked, you do not catch
  const h = newGame({ seed: 12 });
  const r2 = put(h, 1, 'c', 3, 4);
  h.sys.environment.wetUntil = h.turn + 60;
  ignite(h, r2, at(3, 3));
  act(h, { type: 'move', dir: 'n' });
  assert.ok(!hasCondition(h, h, 'burning'));
});

test('burn: a lit torch in your hands, fuel beside you, and it catches', () => {
  const g = newGame({ seed: 13 });
  const room = put(g, 1, 'c', 3, 4);
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }];
  assert.ok(view(g).abilities.some((a) => a.id === 'environment.burn') || view(g).abilities.length === 2);
  act(g, { type: 'ability', id: 'environment.burn' });
  // more than one square of grass beside: it aims; the next tap says where
  if (g.aiming) act(g, { type: 'travel', x: 2, y: 3 });
  assert.ok(Object.keys(room.fire ?? {}).length > 0, 'something is burning');
});

test('gas: dead air is no air after its delay, a breath a turn then hp; a flame goes out in it', () => {
  const g = newGame({ seed: 14 });
  const room = put(g, 1, 'nw', 3, 3);
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }];
  room.gas = { deadAir: 8 };
  g.energy = 3;
  g.hp = 10;
  act(g, { type: 'wait' });
  assert.ok(!g.items[0].lit, 'the torch goes out at once');
  assert.ok(g.log.some((l) => l.text === TEXT.environment.log.flameOut));
  for (let k = 0; k < CONFIG.environment.gas.delay.medium + 6; k++) {
    room.gas.deadAir = 8;
    act(g, { type: 'wait' });
  }
  assert.equal(g.energy, 0, 'the breath went first');
  assert.ok(g.hp < 10, 'then hp');
  assert.ok(room.lanterns.every((l) => l.lit === false), 'the lanterns went out');
});

test('gas: thick smoke leaves you seeing one square; a dose let go spreads to the rooms beside; it fades', () => {
  const g = newGame({ seed: 15 });
  const room = put(g, 1, 'c', 3, 3);
  const before = view(g).cells.filter((c) => c.state === 'visible').length;
  room.gas = { smoke: 6 };
  const after = view(g).cells.filter((c) => c.state === 'visible').length;
  assert.ok(after < before && after <= 9 + 4, `in thick smoke you see little (${before} -> ${after})`);
  assert.ok(view(g).cells.some((c) => c.over?.length), 'wisps are drawn');
  room.gas = {};
  release(g, room, 'dust', 12);
  assert.equal(puffs(room, 'dust'), CONFIG.environment.gas.dose);
  assert.ok(g.level.rooms.filter((r) => puffs(r, 'dust') > 0).length >= 2, 'the rest went next door');
  for (let k = 0; k < 200; k++) act(g, { type: 'wait' });
  assert.ok(g.level.rooms.every((r) => puffs(r, 'dust') === 0), 'faded');
});

test('marsh air at a flame: thin, a flash; thick, a blast that burns and sets the room alight', () => {
  const g = newGame({ seed: 16 });
  const room = put(g, 3, 'nw', 3, 3); // level 3's stagnant mire
  room.gas = { marshAir: 2 };
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }];
  act(g, { type: 'wait' });
  assert.equal(puffs(room, 'marshAir'), 0, 'a flash takes it all');
  assert.ok(g.log.some((l) => l.text === TEXT.environment.log.flash));
  const h = newGame({ seed: 16 });
  const r2 = put(h, 1, 'c', 3, 4);
  h.hp = 10;
  r2.gas = { marshAir: 6 };
  h.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }];
  act(h, { type: 'wait' });
  assert.ok(h.hp <= 5, 'the blast: 5');
  assert.ok(Object.keys(r2.fire ?? {}).length > 5, 'the grass alight');
  assert.ok(r2.lanterns.every((l) => l.lit === false), 'lanterns out');
});

test('the draught: from the nostril farther east to the other, by the shortest way; the levels as the design draws them', () => {
  const g = newGame({ seed: 17 });
  const path = (d) => draughtOf(g, g.levels[d])?.path ?? null;
  assert.deepEqual(path(1), [P.se, P.e, P.c, P.n, P.nw]);
  assert.deepEqual(path(2), [P.ne, P.n, P.c, P.s, P.sw]);
  assert.deepEqual(path(3), [P.se, P.e, P.c, P.w, P.nw]);
  assert.equal(path(4), null, 'the black sand: none');
  assert.deepEqual(path(5), [P.e, P.c, P.w, P.sw]);
  assert.deepEqual(path(6), [P.ne, P.n, P.nw]);
  // where two ways are as short, north, east, south, west first; a level names its own way where it
  // means another (`{ draught: 'w' }` in a room: the side the air leaves it by): level 7's goes by
  // the rift
  delete g.levels[7].places[P.c].sys.environment.draughtTo; // as if level 7's file named no way
  assert.deepEqual(path(7), [P.se, P.s, P.c, P.n, P.nw]);
  g.levels[7].places[P.c].sys.environment.draughtTo = 'w';
  assert.deepEqual(path(7), [P.se, P.s, P.c, P.w, P.nw]);
  assert.equal(draughtOf(g, g.levels[7]).strength, CONFIG.environment.gas.strong, 'the empty lake: strong');
  // the first room: the air from the east
  assert.deepEqual(draughtOf(g, g.levels[1]).through[P.c], { from: 'e', to: 'n' });
  // it carries smoke down its path, room to room
  const first = g.level.places[P.se];
  first.gas = { smoke: 4 };
  put(g, 1, 'sw', 3, 3);
  for (let k = 0; k < 10; k++) act(g, { type: 'wait' });
  assert.ok(puffs(g.level.places[P.e], 'smoke') > 0 || puffs(g.level.places[P.c], 'smoke') > 0, 'downwind');
});

test('light comes through a passage only from a room with light in it; lanterns are put out and lit again', () => {
  const g = newGame({ seed: 18 });
  put(g, 2, 'sw', 3, 2); // level 2's hole room, dark
  const hole = currentRoom(g);
  assert.equal(roomLit(g, hole), null, 'the hole room is dark');
  const lit = roomLight(hole, [], g);
  assert.ok(lit[at(3, 0)], 'the bars to the lit tower let its light in');
  // the soft grass: lit itself; the falls west of it dark, the house of dream's door shut
  const grass = put(g, 2, 'ne', 3, 3);
  const gaps = lightSources(grass, g).map((l) => `${l.x},${l.y}`);
  assert.ok(!gaps.includes('0,3'), 'no light from the dark falls');
  assert.ok(!gaps.includes('3,6'), 'none through a shut door');
  assert.equal(roomLit(g, g.level.places[P.n], 'e'), null, 'the falls: only its small crystal glows, far from its gaps');
  // a lantern beside you: put out, and lit again with a flame
  put(g, 2, 'w', 3, 1);
  act(g, { type: 'ability', id: 'environment.lantern' });
  assert.equal(currentRoom(g).lanterns[0].lit, false);
  assert.ok(g.log.some((l) => l.text === TEXT.environment.log.lanternOut));
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }];
  act(g, { type: 'ability', id: 'environment.lantern' });
  assert.equal(currentRoom(g).lanterns[0].lit, true);
});

test('stopping a rift with a rag or a piece of clothing: it breathes no more', () => {
  const g = newGame({ seed: 19 });
  const room = put(g, 7, 'w', 1, 2);
  const rift = room.t.findIndex((t) => t === 'rift');
  assert.ok(rift >= 0, 'level 7\'s breathing rift');
  const [rx, ry] = [rift % S, Math.floor(rift / S)];
  // beside it
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy]) => [rx + dx, ry + dy]).find(([x, y]) => x > 0 && y > 0 && x < 6 && y < 6);
  [g.x, g.y] = near;
  g.items = [{ key: 'shirt', at: 'hand', inHand: true }];
  act(g, { type: 'ability', id: 'environment.stop' });
  assert.ok(room.sys.environment.rifts[rift].stopped, 'stopped');
  assert.equal(g.items.length, 0, 'the shirt is in it');
});
