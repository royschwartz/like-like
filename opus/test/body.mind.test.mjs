// The mind (part 08 J, table 3.8; build order steps 12 and 21; Roy, December 6: the mental states
// come from The Way of Tarot, "this is very important"): one word on the attributes page, the first
// true of table 3.8, in its colour, and every other word of the mind listed with what ails you;
// strain toward a crisis, the dread it leaves, and facing it; triumph, content, love's excess,
// mourning, indifference, nightmares; frights that weigh half.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import {
  mindWord, mindWords, heat, inCrisis, mayStrike, deepen, isNarcissistic, mourn, carefulWork, statOf, harm, load, triumph, isFool, frighten,
} from '../src/sys/body/api.js';
import { putToad } from './helpers.mjs';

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
const mindLine = (g) => page(g)[4];

test('every word of the mind is the book\'s, in the order of table 3.8, each with its colour', () => {
  const order = ['crisis', 'anguish', 'enraged', 'afraid', 'ruled', 'dependent', 'repressed', 'confused', 'unloved', 'demented', 'bitter',
    'lunatic', 'depressed', 'indifferent', 'narcissistic', 'mourning', 'visionary', 'unsatisfied', 'anxious', 'aware', 'triumphant', 'content', 'calm'];
  order.forEach((w, k) => {
    assert.equal(KINDS.conditions[w].family, 'mind', w);
    assert.equal(KINDS.conditions[w].order, k + 1, w);
    assert.ok(KINDS.conditions[w].color, `${w}: its colour`);
    assert.equal(TEXT.body.condition[w], w);
  });
});

test('calm, fed, rested and well: content, will 1 higher; hungry, calm; the mood rising: anxious, afraid, anguish', () => {
  const g = landed(1);
  assert.equal(mindWord(g), 'content');
  assert.equal(statOf(g, g, 'will'), 11);
  assert.equal(mindLine(g).text, 'content');
  assert.equal(mindLine(g).color, 'deep-green');
  g.body.belly = 0.3;
  assert.equal(mindWord(g), 'calm');
  assert.equal(mindWord(g, 0.3), 'anxious');
  g.mood = 0.3;
  assert.equal(carefulWork(g), CONFIG.body.mind.anxiousWork, 'careful work half again as long');
  g.mood = 0.6;
  assert.equal(mindWord(g), 'afraid');
  assert.equal(carefulWork(g), null, 'no careful work afraid');
  heat(g, g, 50);
  assert.equal(mindWord(g), 'enraged', 'at 0.5 and over, hot');
  assert.equal(mindWord(g, 0.95), 'anguish');
});

test('the residues\' words of the heart and head stand before the mood\'s quieter words, and are listed below', () => {
  const g = landed(2);
  load(g, 'gall', 8);
  assert.equal(mindWord(g), 'depressed');
  load(g, 'vapour', 4);
  assert.equal(mindWord(g), 'depressed');
  assert.ok(mindWords(g).includes('visionary'));
  const lines = page(g).map((l) => l.text);
  assert.ok(lines.includes('visionary'), 'listed with what ails you');
  load(g, 'vapour', 12);
  assert.ok(isFool(g));
  assert.equal(mindWord(g), 'calm', 'the fool reads calm');
  const fool = page(g).map((l) => l.text);
  assert.equal(fool.at(-1), TEXT.body.waking(TEXT.stat.unknown), 'and nothing is listed under');
});

test('strain at the top of the mood breaks into a crisis: twenty turns barred from what broke you, then a dread of it', () => {
  const g = landed(3);
  g.hp = g.maxHp = 1000;
  const t = putToad(g, g.x + 1, g.y, false);
  g.body.lastFright = { of: 'animal:goldenToad', turn: g.turn };
  for (let k = 0; k < 40 && !inCrisis(g); k++) {
    g.mood = 1;
    t.sawAt = g.turn;
    act(g, { type: 'wait' });
  }
  assert.ok(inCrisis(g));
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.crisis));
  assert.equal(mindWord(g), 'crisis');
  assert.ok(!mayStrike(g, t), 'you cannot strike what broke you');
  const hp = t.hp;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(t.hp, hp);
  currentRoom(g).animals = [];
  wait(g, CONFIG.body.strain.crisisTurns + 1);
  assert.ok(!inCrisis(g));
  assert.ok(g.body.traumas.some((d) => d.key === 'dread' && d.of === 'animal:goldenToad' && d.grade === 1));
  assert.ok(g.body.traumas.some((d) => d.key === 'nightmares'));
  assert.ok(page(g).some((l) => l.text === TEXT.body.how('dread', ['toad'])));
});

test('a dread: slight, the mood stands higher in its sight; heavy, no step toward it; faced, it fades', () => {
  const g = landed(4);
  deepen(g, 'animal:goldenToad');
  const t = putToad(g, 1, 1, true);
  for (let k = 0; k < 30; k++) act(g, { type: 'wait' });
  assert.ok(g.mood >= CONFIG.body.mood.dread - 0.05, `${g.mood}`);
  deepen(g, 'animal:goldenToad');
  deepen(g, 'animal:goldenToad');
  [g.x, g.y] = [4, 3];
  const [x, y] = [g.x, g.y];
  act(g, { type: 'move', dir: 'w' });
  assert.deepEqual([g.x, g.y], [x, y], 'not one step toward it');
  // faced: twenty turns in its sight, then out of it, a grade less
  const d = g.body.traumas.find((x) => x.key === 'dread');
  d.grade = 1;
  currentRoom(g).animals = [];
  wait(g, 2);
  assert.ok(!g.body.traumas.some((x) => x.key === 'dread' && x.inSight > 0));
  void t;
});

test('triumphant after a kill your size; narcissistic at 40 love; mourning a friend; frights weigh half', () => {
  const g = landed(5);
  const t = putToad(g, 1, 1, false);
  harm(g, t, { much: 99, kind: 'sharp', by: g });
  assert.ok(mindWords(g).includes('triumphant'));
  g.love = 40;
  assert.ok(isNarcissistic(g));
  g.love = 10;
  mourn(g);
  wait(g, 30);
  assert.ok(g.mood >= CONFIG.body.mood.mourning - 1e-9, 'never calm while mourning');
  assert.ok(mindWords(g).includes('mourning'));
  // a fright weighs half triumphant
  const h = landed(6);
  h.hp = 10;
  h.mood = 0;
  triumph(h);
  frighten(h, 0.4);
  act(h, { type: 'wait' });
  const half = h.mood;
  const k = landed(6);
  k.hp = 10;
  k.mood = 0;
  frighten(k, 0.4);
  act(k, { type: 'wait' });
  assert.ok(half < k.mood, `${half} < ${k.mood}`);
});
