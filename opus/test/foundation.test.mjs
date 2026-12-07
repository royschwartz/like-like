// The foundation's review (after F1 to F3): what the three stages left that the contract
// (ARCHITECTURE.md) promises and the code did not yet do, and what was found wrong in play. Each
// test is one finding.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { defineKinds, on } from '../src/core/hooks.js';
import { canPass, mayStand, setTerrain, fxAt, STEP } from '../src/core/world.js';
import { say, statusLines } from '../src/core/log.js';
import { CONFIG } from '../src/config.js';
import { goToLevel, descend, ascend } from '../src/core/ways.js';
import { endTurn } from '../src/core/turn.js';
import { harm } from '../src/sys/body/api.js';
import { animalsOf, wakeAnimal, wayTo } from '../src/sys/animals/api.js';
import { stockAt } from '../src/sys/life/api.js';
import { looseIn, layDown } from '../src/sys/items/api.js';
import { TEXT } from '../src/text.js';

const S = 7;
const idx = (x, y) => y * S + x;
const choose = (g, words) => {
  const i = view(g).event.options.findIndex((o) => o.label.includes(words));
  assert.ok(i >= 0, `a choice "${words}" on ${view(g).event.id}`);
  return act(g, { type: 'choose', index: i });
};

test('a rope taken back up gives the square under it its own ground again (grass stays grass)', () => {
  const g = newGame({ seed: 3 });
  const below = g.levels[1].places[4];
  setTerrain(below, idx(3, 4), 'grass');
  goToLevel(g, 0, 4, 3, 3);
  g.items.push({ key: 'rope', inHand: true });
  act(g, { type: 'move', dir: 's' }); // the hole's page
  choose(g, TEXT.hole.tie);
  assert.equal(below.t[idx(3, 4)], 'rope');
  choose(g, TEXT.readout.who.rope); // pressed: back up into your hands
  assert.equal(below.t[idx(3, 4)], 'grass');
  assert.equal(below.ropeUp, null);
  // a rope a level file hangs: the same
  const l4 = g.levels[4].places[6];
  const l5 = g.levels[5].places[6];
  const { x, y } = l4.hole;
  assert.equal(l5.t[idx(x, y)], 'rope');
  const was = l4.hole.under;
  assert.ok(was && was !== 'rope', 'the ground under a hung rope is kept');
  goToLevel(g, 4, 6, l4.hole.out.x, l4.hole.out.y);
  g.event = null;
  const dir = Object.keys(STEP).find((d) => l4.hole.out.x + STEP[d][0] === x && l4.hole.out.y + STEP[d][1] === y);
  act(g, { type: 'move', dir });
  g.items = [];
  choose(g, TEXT.readout.who.rope);
  assert.equal(l5.t[idx(x, y)], was);
});

test('purplish grass whose room keeps no worms gives none (level 2\'s worm ground until it is filled)', () => {
  const g = newGame({ seed: 4 });
  goToLevel(g, 2, 8, 2, 2);
  const room = currentRoom(g);
  assert.equal(room.t[idx(2, 2)], 'grass');
  room.stocks = []; // level 2's file fills it (December 7): its worms out, ground that keeps none
  assert.equal(stockAt(room, 'worms'), null);
  g.known.worms = true;
  for (let k = 0; k < 3; k++) {
    act(g, { type: 'ability', id: 'dig' });
    assert.ok(!g.items.some((it) => it.key === 'worms'), 'no worms from ground that keeps none');
    assert.ok(!looseIn(room).some((it) => it.key === 'worms'));
  }
  assert.ok(g.log.some((l) => l.text === TEXT.life.log.digNothing));
});

test('the blocks hooks keep you and animals off a square (ARCHITECTURE.md 2.2)', () => {
  let wall = null;
  on('blocks', (g, room, x, y, who) => !!wall && room === wall.room && x === wall.x && y === wall.y && (wall.who === 'any' || (wall.who === 'you') === (who === g)));
  const g = newGame({ seed: 5 });
  const room = currentRoom(g);
  [g.x, g.y] = [3, 4];
  wall = { room, x: 3, y: 3, who: 'you' };
  const turn = g.turn;
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.x, g.y, g.turn], [3, 4, turn], 'no step and no turn');
  assert.ok(mayStand(g, room, 3, 3, null), 'the hook said only you');
  wall.who = 'any';
  assert.ok(!mayStand(g, room, 3, 3, null), 'and now animals too');
  wall = null;
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual([g.x, g.y], [3, 3]);
});

test('a passage lets bodies through up to the size its kind says (2.9 lets.body); you are medium unless a size hook says', () => {
  defineKinds('passages', [{ key: 'review.narrow', lets: { body: 'small', sight: true, light: true, sound: true, gas: true, water: true, fire: true } }]);
  let small = false;
  on('size', (g, who) => (small && who === g ? 'small' : null));
  const g = newGame({ seed: 6 });
  const room = currentRoom(g); // level 1's soft grass: a gap on every side
  room.pass.e.kind = 'review.narrow';
  assert.ok(canPass(room, 'e'), 'no size: any body it lets through at all');
  assert.ok(canPass(room, 'e', 'small'));
  assert.ok(!canPass(room, 'e', 'medium'));
  assert.ok(!canPass(room, 'e', 'large'));
  [g.x, g.y] = [5, 3];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.room, 4, 'too large for it');
  small = true;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.room, 5, 'small enough');
  // an animal finds its way by its size: from the worm ground to the soft grass the narrow gap is
  // the only way (the golden door is shut)
  assert.equal(wayTo(g.level, 5, 4, 'medium'), null);
  assert.equal(wayTo(g.level, 5, 4, 'small'), 'w');
  room.pass.e.kind = 'open';
  assert.equal(wayTo(g.level, 5, 4, 'medium'), 'w');
});

