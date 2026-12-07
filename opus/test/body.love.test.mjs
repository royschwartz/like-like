// Love, death and the end (part 08 L, M, N; ARCHITECTURE.md F3 steps 1 and 2): a kill by your doing
// gives love by size, the toad 2; a waking costs 1, never below 0; you wake with exactly 3 hp and
// at least 3 energy, and nothing else is cured; dying with no love ends the game on a black page,
// from which a press goes to the title of a new game. The winning end is the same page, its own
// slot, for the lords to call.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { gainLove, loseLove, endGame, wakingPrice, harm, apply } from '../src/sys/body/api.js';
import { makeAnimal, woundAnimal } from '../src/sys/animals/api.js';
import { putToad, TOP_FLOOR } from './helpers.mjs';

const B = CONFIG.body;

const TOADROW = () => KINDS.creatures.goldenToad;

// A toad beside you, awake and against you, that cannot miss, and you at 1 hp: killed.
function killedByToad(g) {
  const lands = TOADROW().blow.lands;
  try {
    TOADROW().blow.lands = 1;
    putToad(g, g.x + 1, g.y, false);
    g.hp = 1;
    for (let k = 0; k < 5; k++) if (act(g, { type: 'wait' }).some((e) => e.type === 'death')) return true;
    return false;
  } finally {
    TOADROW().blow.lands = lands;
  }
}
test('a game begins with hp 10 of 10, love 10, and the stat row shows hp out of 10', () => {
  const g = newGame({ seed: 1 });
  assert.equal(B.player.hp, 10);
  assert.deepEqual([g.hp, g.maxHp, g.love], [10, 10, 10]);
  assert.equal(view(g).stats.hp, 10);
  assert.equal(view(g).stats.maxHp, 10);
});

test('killing the toad by your hand gives 2 love; killed by anything else, none', () => {
  const g = newGame({ seed: 2 });
  const room = currentRoom(g);
  const toad = putToad(g, g.x + 1, g.y, true);
  toad.hp = 1;
  g.items.push({ key: 'dagger', at: 'hand', inHand: true }); // a blade kills; fists knock out (E7)
  const love = g.love;
  act(g, { type: 'move', dir: 'e' }); // its page; attack it asleep: always hit
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.animals.toad.attack) });
  assert.ok(!room.animals.includes(toad), 'dead');
  assert.equal(g.love, love + B.love.kill.medium);
  assert.equal(B.love.kill.medium, 2);
  // a thing thrown counts as your hand too
  const second = putToad(g, g.x + 2, g.y, true);
  second.hp = 1;
  harm(g, second, { much: 1, kind: 'sharp', by: g }, []);
  assert.equal(g.love, love + 4);
  // killed by the world: no love
  const third = makeAnimal('goldenToad', room, 1, 1, { id: 'a98', asleep: true });
  room.animals.push(third);
  woundAnimal(g, room, third, 99, [], 'world');
  assert.equal(g.love, love + 4);
});

test('love moves in whole points and never below 0', () => {
  const g = newGame({ seed: 3 });
  assert.equal(gainLove(g, 3, 'test'), 3);
  assert.equal(g.love, 13);
  assert.equal(loseLove(g, 20, 'test'), 13);
  assert.equal(g.love, 0);
  assert.equal(loseLove(g, 1, 'test'), 0);
  assert.equal(wakingPrice(g), 1);
});

