// The three residues and the price of waking (part 08 I, 3.6, M2, O3; build order steps 13, 15
// and 16): everything you eat leaves something, a fifth of it for good; each seat's grades in the
// book's words and its colour; what they do (rest, the top of hp, the heart's tax on love, putrid,
// unloved); stale and rotten meat; in measure or in excess; and the price of waking rising with
// every grave thing, shown on the attributes page under love.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import {
  eat, load, residueWords, gainLove, topHp, wakingPrice, injure, inMeasure, sickWith, apply, animalTaintWord,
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

test('each seat\'s grade is a word of the book, in its seat\'s colour; a fifth of all it took stays for good', () => {
  const g = landed(1);
  load(g, 'tartar', 8);
  load(g, 'gall', 4);
  load(g, 'vapour', 12);
  assert.deepEqual(residueWords(g), ['polluted', 'unsatisfied', 'demented']);
  const lines = page(g);
  assert.equal(lines.find((l) => l.text === 'polluted')?.color, 'red');
  wait(g, 3000);
  assert.ok(g.body.residue.tartar >= 8 * CONFIG.body.residue.floor - 1e-9, 'never below its floor');
});

test('what the belly\'s words do: impure rests half as fast, polluted not at all, toxic lowers the top of hp', () => {
  const g = landed(2);
  g.hp = 5;
  // (each count falls 1 in 300 turns: a little over each grade, so it holds through the test)
  load(g, 'tartar', 4.5);
  wait(g, CONFIG.body.rest.every * 2);
  assert.equal(g.hp, 6, 'impure: half as fast');
  load(g, 'tartar', 4);
  wait(g, CONFIG.body.rest.every * 2);
  assert.equal(g.hp, 6, 'polluted: no hp from rest');
  load(g, 'tartar', 4);
  assert.equal(topHp(g, g), g.maxHp - CONFIG.body.residues.toxicTop);
});

test('the heart\'s tax on love coming in: unsatisfied, depressed, bitter, unloved', () => {
  const g = landed(3);
  const gain = (n) => {
    const had = g.love;
    gainLove(g, n);
    return g.love - had;
  };
  assert.equal(gain(4), 4);
  load(g, 'gall', 4);
  assert.equal(gain(4), 3, 'unsatisfied: 4 or more, 1 short');
  assert.equal(gain(2), 2);
  load(g, 'gall', 4);
  assert.equal(gain(2), 1, 'depressed: 2 or more, 1 short');
  load(g, 'gall', 4);
  assert.equal(gain(1), 0, 'bitter: a small kill gives nothing');
  load(g, 'gall', 5);
  assert.equal(gain(5), 2, 'unloved: halved');
  const love = g.love;
  wait(g, CONFIG.body.residues.unloved + 1);
  assert.equal(g.love, love - 1, 'unloved: a love goes every 300 turns');
});

test('stale meat may turn your belly, rotten always: you vomit, then you are queasy', () => {
  const g = landed(4);
  g.body.belly = 0;
  eat(g, { meals: 1, color: 'red', weight: 'slight', state: 'rotten' });
  assert.ok(Math.abs(g.body.belly - CONFIG.body.meat.rottenMeals) < 1e-9, 'rotten: half its meals');
  assert.ok(sickWith(g, g, 'surfeit'));
  wait(g, CONFIG.body.sickness.surfeit.hidden + 1);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.vomit));
  assert.ok(page(g).some((l) => l.text === TEXT.body.condition.queasy));
});

test('in measure or in excess (I6): the dose counts itself; the threshold is 8 for you, moved by will', () => {
  const g = landed(5);
  assert.ok(inMeasure(g, g, 'red', 3));
  load(g, 'tartar', 6);
  assert.ok(!inMeasure(g, g, 'red', 3), '6 and 3 is 9: in excess');
  g.will = 14;
  assert.ok(inMeasure(g, g, 'red', 1), 'stubborn: the threshold 10');
  // an animal's taint: plain or heavy, its seat's word
  const t = putToad(g, 1, 1, true);
  apply(g, t, { line: 'taint', does: 'adds', much: 3, color: 'light-blue' });
  assert.equal(animalTaintWord(t), 'lunatic');
});

test('the price of waking: 1, and 1 more for each grave thing; on the attributes page under love', () => {
  const g = landed(6);
  assert.equal(wakingPrice(g), 1);
  injure(g, g, { place: 'arm', kind: 'blunt', grade: 'grave' });
  load(g, 'vapour', 17);
  assert.equal(wakingPrice(g), 3);
  act(g, { type: 'observe', x: g.x, y: g.y }); // you read your love
  assert.ok(page(g).some((l) => l.text === TEXT.body.waking(3)));
  const love = g.love;
  g.hp = 0;
  putToad(g, g.x + 1, g.y, false);
  act(g, { type: 'wait' });
  assert.equal(g.love, love - 3);
});
