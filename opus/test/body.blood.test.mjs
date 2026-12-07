// Bleeding, tending and the healing machine (part 08 F6, F7, G2, G3; build order steps 7 and 17):
// a sharp injury, plain or worse, bleeds a step of pale every 40 turns; a plain cut stops after
// two; a heavy one goes on to a faint, and death if it still bleeds; a bandage or a rag stops it,
// on the page of the thing; a stick and a tie set a broken limb; washing ends festering; a
// treatment refills hp, stops the bleeding, lifts a step of pale and mends the injury you choose.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS, defineKinds } from '../src/core/hooks.js';
import { terrainGrid } from '../src/grid.js';
import {
  injure, injuriesOf, bleedingNow, festerRisk, treat, treatment, openTreatment, tendings, weaknessOf, statOf, isHelpless, sickWith,
} from '../src/sys/body/api.js';

const BL = CONFIG.body.blood;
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
  const lines = view(g).event.lines.map((l) => l.text);
  act(g, { type: 'back' });
  return lines;
};

// The things that tend are the items' (part 07); until its rows are merged, this file gives them
// for itself.
const TENDS = [['bandage', 'tool'], ['rag', 'tool'], ['tape', 'tool'], ['pills', 'tool'], ['alcohol', 'vessel']];
for (const [key, kind] of TENDS) {
  if (!KINDS.items[key]) defineKinds('items', [{ key, kind, size: 'tiny', glyph: { char: '/', ink: 'chalk' } }]);
  TEXT.items.thing[key] ??= key;
  TEXT.items.slot[key] ??= key;
}
const give = (g, key) => {
  const it = { key, at: 'pocket', inHand: false };
  g.items.push(it);
  return it;
};
const itemPage = (g, key) => {
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.items.thing[key]) });
  return view(g).event.options.map((o) => o.label);
};

test('a plain cut bleeds two steps of pale and stops; while it bleeds rest gives no hp', () => {
  const g = landed(1);
  g.hp = 6;
  injure(g, g, { place: 'arm', kind: 'sharp', grade: 'plain' });
  assert.ok(bleedingNow(g, g));
  assert.ok(page(g).includes(TEXT.body.condition.bleeding));
  wait(g, BL.every);
  assert.equal(g.body.pale, 1);
  assert.equal(g.hp, 6, 'no rest while bleeding');
  assert.equal(statOf(g, g, 'strength'), 10 - 3 - 1, 'a cut arm 3, a step of pale 1');
  wait(g, BL.every);
  assert.equal(g.body.pale, 2);
  assert.ok(!bleedingNow(g, g), 'stopped by itself');
  wait(g, BL.every);
  assert.equal(g.body.pale, 2);
  assert.ok(g.hp > 6, 'resting again');
  assert.equal(weaknessOf(g, g), 1 + 2, 'the cut 1, pale 2');
  // a step comes back every 300 turns while fed
  for (let k = 0; k < BL.mends + 5; k++) (g.body.belly = 1), act(g, { type: 'wait' });
  assert.equal(g.body.pale, 1);
});

test('a heavy cut bleeds on: at the third step you faint, helpless, and die if it still bleeds', () => {
  const g = landed(2);
  injure(g, g, { place: 'chest', kind: 'sharp', grade: 'heavy' });
  const love = g.love;
  let fainted = false;
  for (let k = 0; k < BL.every * 3 + BL.faintTurns + 5 && g.depth === 1; k++) {
    const ev = act(g, { type: 'wait' });
    if (g.log.some((l) => l.text === TEXT.body.log.faint)) fainted = true;
    if (ev.some((e) => e.type === 'death')) break;
  }
  assert.ok(fainted);
  assert.equal(g.love, love - 1, 'bled out: a death, and a waking');
  assert.equal(g.depth, 0);
  assert.ok(!bleedingNow(g, g), 'the wound closed as you woke (M3)');
  assert.equal(g.body.pale, BL.most, 'the blood lost remains');
  assert.equal(injuriesOf(g, g).chest.grade, 'heavy', 'and the injury');
});

test('a bandage stops it, on the bandage\'s page; it shows after the word; the time left halves, a point of weakness off', () => {
  const g = landed(3);
  injure(g, g, { place: 'arm', kind: 'sharp', grade: 'heavy' });
  give(g, 'bandage');
  const left = injuriesOf(g, g).arm.left;
  assert.equal(weaknessOf(g, g), 2);
  const labels = itemPage(g, 'bandage');
  assert.ok(labels.includes(TEXT.body.tend.bandage('torn arm')), labels.join('|'));
  const turn = g.turn;
  act(g, { type: 'choose', index: labels.indexOf(TEXT.body.tend.bandage('torn arm')) });
  assert.equal(g.turn, turn + CONFIG.body.tend.turns, 'five quiet turns');
  assert.ok(!bleedingNow(g, g));
  assert.ok(injuriesOf(g, g).arm.left < left / 2 + 1);
  assert.equal(weaknessOf(g, g), 1);
  assert.ok(!g.items.some((it) => it.key === 'bandage'), 'used up');
  assert.ok(page(g).includes(TEXT.body.how('torn arm', [TEXT.body.injury.tended.bandaged])));
  // a bandage is clean: it never festers; a rag stops the blood and leaves it open
  assert.equal(festerRisk(g, g, 1), 0);
  injure(g, g, { place: 'leg', kind: 'sharp', grade: 'plain' });
  give(g, 'rag');
  const rag = itemPage(g, 'rag');
  act(g, { type: 'choose', index: rag.indexOf(TEXT.body.tend.bandage('cut leg')) });
  assert.ok(!bleedingNow(g, g));
  assert.equal(festerRisk(g, g, 1), 1, 'a rag leaves the wound to fester');
  assert.ok(sickWith(g, g, 'woundFever'), 'and the fever comes with it');
});