test('dying wakes you by your bed with exactly 3 hp, a love less, at least 3 energy, and cures nothing', () => {
  const g = newGame({ seed: 4 });
  g.body.injuries.leg = { kind: 'blunt', grade: 'plain', since: g.turn, left: 300, tended: {}, bled: 0, name: 'sprain' };
  g.body.belly = 0.3;
  g.body.vigour = -1;
  g.wokeAt = g.turn - 200;
  g.energy = 1;
  const awake = g.turn - g.wokeAt;
  const love = g.love;
  assert.ok(killedByToad(g), 'the toad killed you');
  assert.equal(g.depth, 0);
  assert.deepEqual([g.x, g.y], [TOP_FLOOR.bed.wake.x, TOP_FLOOR.bed.wake.y], 'beside the bed');
  assert.equal(g.hp, B.wake.hp);
  assert.equal(g.love, love - 1);
  assert.equal(g.energy, B.wake.energy, 'at least 3 energy');
  assert.equal(g.body.wakings, 1);
  // nothing else is cured
  assert.ok(g.body.injuries.leg?.grade !== undefined, 'the sprain carries');
  assert.ok(g.body.belly < 0.31, 'hunger carries');
  assert.equal(g.body.vigour, -1, 'lost vigour carries');
  assert.ok(g.turn - g.wokeAt >= awake, 'not a sleep: the count of waking runs on');
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.youDie));
});

test('you wake with what energy you had, if it was more than 3; and with the top of hp if it is under 3', () => {
  const g = newGame({ seed: 5 });
  g.energy = 6;
  assert.ok(killedByToad(g));
  assert.ok(g.energy >= 5, `kept: ${g.energy}`);
  // a top of hp lowered to 2 for a while (a dose on the top of hp)
  apply(g, g, { line: 'topHp', does: 'takes', much: 8, long: { dose: 1000 }, source: 'test' });
  assert.ok(killedByToad(g));
  assert.equal(g.hp, 2);
});

test('with no love, dying ends the game: one black page, then a press goes to the title of a new game', () => {
  const g = newGame({ seed: 6, opening: true });
  // risen
  while (g.event) act(g, view(g).event.options.length ? { type: 'choose', index: 0 } : { type: 'next' });
  [g.x, g.y] = [TOP_FLOOR.bed.wake.x, TOP_FLOOR.bed.wake.y];
  g.love = 0;
  const seed = g.seed;
  assert.ok(killedByToad(g));
  assert.equal(g.over, 'lost');
  const v = view(g);
  assert.equal(v.event.id, 'end');
  assert.deepEqual(v.event.lines, [], 'the slot is left off: a black page');
  assert.deepEqual(v.event.options, [], 'nothing to choose, no way back');
  assert.equal(v.event.out, false);
  assert.ok(TEXT.body.end.lost.startsWith('['), 'his to write');
  // nothing else moves it
  for (const a of [{ type: 'wait' }, { type: 'move', dir: 'n' }, { type: 'back' }, { type: 'context' }]) act(g, a);
  assert.equal(view(g).event.id, 'end');
  // a press: a new game, at its title
  const ev = act(g, { type: 'next' });
  assert.ok(ev.some((e) => e.type === 'restart'));
  assert.equal(g.over, null);
  assert.notEqual(g.seed, seed);
  assert.equal(g.event.id, 'waking');
  assert.equal(g.event.page, 'title');
  assert.deepEqual([g.hp, g.love, g.body.belly], [10, 10, 1]);
});

test('at 0 love you live, empty, and the next death is the last', () => {
  const g = newGame({ seed: 8 });
  g.love = 1;
  assert.ok(killedByToad(g));
  assert.equal(g.love, 0);
  assert.equal(g.over, null, 'you woke');
  assert.ok(killedByToad(g));
  assert.equal(g.over, 'lost');
});

test('the winning end: the same black page with its own slot; a press begins a new game', () => {
  const g = newGame({ seed: 9 });
  const ev = [];
  endGame(g, 'won', ev);
  assert.equal(g.over, 'won');
  assert.ok(ev.some((e) => e.type === 'end' && e.how === 'won'));
  assert.equal(view(g).event.id, 'end');
  assert.deepEqual(view(g).event.lines, []);
  assert.ok(TEXT.body.end.won.startsWith('['));
  assert.equal(g.event.love, g.love, 'what the page could read (N4)');
  act(g, { type: 'next' });
  assert.equal(g.over, null);
  assert.equal(g.event, null, 'a game made without the waking begins straight in');
  assert.throws(() => endGame(g, 'drawn'), /lost or won/);
});
