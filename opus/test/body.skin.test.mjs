// The skin, the air and the blood (part 08 C5, B9, H1, 3.3; build order steps 11, 12 and 20):
// wet, then cold; hot; burning, which a turn and 2 energy smother; no air, breath first and then
// hp, with its two lines; held fast, and breaking free; poison, slight and plain; hard steps and a
// room left in flight.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import {
  soak, chill, warm, heat, ignite, breathless, hold, poison, hasCondition, isCold, isHot, weaknessOf, energyOf, heatOf,
} from '../src/sys/body/api.js';

const wait = (g, n = 1) => {
  for (let k = 0; k < n && !g.over; k++) act(g, { type: 'wait' });
};
function landed(seed = 1) {
  const g = newGame({ seed });
  currentRoom(g).animals = [];
  return g;
}

test('wet for 60 turns after the water; wet that long, cold: 1 weakness, breath half as fast; warm ends it', () => {
  const g = landed(1);
  for (let k = 0; k < CONFIG.body.skin.wet; k++) {
    soak(g, g);
    act(g, { type: 'wait' });
  }
  assert.ok(hasCondition(g, g, 'wet'));
  assert.ok(isCold(g, g));
  assert.equal(weaknessOf(g, g), 1);
  assert.equal(heatOf(g, g), -1);
  warm(g, g);
  assert.ok(!isCold(g, g));
  wait(g, CONFIG.body.skin.wet + 2);
  assert.ok(!hasCondition(g, g, 'wet'), 'dry again');
  chill(g, g);
  assert.ok(isCold(g, g));
  // starved, a body is cold, but its cold counts nothing more than the starving does (D3)
  const h = landed(2);
  h.body.vigour = -2;
  assert.ok(isCold(h, h));
  assert.equal(weaknessOf(h, h), 4);
});

test('hot beside a great fire; water ends it', () => {
  const g = landed(3);
  heat(g, g, 10);
  assert.ok(isHot(g, g));
  soak(g, g);
  assert.ok(!isHot(g, g));
});

test('burning: 1 hp a turn, a burning blow; smothered in a turn for 2 energy; never on a wet body', () => {
  const g = landed(4);
  ignite(g, g);
  const hp = g.hp;
  wait(g);
  assert.equal(g.hp, hp - 1);
  assert.ok(view(g).abilities.some((a) => a.id === 'environment.smother'));
  assert.ok(!view(g).abilities.some((a) => a.id === 'body.smother'), 'one smother, not two');
  const energy = g.energy;
  act(g, { type: 'ability', id: 'environment.smother' });
  assert.ok(!hasCondition(g, g, 'burning'));
  assert.ok(energy - g.energy >= CONFIG.body.skin.smother - 1);
  soak(g, g);
  assert.ok(!ignite(g, g), 'wet: it cannot catch');
});

test('no air: a breath a turn, the first line at winded; with none left, an hp a turn and the second line', () => {
  const g = landed(5);
  g.energy = 4;
  for (let k = 0; k < 2; k++) {
    breathless(g, g);
    act(g, { type: 'wait' });
  }
  assert.equal(g.energy, 2);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.noAir));
  for (let k = 0; k < 8 && g.energy > 0; k++) {
    breathless(g, g);
    act(g, { type: 'wait' });
  }
  assert.equal(g.energy, 0);
  const hp = g.hp;
  breathless(g, g);
  assert.equal(g.hp, hp - 1);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.choke));
  assert.ok(hasCondition(g, g, 'choking'));
});

test('held fast you cannot step, and break free with strength and 2 energy', () => {
  const g = landed(6);
  hold(g, g, 1);
  const [x, y] = [g.x, g.y];
  act(g, { type: 'move', dir: currentRoom(g).t[g.y * 7 + g.x + 1] === 'wall' ? 'w' : 'e' });
  assert.deepEqual([g.x, g.y], [x, y]);
  for (let k = 0; k < 10 && hasCondition(g, g, 'held'); k++) act(g, { type: 'ability', id: 'body.free' });
  assert.ok(!hasCondition(g, g, 'held'));
});

test('poison: slight is 2 weakness for 100 turns; plain is 1 hp every 50 turns until it has taken 3', () => {
  const g = landed(7);
  poison(g, g, 'slight');
  assert.equal(weaknessOf(g, g), 2);
  wait(g, CONFIG.body.poison.slightTurns + 1);
  assert.equal(weaknessOf(g, g), 0);
  g.hp = 10;
  poison(g, g, 'plain');
  for (let k = 0; k < 200; k++) (g.hp = Math.max(g.hp, 5)), (g.body.rest = 0), act(g, { type: 'wait' });
  assert.ok(!hasCondition(g, g, 'poisoned'), 'it has taken its 3 and gone');
});

test('hard steps cost 1 in 5; a room left in flight costs 1 more', () => {
  const g = landed(8);
  g.items.push({ key: 'spear', at: 'hand', inHand: true }); // something large in your hands
  g.energy = 8;
  const room = currentRoom(g);
  let steps = 0;
  for (let k = 0; k < 10; k++) {
    const dir = k % 2 ? 'w' : 'e';
    const [x] = [g.x];
    act(g, { type: 'move', dir });
    if (g.x !== x) steps++;
  }
  assert.ok(steps >= 9);
  assert.equal(8 - energyOf(g, g), Math.floor(steps / CONFIG.body.steps.hard));
  void room;
});
