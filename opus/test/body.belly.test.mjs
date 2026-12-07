// The belly and weakness (part 08 D1 to D5, B6 to B8; ARCHITECTURE.md F3 steps 4 and 5): 1 meal as
// the game begins, 1 burnt every 300 turns, asleep too; hungry under a half, said once; empty, a
// step of vigour a day (weakened, starved, wasted); weakness 2 a step, each point 1 off the top of
// energy and 5 off your swing; weak, failing, exhausted, which kills after a collapse of 50 turns.
// Eating a corpse: a meal at a time, a step of vigour lifted a whole meal, no hp. And the two lines
// of the attributes page.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { weaknessOf, topEnergy, swingOf, tirednessWords, mindWord, eat, isHelpless, apply } from '../src/sys/body/api.js';
import { putToad } from './helpers.mjs';

const B = CONFIG.body.belly;
const W = CONFIG.body.weakness;
const wait = (g, n = 1) => {
  for (let k = 0; k < n && !g.over; k++) act(g, { type: 'wait' });
};
function landed(seed = 1) {
  const g = newGame({ seed });
  currentRoom(g).animals = [];
  return g;
}
const page = (g) => {
  act(g, { type: 'menu', id: 'psy' });
  const lines = view(g).event.lines;
  act(g, { type: 'back' });
  return lines;
};

test('one meal as the game begins; it burns 1 in 300 turns, and hungry under a half is said once', () => {
  const g = landed();
  assert.equal(g.body.belly, B.start);
  wait(g, 150);
  assert.ok(Math.abs(g.body.belly - (B.start - 150 / B.burns)) < 0.01, `${g.body.belly}`);
  wait(g, 10);
  assert.ok(g.body.belly < B.hungry);
  assert.equal(g.log.filter((l) => l.text === TEXT.body.log.hungry).length, 1);
  wait(g, 20);
  assert.equal(g.log.filter((l) => l.text === TEXT.body.log.hungry).length, 1, 'once');
  assert.ok(page(g).some((l) => l.text === TEXT.body.condition.hungry));
});

test('a sleep in a bed burns its third of a meal', () => {
  const g = newGame({ seed: 2, opening: true });
  while (g.event) act(g, view(g).event.options.length ? { type: 'choose', index: 0 } : { type: 'next' });
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  const bed = Object.values(currentRoom(g).fx).find((f) => f.kind === 'bed');
  [g.x, g.y] = [bed.x, bed.y + 1];
  const belly = g.body.belly;
  act(g, { type: 'move', dir: 'n' });
  assert.ok(Math.abs(belly - g.body.belly - (CONFIG.body.sleep.turns + 1) / B.burns) < 0.01);
});

test('empty, a step of vigour a day: weakened, starved, wasted; each takes from the top of energy and from your swing', () => {
  const g = landed(3);
  g.body.belly = 0;
  const swing = swingOf(g);
  wait(g, B.day);
  assert.equal(g.body.vigour, -1);
  assert.equal(weaknessOf(g, g), W.vigour);
  assert.equal(topEnergy(g, g), CONFIG.body.energy.max - 2);
  assert.ok(g.energy <= 6);
  assert.ok(Math.abs(swingOf(g) - (swing - 2 * W.swing)) < 1e-9);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.weaker(TEXT.body.condition.weakened)));
  const lines = page(g).map((l) => l.text);
  assert.ok(lines.includes(TEXT.body.condition.starving) && lines.includes(TEXT.body.condition.weakened), lines.join(' | '));
  wait(g, B.day);
  assert.equal(g.body.vigour, -2);
  assert.deepEqual(tirednessWords(g).slice(-1), ['weak']);
  wait(g, B.day);
  assert.equal(g.body.vigour, -3);
  assert.deepEqual(tirednessWords(g).slice(-1), ['failing']);
  assert.equal(g.hp, g.maxHp, 'hunger never touches hp');
});

test('eating relieves hunger and nothing else: a whole meal lifts a step of vigour, and gives no hp', () => {
  const g = landed(4);
  g.body.belly = 0;
  g.body.vigour = -2;
  g.hp = 4;
  assert.equal(eat(g, { meals: 0.5 }), 0.5);
  assert.equal(g.body.vigour, -2, 'half a meal lifts nothing yet');
  assert.equal(eat(g, { meals: 0.5 }), 0.5);
  assert.equal(g.body.vigour, -1, 'a whole meal, a step');
  assert.equal(g.hp, 4);
  assert.equal(eat(g, { meals: 5 }), 1, 'no more than the belly holds');
  assert.equal(eat(g, { meals: 1 }), 0, 'full');
});

test('the toad’s corpse is three meals, eaten one at a time', () => {
  const g = landed(5);
  const toad = putToad(g, g.x + 1, g.y, true);
  toad.hp = 1;
  g.items.push({ key: 'dagger', at: 'hand', inHand: true }); // a blade kills; fists knock out (E7)
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.animals.toad.attack) });
  const corpse = currentRoom(g).corpses.at(-1);
  assert.equal(corpse.meat, CONFIG.life.meat.medium);
  assert.equal(CONFIG.life.meat.medium, 3);
  g.body.belly = 0;
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'context' });
  act(g, { type: 'choose', index: 0 });
  assert.equal(corpse.meat, 2);
  assert.ok(Math.abs(g.body.belly - 1) < 0.01);
  // its meat carries the toad's colour, a slight taint: deep yellow, belly and heart (I2)
  assert.ok(g.body.residue.tartar > 0 && g.body.residue.gall > 0 && g.body.residue.vapour === 0);
});

