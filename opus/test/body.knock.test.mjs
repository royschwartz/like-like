// Blunt blows stun and knock out (part 08 E7, E8, E11; build order step 8), cover turns blows
// (E3, step 9), and a magic weapon's element rides on its blow (E12, step 22).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import {
  harm, isHelpless, isKnockedOut, isCowed, helplessWord, coverOf, rider, hasCondition, injuriesOf, energyOf,
} from '../src/sys/body/api.js';
import { putToad } from './helpers.mjs';

const BL = CONFIG.body.blunt;
const wait = (g, n = 1) => {
  for (let k = 0; k < n && !g.over; k++) act(g, { type: 'wait' });
};
function landed(seed = 1) {
  const g = newGame({ seed });
  currentRoom(g).animals = [];
  return g;
}

test('fists knock the toad out at its last hp: it lies helpless at none, and any blow then kills it', () => {
  const g = landed(1);
  const t = putToad(g, g.x + 1, g.y, false);
  t.hp = 1;
  t.energy = 0;
  for (let k = 0; k < 20 && !isKnockedOut(g, t); k++) {
    t.sawAt = g.turn;
    act(g, { type: 'move', dir: 'e' });
  }
  assert.ok(isKnockedOut(g, t));
  assert.equal(t.hp, 0);
  assert.ok(isHelpless(g, t));
  assert.equal(helplessWord(g, t), 'knockedOut');
  assert.ok(currentRoom(g).animals.includes(t), 'alive');
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.itOut('toad')));
  const hp = g.hp;
  wait(g, 5);
  assert.equal(g.hp, hp, 'it does not bite as it lies');
  const love = g.love;
  harm(g, t, { much: 1, kind: 'blunt', by: g });
  assert.ok(!currentRoom(g).animals.includes(t), 'any blow kills it');
  assert.equal(g.love, love + 2, 'and the love comes out');
});

test('left, it comes to after 50 turns with 1 hp, cowed toward you for a day', () => {
  const g = landed(2);
  const t = putToad(g, 1, 1, false);
  harm(g, t, { much: t.hp, kind: 'blunt', by: g });
  assert.ok(isKnockedOut(g, t));
  wait(g, BL.out + 1);
  assert.ok(!isKnockedOut(g, t));
  assert.equal(t.hp, BL.comesTo);
  assert.ok(isCowed(g, t));
  assert.ok(t.asleep || t.calm, 'it does not come at you');
});

test('a sharp last blow kills; a lord is never knocked out', () => {
  const g = landed(3);
  const t = putToad(g, 1, 1, false);
  const r = harm(g, t, { much: t.hp, kind: 'sharp', by: g });
  assert.ok(r.died);
  const u = putToad(g, 2, 2, false);
  u.lord = true;
  assert.ok(harm(g, u, { much: u.hp, kind: 'blunt', by: g }).died, 'a lord: only killing');
});

test('a blunt blow of a quarter of the top hp, or on the head, stuns: the turn lost, and not twice running', () => {
  const g = landed(4);
  const t = putToad(g, g.x + 1, g.y, false);
  t.hp = 8;
  const r = harm(g, t, { much: 2, kind: 'blunt', by: g, place: 'chest' });
  assert.ok(r.stunned);
  assert.ok(isHelpless(g, t));
  const hp = g.hp;
  t.sawAt = g.turn;
  act(g, { type: 'wait' });
  assert.equal(g.hp, hp, 'its turn lost');
  t.sawAt = g.turn;
  act(g, { type: 'wait' });
  assert.ok(!isHelpless(g, t), 'up again');
  assert.ok(!harm(g, t, { much: 2, kind: 'blunt', by: g, place: 'head' }).stunned, 'not on the turn after');
});

test('you, knocked out by a blunt blow: you lie where you fell and come to with 1 hp, nothing paid; a blow as you lie kills', () => {
  const g = landed(5);
  g.hp = 2;
  const love = g.love;
  const ev = [];
  const r = harm(g, g, { much: 3, kind: 'blunt', by: 'test' }, ev);
  assert.ok(r.out && !r.died);
  assert.ok(isKnockedOut(g, g));
  act(g, { type: 'wait' });
  assert.ok(!isKnockedOut(g, g));
  assert.equal(g.hp, 1);
  assert.equal(g.love, love, 'nothing paid');
  assert.equal(g.depth, 1, 'where you fell');
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.comeTo));
  // a second time, with the toad beside you: it kills you as you lie
  g.hp = 1;
  putToad(g, g.x + 1, g.y, false);
  harm(g, g, { much: 3, kind: 'blunt', by: 'test' });
  const ev2 = act(g, { type: 'wait' });
  assert.ok(ev2.some((e) => e.type === 'death'));
});

test('cover turns a blow: what you wear (each piece its cover), never more than 60; a turned blow does nothing', () => {
  const g = landed(6);
  KINDS.items.shirt.cover = 30; // a test's armour: part 07 gives the pieces their cover
  KINDS.items.pants.cover = 50;
  try {
    g.items.push({ key: 'shirt', at: 'worn', inHand: false }, { key: 'pants', at: 'worn', inHand: false });
    assert.equal(coverOf(g, g), CONFIG.body.cover.most);
    let turned = 0;
    for (let k = 0; k < 400; k++) {
      g.hp = 10;
      for (const it of g.items) it.ruin = 0; // (a turned blow may wear the piece: kept whole here)
      if (harm(g, g, { much: 1, kind: 'sharp', by: 'test' }).turned) turned++;
    }
    assert.ok(Math.abs(turned / 400 - 0.6) < 0.07, `${turned}`);
    // the world's harm (a fall, fire, thorns) is never turned
    assert.ok(!harm(g, g, { much: 1, kind: 'sharp', by: 'world' }).turned);
  } finally {
    delete KINDS.items.shirt.cover;
    delete KINDS.items.pants.cover;
  }
});

test('the elements of magic weapons ride on their blows', () => {
  const g = landed(7);
  const t = putToad(g, 1, 1, false);
  t.hp = 8;
  rider(g, t, 'red');
  assert.equal(t.hp, 7, 'fire: 1 more, burning');
  rider(g, t, 'deep-green');
  assert.equal(energyOf(g, t), 7, 'sleep: a breath more');
  rider(g, t, 'violet');
  assert.ok(hasCondition(g, t, 'poisoned'), 'venom');
  rider(g, t, 'white');
  assert.ok(hasCondition(g, t, 'cold'), 'frost');
  rider(g, t, 'flesh');
  assert.ok(hasCondition(g, t, 'bleeding'), 'blood');
  harm(g, t, { much: 1, kind: 'sharp', by: g, place: 'leg' });
  for (let k = 0; k < 40; k++) rider(g, t, 'black');
  assert.ok(Object.values(injuriesOf(g, t)).every((i) => i.since !== g.turn || i.festers));
});
