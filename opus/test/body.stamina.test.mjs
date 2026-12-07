// Stamina (part 08 B1 to B5, B11; ARCHITECTURE.md F3 step 3). Energy 0 to 8 for every body, spent
// by steps (1 in 20), blows and throws (1), a push or a pull (2), a climb up a rope (2) or down
// (1), a dig (1), up a stair (1); back only while still, 1 in 3 turns with nothing hostile in
// sight, 1 in 12 with; winded at 2, spent at 0, each said once as it comes. Spent: a step takes
// two turns, no effort, a feeble blow. The toad's bite costs it 1; it gets 1 back in 3 turns while
// it does not bite; after eight bites it is spent and feeble.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { spend, breathe, swingOf, isSpent, energyOf } from '../src/sys/body/api.js';
import { putToad, TOP_FLOOR, bareLevelOne } from './helpers.mjs';

const E = CONFIG.body.energy;
const F = CONFIG.body.effort;
const TOADROW = () => KINDS.creatures.goldenToad;
const wait = (g, n = 1) => {
  for (let k = 0; k < n; k++) act(g, { type: 'wait' });
};

// A game on level 1's landing room, nothing else in it (nor on the level but the golden toad).
function landed(seed = 1) {
  const g = bareLevelOne(newGame({ seed }));
  currentRoom(g).animals = [];
  return g;
}

test('every body has 8; a step on open ground spends 1 in 20, and walking gives nothing back', () => {
  const g = landed();
  assert.equal(g.energy, E.max);
  assert.equal(energyOf(g, currentRoom(g).animals[0] ?? putToad(g, 1, 1, true)), E.max, 'an animal too');
  currentRoom(g).animals = [];
  for (let k = 0; k < F.step * 3; k++) act(g, { type: 'move', dir: k % 2 ? 'w' : 'e' });
  assert.equal(g.energy, E.max - 3);
});

test('keeping still gives it back, 1 every 3 turns; with something hostile in sight, 1 every 12; hungry, half as fast', () => {
  const g = landed(2);
  g.energy = 2;
  wait(g, E.still * 2);
  assert.equal(g.energy, 4);
  // hungry
  g.body.belly = 0.3;
  wait(g, E.still * 2);
  assert.equal(g.energy, 5);
  // something awake and against you, in sight, beyond its reach
  g.body.belly = 1;
  const toad = putToad(g, 1, 1, false);
  toad.sawAt = Infinity; // it stays where it is for this
  let got = 0;
  const start = g.energy;
  breathe(g, g, true, true);
  for (let k = 1; k < E.watched; k++) breathe(g, g, true, true);
  got = g.energy - start;
  assert.equal(got, 1);
  // a bed: all of it
  const bed = newGame({ seed: 3, opening: true });
  while (bed.event) act(bed, view(bed).event.options.length ? { type: 'choose', index: 0 } : { type: 'next' });
  bed.energy = 1;
  bed.wokeAt = bed.turn - CONFIG.body.sleep.tiredAfter;
  [bed.x, bed.y] = [TOP_FLOOR.bed.wake.x, TOP_FLOOR.bed.wake.y];
  act(bed, { type: 'move', dir: 'n' });
  assert.equal(bed.energy, E.max);
});

test('a blow costs 1, a throw 1, a dig 1, a climb up a rope 2 and down 1, up a stair 1', () => {
  const g = landed(4);
  const toad = putToad(g, g.x + 1, g.y, false);
  toad.hp = 100;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.energy, E.max - F.blow);
  // a throw
  g.items.push({ key: 'dagger', inHand: false });
  g.energy = E.max;
  act(g, { type: 'menu', id: 'act' });
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.items.item.throw) });
  act(g, { type: 'choose', index: 0 });
  act(g, { type: 'travel', x: toad.x, y: toad.y });
  assert.equal(g.energy, E.max - F.throw);
  // a dig, in the worm ground's purplish grass
  const d = newGame({ seed: 4 });
  goToLevel(d, 1, 5, 3, 3);
  currentRoom(d).animals = [];
  d.known.worms = true;
  act(d, { type: 'ability', id: 'dig' });
  assert.equal(d.energy, E.max - F.dig);
  // down a rope and up it (level 4's south-west room has one hanging)
  const h = newGame({ seed: 5 });
  const room = h.levels[4].places[6];
  goToLevel(h, 4, 6, room.hole.out.x, room.hole.out.y);
  const dir = room.hole.out.x < room.hole.x ? 'e' : room.hole.out.x > room.hole.x ? 'w' : room.hole.out.y < room.hole.y ? 's' : 'n';
  act(h, { type: 'move', dir });
  act(h, { type: 'choose', index: view(h).event.options.findIndex((o) => o.label === TEXT.hole.climb) });
  assert.equal(h.depth, 5);
  assert.equal(h.energy, E.max - F.climbDown);
  act(h, { type: 'ability', id: 'climb' });
  assert.equal(h.depth, 4);
  assert.equal(h.energy, E.max - F.climbDown - F.climbUp);
  // up a stair: level 2's stairs up
  const s = newGame({ seed: 6 });
  const up = s.levels[2].stairs.find((st) => st.way === 'up');
  const STEP = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[up.side];
  goToLevel(s, 2, up.place, up.x - STEP[0], up.y - STEP[1]);
  currentRoom(s).animals = [];
  act(s, { type: 'move', dir: up.side });
  assert.equal(s.depth, 1);
  assert.equal(s.energy, E.max - F.up);
});

