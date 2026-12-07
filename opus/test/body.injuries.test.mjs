// Wounds and injuries (part 08 F, A7, G1; build order step 6): a blow lands on a place; a wound
// leaves an injury there by its size; injuries mount, carry past death, weaken what their place
// does, count weakness, mend only while fed and twice as fast in a bed; a broken limb not set mends
// crooked; the killing blow marks the body; animals have them too.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import {
  injure, injuryWord, injuriesOf, harm, weaknessOf, statOf, strength, hurtsOf, mendGrade, mendInjury, modifierOf, PLACES, eat,
} from '../src/sys/body/api.js';
import { putToad } from './helpers.mjs';

const I = CONFIG.body.injury;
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

test('the words: kind and grade, then the place; a limb sprained; grave the place\'s own word; the built names stay', () => {
  const W = (place, kind, grade, name = null) => injuryWord(place, { kind, grade, name });
  assert.equal(W('arm', 'sharp', 'plain'), 'cut arm');
  assert.equal(W('leg', 'blunt', 'plain'), 'sprained leg');
  assert.equal(W('head', 'blunt', 'plain'), 'battered head');
  assert.equal(W('chest', 'burning', 'heavy'), 'charred chest');
  assert.equal(W('leg', 'blunt', 'heavy'), 'broken leg');
  assert.equal(W('leg', 'sharp', 'grave'), TEXT.body.injury.grave.leg);
  assert.equal(W('leg', 'blunt', 'plain', 'sprain'), TEXT.body.affliction.sprain);
  assert.equal(W('leg', 'sharp', 'slight', 'feet'), TEXT.body.affliction.feet);
});

test('one injury to a place, and they mount: worse takes its place, lighter starts it again, the same goes up a grade', () => {
  const g = landed(2);
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'plain', name: 'sprain' });
  wait(g, 50);
  const left = injuriesOf(g, g).leg.left;
  injure(g, g, { place: 'leg', kind: 'sharp', grade: 'slight' });
  assert.equal(injuriesOf(g, g).leg.grade, 'plain', 'lighter: the old one stays');
  assert.ok(injuriesOf(g, g).leg.left > left, 'its time begun again');
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'plain' });
  assert.equal(injuriesOf(g, g).leg.grade, 'heavy', 'two sprains of a leg are a break');
  assert.equal(injuryWord('leg', injuriesOf(g, g).leg), 'broken leg');
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'heavy' });
  assert.equal(injuriesOf(g, g).leg.grade, 'grave', 'a broken leg broken again is lame');
  assert.equal(injuriesOf(g, g).leg.left, Infinity, 'for good');
});

test('what each weakens (F5): an arm\'s strength, a head\'s perception and will, a leg\'s steps, a belly\'s meals', () => {
  const g = landed(3);
  assert.equal(strength(g), 10);
  injure(g, g, { place: 'arm', kind: 'blunt', grade: 'heavy' });
  assert.equal(strength(g), 5, 'a broken arm: strength halved (built)');
  injure(g, g, { place: 'head', kind: 'blunt', grade: 'plain' });
  assert.equal(statOf(g, g, 'perception'), 8);
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'plain' });
  const turn = g.turn;
  act(g, { type: 'move', dir: currentRoom(g).t[g.y * 7 + g.x + 1] === 'wall' ? 'w' : 'e' });
  assert.equal(g.turn, turn + 2, 'a sprained leg: two turns a step');
  injure(g, g, { place: 'belly', kind: 'sharp', grade: 'plain' });
  g.body.belly = 0.5;
  eat(g, { meals: 1, color: 'white', weight: 1 });
  assert.ok(Math.abs(g.body.belly - 1) < 1e-9, 'a meal fills half');
  // weakness: plain 1, heavy 2 (A7)
  assert.equal(weaknessOf(g, g), 2 + 1 + 1 + 1);
  assert.deepEqual(hurtsOf(g, g).noClimb, true);
});

