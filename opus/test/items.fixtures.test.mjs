// Fixtures by square (F2): the bed, the chest, the closet and the machines keep their records in
// room.fx under their squares, so a level may hold any number; the refrigerator and the table stand
// in level 1's kitchen as stubs, the refrigerator running on its battery; below the chamber nothing
// heavy moves; things a level file lays down lie on the ground or inside a fixture; and a rope
// already hanging down a hole is a way back up, and can be taken, as long and as worn as it was.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { batteryOf, drawCharge } from '../src/sys/items/api.js';
import { goToLevel } from '../src/core/ways.js';
import { fxAt, fxIn } from '../src/core/world.js';

const game = (seed = 7) => newGame({ seed });
const labels = (g) => view(g).event.options.map((o) => o.label);

test('the kitchen: tiled, its refrigerator on a battery of 5, its table and its chest; walked into, each its page', () => {
  const g = game();
  goToLevel(g, 1, 7, 3, 1);
  const room = currentRoom(g);
  assert.equal(room.kind, 'kitchen');
  assert.equal(room.style, 'tiled');
  const fridge = fxAt(room, 1, 2);
  assert.deepEqual([fridge.kind, fridge.battery], ['refrigerator', { charges: 5 }]);
  assert.deepEqual(batteryOf(room, 2 * 7 + 1), { charges: 5 });
  assert.equal(drawCharge(g, room, 2 * 7 + 1, 2), true);
  assert.equal(batteryOf(room, 2 * 7 + 1).charges, 3);
  assert.equal(drawCharge(g, room, 2 * 7 + 1, 4), false, 'not more than it has');
  assert.equal(batteryOf(room, 2 * 7 + 1).charges, 3);
  assert.equal(batteryOf(room, 3 * 7 + 3), null, 'the table has none');
  // walked into: its page, titled with its name; no turn
  [g.x, g.y] = [2, 2];
  const turn = g.turn;
  act(g, { type: 'move', dir: 'w' });
  assert.equal(view(g).event.lines[0].text, TEXT.items.fixture.refrigerator);
  assert.equal(g.turn, turn);
  act(g, { type: 'back' });
  [g.x, g.y] = [3, 2];
  act(g, { type: 'move', dir: 's' });
  assert.equal(view(g).event.lines[0].text, TEXT.items.fixture.table);
  act(g, { type: 'back' });
  // held: its plain name, and running while its battery has charge (part 07 rule 5)
  act(g, { type: 'observe', x: 1, y: 2 });
  assert.equal(g.log.at(-1).text, 'refrigerator, running, plain tile');
  // the refrigerator stands tall: it blocks sight, as the closet does
  assert.equal(view(g).cells[2 * 7 + 1].t, 'refrigerator');
  assert.equal(view(g).cells[2 * 7 + 1].glyph.char, 'F');
  // its chest opens as a chest does, with what level 1's file puts in it (December 7)
  [g.x, g.y] = [4, 2];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(view(g).event.id, 'chest');
  const inChest = ['canOfBeans', 'matches', 'candle', 'jar', 'bandage', 'pouch', 'sewingKit', 'clothMask'];
  assert.deepEqual(labels(g), [...inChest.map((k) => TEXT.items.thing[k]), TEXT.menu.back]);
});

test('below the chamber nothing heavy moves: the kitchen\'s chest is neither pushed nor pulled', () => {
  const g = game();
  goToLevel(g, 1, 7, 4, 2);
  g.energy = 8;
  assert.ok(!view(g).abilities.some((a) => a.id.startsWith('push') || a.id.startsWith('pull')));
  assert.deepEqual(act(g, { type: 'ability', id: 'push:chest' }), []);
  // and in the chamber they do
  const h = newGame({ seed: 7, opening: true });
  for (let k = 0; k < 4; k++) act(h, { type: 'next' });
  act(h, { type: 'choose', index: 0 });
  act(h, { type: 'choose', index: 0 });
  [h.x, h.y] = [5, 2];
  assert.ok(view(h).abilities.some((a) => a.id === 'pull:chest'));
});