test('a long walk without food ends in exhaustion: you collapse 50 turns, helpless, and die there', () => {
  const g = landed(6);
  g.body.belly = 0;
  g.body.vigour = -3;
  g.energy = 0;
  g.body.emptyFor = B.day - 1;
  const love = g.love;
  const ev = act(g, { type: 'wait' });
  assert.ok(ev.some((e) => e.type === 'collapse'));
  assert.ok(ev.some((e) => e.type === 'death'), 'nothing lifted it: dead');
  assert.equal(g.love, love - 1);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.collapse));
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.youDie));
  // you wake at 8 points of weakness, with 3 energy held over its top of 0, which drains
  assert.equal(weaknessOf(g, g), W.exhausted);
  assert.deepEqual(tirednessWords(g), ['exhausted']);
  assert.equal(g.energy, CONFIG.body.wake.energy);
  wait(g, CONFIG.body.energy.held);
  assert.equal(g.energy, CONFIG.body.wake.energy - 1);
});

test('something lifted during the collapse: you get up', () => {
  const g = landed(7);
  g.body.vigour = -3;
  // a poison's 2 points for 20 turns: 8 in all (injuries do not mend while you are starved, G1)
  apply(g, g, { line: 'weakness', does: 'adds', much: 2, long: { dose: 20 }, source: 'test' });
  g.energy = 0;
  assert.equal(weaknessOf(g, g), W.exhausted);
  const ev = act(g, { type: 'wait' });
  assert.ok(ev.some((e) => e.type === 'collapse'));
  assert.ok(!ev.some((e) => e.type === 'death'));
  assert.ok(!isHelpless(g, g), 'up');
  assert.equal(g.energy, topEnergy(g, g));
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.getUp));
});

test('lying collapsed you are helpless: the toad cannot miss', () => {
  const g = landed(8);
  g.hp = g.maxHp = 1000;
  g.body.vigour = -4;
  g.energy = 0;
  putToad(g, g.x + 1, g.y, false);
  const hp = g.hp;
  act(g, { type: 'wait' });
  // it bit every turn it had its breath (8), and feebly after
  assert.ok(hp - g.hp >= 16, `${hp - g.hp}`);
});

test('the state of mind in one word from the mood, in its colour; afraid, your swing lands 15 less', () => {
  const g = landed(9);
  g.body.belly = 0.4; // hungry, so not content (J12): calm is the mood's own word
  const words = [[0.1, 'calm'], [0.3, 'anxious'], [0.6, 'afraid'], [0.95, 'anguish']];
  for (const [mood, word] of words) assert.equal(mindWord(g, mood), word);
  g.mood = 0.1;
  const calm = swingOf(g);
  g.mood = 0.6;
  assert.ok(Math.abs(calm - swingOf(g) - CONFIG.body.mind.afraidSwing) < 1e-9);
  for (const [, word] of words) assert.equal(typeof KINDS.conditions[word].color, 'string');
  assert.equal(KINDS.conditions.calm.color, 'deep-yellow');
  assert.equal(KINDS.conditions.afraid.color, 'white');
  const line = page(g).find((l) => l.text === TEXT.body.condition.afraid);
  assert.equal(line?.color, 'white');
});

test('every condition word has its row and its word', () => {
  const ELEVEN = ['red', 'deep-yellow', 'light-yellow', 'light-green', 'deep-green', 'violet', 'flesh', 'deep-blue', 'light-blue', 'black', 'white'];
  for (const [key, row] of Object.entries(KINDS.conditions)) {
    assert.ok('color' in row && (row.color === null || ELEVEN.includes(row.color)), `${key}.color`);
    assert.equal(typeof row.family, 'string', `${key}.family`);
    assert.equal(typeof row.weakness, 'number', `${key}.weakness`);
    assert.equal(typeof TEXT.body.condition[key], 'string', `${key}: its word`);
  }
  // at 0 love you are empty, listed first under what ails you
  const g = landed(10);
  g.love = 0;
  const lines = page(g).map((l) => l.text);
  // after the state of mind and the price of waking (O3)
  assert.equal(lines[lines.findIndex((l) => l.startsWith(TEXT.body.waking('')))+ 1], TEXT.body.condition.empty);
});

test('rest heals gradually: 1 hp for every 10 quiet turns; not walking, not in sight of something hostile, not starved', () => {
  const g = landed(11);
  const every = CONFIG.body.rest.every;
  g.hp = 4;
  wait(g, every * 2);
  assert.equal(g.hp, 6);
  // walking is not resting
  for (let k = 0; k < every * 2; k++) act(g, { type: 'move', dir: k % 2 ? 'w' : 'e' });
  assert.equal(g.hp, 6);
  // something awake and against you, in sight
  const toad = putToad(g, 1, 1, false);
  toad.energy = 0; // too spent to come for you quickly
  const at = [toad.x, toad.y];
  for (let k = 0; k < every; k++) {
    [toad.x, toad.y] = at;
    toad.sawAt = g.turn;
    act(g, { type: 'wait' });
  }
  assert.equal(g.hp, 6);
  currentRoom(g).animals = [];
  // starved: none
  g.body.vigour = -2;
  g.body.belly = 1;
  wait(g, every * 2);
  assert.equal(g.hp, 6);
});