test('a stick and a tie set a broken limb, which will not mend crooked; tending waits for nothing hostile in sight', () => {
  const g = landed(4);
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'heavy' });
  const torch = { key: 'torch', at: 'hand', inHand: true };
  g.items.push(torch);
  assert.deepEqual(tendings(g, torch), [], 'no tie: no set');
  give(g, 'tape');
  assert.deepEqual(tendings(g, torch), [{ act: 'set', place: 'leg' }]);
  const labels = itemPage(g, 'torch');
  act(g, { type: 'choose', index: labels.indexOf(TEXT.body.tend.set('broken leg')) });
  assert.equal(injuriesOf(g, g).leg.tended.set, true);
  assert.ok(!g.items.some((it) => it.key === 'tape' || it.key === 'torch'), 'the stick and the tie used up');
  g.turn += CONFIG.body.injury.crooked + 1;
  for (let k = 0; k < 3; k++) act(g, { type: 'wait' });
  assert.ok(!injuriesOf(g, g).leg.crooked);
});

test('washing ends festering and the fever it brought; a pill eases an injury a while', () => {
  const g = landed(5);
  injure(g, g, { place: 'arm', kind: 'burning', grade: 'plain' });
  assert.equal(festerRisk(g, g, 1), 1);
  assert.ok(injuriesOf(g, g).arm.festers);
  assert.ok(page(g).includes(TEXT.body.condition.fevered));
  const before = weaknessOf(g, g);
  assert.equal(before, 1 + 2, 'the burn 1, the fever 2');
  give(g, 'alcohol');
  const labels = itemPage(g, 'alcohol');
  act(g, { type: 'choose', index: labels.indexOf(TEXT.body.tend.wash('burnt arm')) });
  assert.ok(!injuriesOf(g, g).arm.festers);
  assert.ok(!sickWith(g, g, 'woundFever'));
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'plain' });
  give(g, 'pills');
  const pills = itemPage(g, 'pills');
  act(g, { type: 'choose', index: pills.indexOf(TEXT.body.tend.pill('sprained leg')) });
  const turn = g.turn;
  act(g, { type: 'move', dir: currentRoom(g).t[g.y * 7 + g.x + 1] === 'wall' ? 'w' : 'e' });
  assert.equal(g.turn, turn + 1, 'eased: no limp');
});

test('a treatment: hp refilled, the bleeding stopped, a step of pale lifted, the chosen injury mended; never a grave one', () => {
  const g = landed(6);
  g.hp = 3;
  g.body.pale = 2;
  injure(g, g, { place: 'arm', kind: 'sharp', grade: 'heavy' });
  injure(g, g, { place: 'head', kind: 'blunt', grade: 'grave' });
  treat(g, 'arm');
  assert.equal(g.hp, g.maxHp);
  assert.equal(g.body.pale, 1);
  assert.equal(injuriesOf(g, g).arm, undefined);
  assert.equal(injuriesOf(g, g).head.grade, 'grave');
  // the machine's page: your injuries as choices, and a battery of 3 charges a treatment, 50 turns
  injure(g, g, { place: 'leg', kind: 'sharp', grade: 'plain' });
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  const at = { x: 1, y: 1 };
  room.fx[idx(at.x, at.y)] = { kind: 'healingMachine', x: at.x, y: at.y, battery: { charges: 4 } };
  openTreatment(g, room, at.x, at.y);
  const labels = view(g).event.options.map((o) => o.label);
  assert.deepEqual(labels.slice(0, 2), ['cut leg', TEXT.body.treat.lie]);
  const turn = g.turn;
  g.hp = 5;
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.turn, turn + CONFIG.body.treatment.turns);
  assert.equal(injuriesOf(g, g).leg, undefined);
  assert.equal(g.hp, g.maxHp);
  assert.equal(room.fx[idx(at.x, at.y)].battery.charges, 1);
  // too few charges: it does not start
  openTreatment(g, room, at.x, at.y);
  act(g, { type: 'choose', index: 0 });
  assert.ok(g.log.some((l) => l.text === TEXT.body.treat.dead));
  assert.ok(!isHelpless(g, g));
});

test('a whole treatment lies you down helpless 50 turns', () => {
  const g = landed(7);
  g.hp = 2;
  assert.ok(treatment(g, null));
  assert.equal(g.hp, g.maxHp);
});