test('fixtures are keyed by their squares: a level may hold any number, each its own record', () => {
  const g = game();
  for (const level of g.levels) {
    for (const room of level.rooms) {
      for (const [i, fx] of Object.entries(room.fx)) {
        assert.equal(Number(i), fx.y * 7 + fx.x, `level ${level.depth} ${room.id}: ${fx.kind} at its square`);
        assert.equal(room.t[i], fx.kind);
      }
    }
  }
  // the dungeon's beds: the chamber's and those the pictures place below
  const beds = g.levels.flatMap((l) => l.rooms.flatMap((r) => fxIn(r, 'bed').map((b) => [l.depth, r.id, b.x, b.y])));
  assert.deepEqual(beds.map((b) => b[0]), [0, 2, 5, 7, 8]);
  for (const level of g.levels) for (const room of level.rooms) for (const b of fxIn(room, 'bed')) assert.ok(b.wake, `level ${level.depth}: a square to wake on`);
});

test('things laid down by a level\'s file: on the ground, clothing in a pile; and inside a fixture', () => {
  const g = game();
  const tower = g.levels[1].places[2];
  // level 1's tower as its file lays it (December 7): a club, a hard hat, the torch, a pile of a
  // belt and a shirt, the boots beside it
  assert.deepEqual(tower.loose.map((it) => [it.key, it.x, it.y]), [['club', 2, 4], ['hardHat', 3, 4], ['torch', 1, 5], ['belt', 4, 5], ['shirt', 4, 5], ['boots', 5, 5]]);
  assert.equal(tower.loose.find((it) => it.key === 'torch').burnt, 200, 'the torch half gone');
  assert.ok(tower.loose.every((it) => it.ruin >= 1), 'a step worse, with the remains of one who came before');
  const chamber = g.levels[0].places[4];
  assert.deepEqual(fxAt(chamber, 5, 1).items, [{ key: 'dagger', ruin: 1 }, { key: 'spear' }, { key: 'torch' }]);
});

test('a short rope already hanging down a hole: a way back up from below; taken from above, as long and as worn as it was', () => {
  const g = game();
  // level 4's hole in the south-west room, its fair rope hanging to level 5
  const above = g.levels[4].places[6];
  assert.equal(above.hole.rope, 'down');
  assert.deepEqual(above.hole.tiedTo, { what: null, ruin: 1, yards: 3 });
  const below = g.levels[5].places[6];
  assert.equal(below.t[2 * 7 + 2], 'rope');
  assert.deepEqual(below.ropeUp, { depth: 4, room: 6, x: above.hole.out.x, y: above.hole.out.y });
  // up it from below
  goToLevel(g, 5, 6, 2, 2);
  assert.ok(view(g).abilities.some((a) => a.id === 'climb'));
  act(g, { type: 'ability', id: 'climb' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [4, 6, above.hole.out.x, above.hole.out.y]);
  // its page lists it; pressed, it is yours
  const [hx, hy] = [above.hole.x, above.hole.y];
  act(g, { type: 'move', dir: hx > g.x ? 'e' : hx < g.x ? 'w' : hy > g.y ? 's' : 'n' });
  assert.equal(view(g).event.id, 'hole');
  assert.ok(labels(g).includes(TEXT.readout.who.rope));
  act(g, { type: 'choose', index: labels(g).indexOf(TEXT.readout.who.rope) });
  assert.deepEqual(g.items.map((it) => [it.key, it.yards, it.ruin]), [['rope', 3, 1]]);
  // the ground it had again: the lake of fire's bare rock, since wave A environment made it so
  assert.equal(below.t[2 * 7 + 2], 'bareRock');
  // the hanged tree's root on level 9 hangs the same way, and is no rope to take
  const tree = g.levels[9].places[3];
  assert.equal(tree.hole.rope, 'down');
  assert.ok(tree.hole.tiedTo.fixed);
  goToLevel(g, 9, 3, tree.hole.out.x, tree.hole.out.y);
  g.items = [];
  act(g, { type: 'move', dir: tree.hole.x > g.x ? 'e' : tree.hole.x < g.x ? 'w' : tree.hole.y > g.y ? 's' : 'n' });
  assert.equal(view(g).event.id, 'hole');
  assert.ok(!labels(g).includes(TEXT.readout.who.rope));
  assert.ok(labels(g).includes(TEXT.hole.climb), 'down it, as down a rope');
});
