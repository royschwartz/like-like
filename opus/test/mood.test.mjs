// The mood (December 4): "the waves should get stronger and fiercer if your mood shifts, if
// something scary happens, they'll be dynamic throughout the game. going through very calm
// (but still moving)". One hidden number, 0 to 1, which only the waves at the end of the stat
// row show. The rules are Claude's, provisional (CONFIG.mood).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { putToad } from './helpers.mjs';

const M = CONFIG.mood;

// A game in bed at the top, risen at once, or after the dream.
function risen(seed = 7, dream = false) {
  const g = newGame({ seed, edition: 'esoteric', opening: true });
  for (let k = 0; k < 4; k++) act(g, { type: 'next' }); // to where you open your eyes
  if (!dream) {
    act(g, { type: 'choose', index: 0 }); // rise from your bed
    act(g, { type: 'choose', index: 0 }); // rise!
  }
  else {
    act(g, { type: 'choose', index: 1 }); // sleep a little longer
    for (let k = 0; k < 12 && view(g).event; k++) {
      const { options } = view(g).event;
      act(g, options.length ? { type: 'choose', index: options.length - 1 } : { type: 'next' });
    }
  }
  assert.equal(view(g).event, null);
  return g;
}
const wait = (g, turns = 1) => {
  for (let k = 0; k < turns; k++) act(g, { type: 'wait' });
};

test('you rise calm, and out of the dream you rise stirred', () => {
  assert.equal(view(risen()).mood, M.waking);
  assert.equal(view(risen(7, true)).mood, M.dreamt);
  assert.ok(M.waking < 0.2 && M.dreamt > M.waking);
});

test('the mood is from 0 to 1, and with nothing wrong it settles toward calm, turn by turn', () => {
  const g = risen(7, true);
  let last = view(g).mood;
  for (let k = 0; k < 60; k++) {
    wait(g);
    const now = view(g).mood;
    assert.ok(now >= 0 && now <= 1);
    assert.ok(now < last, `turn ${k}: ${now} after ${last}`);
    last = now;
  }
  assert.ok(last < 0.03, `after sixty turns: ${last}`);
});

test('opening a page of your own takes no turn and changes no mood', () => {
  const g = risen(7, true);
  const was = view(g).mood;
  act(g, { type: 'menu', id: 'psy' });
  act(g, { type: 'back' });
  act(g, { type: 'menu', id: 'options' });
  act(g, { type: 'menu', id: 'options' });
  assert.equal(view(g).event, null);
  assert.equal(view(g).mood, was);
});

test('something awake and against you in the room frightens at once, and while it stays', () => {
  const g = risen();
  wait(g, 30);
  const calm = view(g).mood;
  putToad(g, 5, 5); // awake, and not calm: hostile
  wait(g);
  const startled = view(g).mood;
  assert.ok(startled > calm + M.turned * 0.9, `${startled} after ${calm}`);
  // it stays up while the thing is there, however long: never back to calm
  for (let k = 0; k < 6 && g.hp === g.maxHp; k++) wait(g);
  assert.ok(view(g).mood >= M.threat * 0.8, `still ${view(g).mood}`);
});

test('a blow raises it, and being wounded keeps it from settling all the way', () => {
  const g = risen();
  wait(g, 30);
  const before = view(g).mood;
  putToad(g, g.x + 1, g.y);
  wait(g);
  const was = view(g).mood; // startled by it already
  let turns = 0;
  while (g.hp === g.maxHp && turns < 40) {
    wait(g);
    turns++;
  }
  assert.ok(g.hp < g.maxHp, 'the toad never landed a blow');
  if (turns > 1) assert.ok(view(g).mood > was, `${view(g).mood} after the blow, ${was} before it`);
  assert.ok(view(g).mood > before + M.turned + M.hurt * 0.5, `${view(g).mood} after the blow`);
  // the toad gone, it settles, but not to calm while you are hurt
  g.level.rooms[g.room].toad = null;
  wait(g, 120);
  const settled = view(g).mood;
  const wounded = M.wounded * (1 - g.hp / g.maxHp) + M.ailing * g.afflictions.length;
  assert.ok(Math.abs(settled - wounded) < 0.02, `settled at ${settled}, wounded ${wounded}`);
  assert.ok(settled > 0.1);
});

test('dying, you wake stirred', () => {
  const g = risen();
  wait(g, 30);
  putToad(g, g.x + 1, g.y);
  let died = false;
  for (let k = 0; k < 400 && !died; k++) died = act(g, { type: 'wait' }).some((e) => e.type === 'death');
  assert.ok(died, 'the toad never killed you');
  // (the turn you died on has passed, so it has begun to settle)
  assert.ok(view(g).mood >= M.died * (1 - M.settles) - 1e-9, `${view(g).mood} on waking`);
});

test('a memory coming back stirs you', () => {
  const g = risen();
  wait(g, 30);
  const was = view(g).mood;
  g.recall = { id: Object.keys(CONFIG.memoryColors)[0], turn: g.turn };
  wait(g);
  assert.equal(g.memories.length, 1);
  assert.ok(view(g).mood > was + M.memory * 0.8, `${view(g).mood} after ${was}`);
});

test('the archived original has no mood, and a new game begins as you rise', () => {
  const o = newGame({ seed: 3 });
  for (let k = 0; k < 20; k++) act(o, { type: 'wait' });
  assert.equal(view(o).mood, 0);
  const g = risen(7, true);
  act(g, { type: 'menu', id: 'options' });
  const restart = view(g).event.options.findIndex((opt) => opt.label === 'restart');
  assert.ok(restart >= 0);
  act(g, { type: 'choose', index: restart });
  assert.equal(g.mood, M.waking);
});