test('winded at 2 and spent at 0, each said once as it comes; spent, a step takes two turns', () => {
  const g = landed(7);
  g.energy = E.winded + 1;
  g.body.steps = F.step - 1;
  act(g, { type: 'move', dir: 'e' }); // the 20th step: 1 energy
  assert.equal(g.energy, E.winded);
  assert.equal(g.log.at(-1).text, TEXT.body.log.winded);
  act(g, { type: 'move', dir: 'w' });
  assert.equal(g.log.filter((l) => l.text === TEXT.body.log.winded).length, 1, 'once');
  spend(g, g, 2, 'test');
  wait(g);
  assert.equal(g.log.at(-1).text, TEXT.body.log.spent);
  // a step takes two turns
  const turn = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.turn, turn + 2);
  assert.equal(g.log.filter((l) => l.text === TEXT.body.log.spent).length, 1, 'once');
});

test('spent: a climb up is refused with a line, a blow costs nothing, lands half as often and does 1', () => {
  const h = newGame({ seed: 8 });
  const room = h.levels[4].places[6];
  goToLevel(h, 4, 6, room.hole.out.x, room.hole.out.y);
  const dir = room.hole.out.x < room.hole.x ? 'e' : room.hole.out.x > room.hole.x ? 'w' : room.hole.out.y < room.hole.y ? 's' : 'n';
  act(h, { type: 'move', dir });
  act(h, { type: 'choose', index: view(h).event.options.findIndex((o) => o.label === TEXT.hole.climb) });
  h.energy = 1;
  const turn = h.turn;
  act(h, { type: 'ability', id: 'climb' });
  assert.equal(h.depth, 5, 'still below');
  assert.equal(h.turn, turn, 'no turn');
  assert.equal(h.log.at(-1).text, TEXT.body.log.tooSpent);
  // a feeble swing
  const g = landed(9);
  g.items.push({ key: 'spear', inHand: true, ruin: 0 });
  const was = swingOf(g);
  g.energy = 0;
  assert.ok(Math.abs(swingOf(g) - was * CONFIG.body.swing.spent) < 1e-9);
  const toad = putToad(g, g.x + 1, g.y, true);
  toad.hp = 100;
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.animals.toad.attack) });
  assert.equal(toad.hp, 99, 'a spear does 1, spent');
  assert.equal(g.energy, 0, 'and costs nothing');
});

test('the toad: each bite costs it 1; after eight it is spent, feeble, and reads so; it gets its breath back when it stops', () => {
  const g = landed(10);
  g.hp = g.maxHp = 10000;
  const toad = putToad(g, g.x + 1, g.y, false);
  for (let k = 0; k < 8; k++) {
    toad.sawAt = g.turn;
    wait(g);
  }
  assert.equal(toad.energy, 0, 'eight bites');
  assert.ok(isSpent(g, toad));
  act(g, { type: 'observe', x: toad.x, y: toad.y });
  assert.match(g.log.at(-1).text, /^spent toad, hostile/);
  // feeble: lands about half as often, for 1
  const lands = [];
  let hits = 0;
  for (let k = 0; k < 400; k++) {
    toad.sawAt = g.turn;
    // a test of the feeble bite, not of your blood: nothing bleeds you out (part 08 F6)
    g.body.injuries = {};
    g.body.pale = 0;
    const before = g.hp;
    wait(g);
    if (g.hp < before) {
      hits++;
      lands.push(before - g.hp);
    }
  }
  assert.ok(lands.every((n) => n === 1), 'each for 1');
  assert.ok(Math.abs(hits / 400 - TOADROW().blow.lands * CONFIG.body.swing.spent) < 0.07, `${hits / 400}`);
  // not biting, 1 back every 3 turns; asleep, all of it
  for (let k = 0; k < E.animal; k++) breathe(g, toad, true, false);
  assert.equal(toad.energy, 1);
  toad.asleep = true;
  wait(g);
  assert.equal(toad.energy, E.max, 'asleep, all of it');
});

test('a fight is a contest of breath: the attributes page reads tired, winded and afraid', () => {
  const g = landed(11);
  g.hp = g.maxHp = 1000;
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  const toad = putToad(g, g.x + 1, g.y, false);
  toad.hp = 1000;
  for (let k = 0; k < 6; k++) act(g, { type: 'move', dir: 'e' });
  assert.ok(g.energy <= E.winded);
  act(g, { type: 'menu', id: 'psy' });
  const lines = view(g).event.lines.map((l) => l.text);
  assert.ok(lines.includes(`${TEXT.body.condition.tired}, ${TEXT.body.condition.winded}`), lines.join(' | '));
  assert.ok(lines.includes(TEXT.body.condition.afraid) || lines.includes(TEXT.body.condition.anguish), lines.join(' | '));
});