test('enterLevel and leaveLevel come at the start of a game and on waking after a death (2.2: start, wake)', () => {
  const hows = [];
  on('enterLevel', (g, level, how) => hows.push(['enter', level.depth, how]));
  on('leaveLevel', (g, level, how) => hows.push(['leave', level.depth, how]));
  const g = newGame({ seed: 7 });
  assert.deepEqual(hows, [['enter', 1, 'start']]);
  const steps = g.body.steps;
  const ev = [];
  harm(g, g, { much: 99 }, ev);
  assert.equal(g.depth, 0, 'awake beside the chamber\'s bed');
  assert.deepEqual(hows.slice(1), [['leave', 1, 'wake'], ['enter', 0, 'wake']]);
  assert.equal(g.body.steps, steps, 'waking takes no step');
  const opened = newGame({ seed: 7, opening: true });
  assert.deepEqual(hows.at(-1), ['enter', 0, 'start']);
  assert.equal(opened.event.id, 'waking');
});

test('a level you leave stays as you left it: its animals, its stocks, its clock and what lies on it', () => {
  const g = newGame({ seed: 8 });
  const l1 = g.levels[1];
  const toad = animalsOf(l1)[0];
  wakeAnimal(g, toad);
  const worms = stockAt(l1.places[5], 'worms');
  worms.now = 1;
  const before = JSON.stringify({ toad, worms, clock: l1.clock });
  // down the stairs at the tower, wait there, drop a thing, and come back up
  goToLevel(g, 1, 2, 5, 3);
  const ev = [];
  descend(g, ev, 6, 3);
  assert.equal(g.depth, 2);
  layDown(currentRoom(g), { key: 'dagger' }, 4, 3);
  for (let k = 0; k < 120; k++) endTurn(g, ev);
  assert.equal(JSON.stringify({ toad, worms, clock: l1.clock }), before, 'level 1 froze while you were away');
  const l2clock = g.level.clock;
  goToLevel(g, 2, 2, 5, 3);
  ascend(g, ev, 6, 3);
  assert.equal(g.depth, 1);
  assert.equal(g.levels[2].clock, l2clock);
  assert.ok(looseIn(g.levels[2].places[2]).some((it) => it.key === 'dagger' && it.x === 4 && it.y === 3), 'the dagger lies where it was left');
  // and level 1 goes on from where it stood
  endTurn(g, ev);
  assert.equal(l1.clock, JSON.parse(before).clock + 1);
});

// Two lines an action at most (decision 83), where the foundation broke it (found by random play
// on every level).
const saidBy = (g, from) => g.log.filter((l) => l.id >= from);
const wrapped = (lines) => lines.reduce((n, l) => n + statusLines(l.text), 0);

test('two lines at most: taking from the closet with your hands full says the taking, and the swap only if both fit', () => {
  const g = newGame({ seed: 9 });
  goToLevel(g, 0, 4, 3, 2);
  g.items = [{ key: 'belt', at: 'hand', inHand: true }];
  act(g, { type: 'move', dir: 'n' }); // the closet's page
  const from = g.nextLogId;
  choose(g, TEXT.items.thing.rope);
  const said = saidBy(g, from);
  assert.ok(wrapped(said) <= CONFIG.saysAtMost, said.map((l) => l.text).join(' | '));
  assert.ok(said.some((l) => l.text === TEXT.items.log.take(TEXT.items.thing.rope)));
  assert.ok(g.items.some((it) => it.key === 'rope'));
  assert.ok(fxAt(currentRoom(g), 3, 1).items.some((it) => it.key === 'belt'), 'the belt went in its place');
});

test('two lines at most: a fall that says something itself and hurts you says the hurt, and what you land in only if it fits', () => {
  let loud = false;
  on('fell', (g) => {
    if (!loud) return null;
    say(g, 'a long line the fall says by itself, as what wore', 'plain');
    return 'and a long hurt that the fall answers with';
  });
  const g = newGame({ seed: 10 });
  goToLevel(g, 0, 4, 3, 3);
  act(g, { type: 'move', dir: 's' }); // the hole's page
  loud = true;
  const from = g.nextLogId;
  choose(g, TEXT.hole.jump);
  const said = saidBy(g, from);
  assert.equal(g.depth, 1);
  assert.ok(wrapped(said) <= CONFIG.saysAtMost, said.map((l) => l.text).join(' | '));
  assert.equal(said.at(-1).text, 'and a long hurt that the fall answers with');
});

test('two lines at most: what a dig finds is said over a line that came by itself in its turns', () => {
  const g = newGame({ seed: 11 });
  goToLevel(g, 1, 5, 2, 2);
  g.known.worms = true;
  g.energy = 1; // the dig's effort leaves you spent, which its turns would say
  const from = g.nextLogId;
  act(g, { type: 'ability', id: 'dig' });
  const said = saidBy(g, from);
  assert.ok(wrapped(said) <= CONFIG.saysAtMost, said.map((l) => l.text).join(' | '));
  assert.ok(said.some((l) => l.text === TEXT.life.log.digFound));
  assert.ok(g.items.some((it) => it.key === 'worms'));
});