test('a blow lands on a place and may leave an injury by its size; the killing blow always leaves one', () => {
  const places = {};
  let left = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const g = landed(seed);
    g.hp = 10;
    const r = harm(g, g, { much: 2, kind: 'sharp', by: 'test' });
    places[r.place] = (places[r.place] ?? 0) + 1;
    if (Object.keys(injuriesOf(g, g)).length) left++;
  }
  assert.ok(Math.abs(places.chest / 300 - 0.3) < 0.08, JSON.stringify(places));
  for (const p of PLACES) assert.ok(places[p] > 0, p);
  // a plain wound: a plain injury 1 in 4, a slight one 1 in 4
  assert.ok(Math.abs(left / 300 - 0.5) < 0.1, `${left}`);
  // the blow that kills marks the body, and it carries past death (M5)
  const g = landed(7);
  putToad(g, 1, 1, true);
  g.hp = 1;
  harm(g, g, { much: 2, kind: 'sharp', by: 'test' }, []);
  assert.ok(Object.values(injuriesOf(g, g)).some((i) => ['plain', 'heavy', 'grave'].includes(i.grade)));
  assert.equal(g.hp, CONFIG.body.wake.hp, 'woke');
});

test('they mend only while fed, twice as fast asleep in a bed; a broken limb never set mends crooked', () => {
  const g = landed(4);
  injure(g, g, { place: 'arm', kind: 'sharp', grade: 'slight' });
  g.body.vigour = -2; // starved: nothing mends (G1)
  g.body.belly = 1;
  wait(g, 20);
  assert.equal(injuriesOf(g, g).arm.left, I.lasts.slight);
  g.body.vigour = 0;
  wait(g, I.lasts.slight + 2);
  assert.equal(injuriesOf(g, g).arm, undefined, 'gone in its time');
  assert.ok(g.log.some((l) => l.text === TEXT.body.affliction.heals('scratched arm')));
  // crooked
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'heavy' });
  injuriesOf(g, g).leg.left = I.crooked + 10;
  for (let k = 0; k < I.crooked + 20; k++) (g.body.belly = 1), act(g, { type: 'wait' });
  assert.equal(injuriesOf(g, g).leg, undefined);
  assert.equal(g.body.crooked.leg, true);
  assert.ok(page(g).some((l) => l.text === TEXT.body.injury.crooked('leg')));
  // a crooked leg limps for good, a slight injury of it
  assert.equal(hurtsOf(g, g).limp, 3);
});

test('a sleep in a bed counts double for injuries', () => {
  const g = newGame({ seed: 5, opening: true });
  while (g.event) act(g, view(g).event.options.length ? { type: 'choose', index: 0 } : { type: 'next' });
  injure(g, g, { place: 'arm', kind: 'blunt', grade: 'heavy' });
  const left = injuriesOf(g, g).arm.left;
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  const bed = Object.values(currentRoom(g).fx).find((f) => f.kind === 'bed');
  [g.x, g.y] = [bed.x, bed.y + 1];
  act(g, { type: 'move', dir: 'n' });
  assert.ok(left - injuriesOf(g, g).arm.left >= 2 * CONFIG.body.sleep.turns, `${left - injuriesOf(g, g).arm.left}`);
});

test('mending at once: a grade at a time (the slough), or whole (a treatment, ditimo); never a grave one', () => {
  const g = landed(6);
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'heavy' });
  assert.ok(mendGrade(g, g, 'leg'));
  assert.equal(injuriesOf(g, g).leg.grade, 'plain');
  assert.ok(mendInjury(g, g, 'leg'));
  assert.equal(injuriesOf(g, g).leg, undefined);
  injure(g, g, { place: 'head', kind: 'blunt', grade: 'grave' });
  assert.ok(!mendInjury(g, g, 'head') && !mendGrade(g, g, 'head'));
});

test('the attributes page lists injuries, gravest first, in flesh', () => {
  const g = landed(8);
  injure(g, g, { place: 'arm', kind: 'sharp', grade: 'slight' });
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'heavy' });
  const lines = page(g);
  const at = (t) => lines.findIndex((l) => l.text === t);
  assert.ok(at('broken leg') >= 0 && at('broken leg') < at('scratched arm'));
  assert.equal(lines[at('broken leg')].color, 'flesh');
});

test('animals have them too: a toad\'s leg injury lames it, and it reads so', () => {
  const g = landed(9);
  const t = putToad(g, g.x + 1, g.y, true);
  injure(g, t, { place: 'leg', kind: 'sharp', grade: 'plain' });
  assert.ok(modifierOf(g, t).includes('lame'));
  act(g, { type: 'observe', x: t.x, y: t.y });
  assert.match(g.log.at(-1).text, /^bleeding lame toad, sleeping/, 'bleeding first (3.10), the cut being plain');
  assert.equal(weaknessOf(g, t), 1);
});
