// The things that are ways between levels (part 07 rules 33 to 37): rope that wears by climbs and
// parts when poor, cut and tied, the hook that throws it up from below, and ladders set up at a
// hole from above or below, climbed, taken down, and laid across a hole.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { climbsOf } from '../src/sys/items/api.js';
import { TOP_FLOOR } from './helpers.mjs';

const labels = (g) => view(g).event?.options.map((o) => o.label) ?? [];
const choose = (g, label) => {
  const k = labels(g).indexOf(label);
  assert.notEqual(k, -1, `choice there: ${label} in ${labels(g)}`);
  return act(g, { type: 'choose', index: k });
};
function risen(seed = 7) {
  const g = newGame({ seed, opening: true });
  for (let k = 0; k < 4; k++) act(g, { type: 'next' });
  act(g, { type: 'choose', index: 0 });
  act(g, { type: 'choose', index: 0 });
  return g;
}
const toHole = (g) => {
  [g.x, g.y] = [TOP_FLOOR.hole.out.x, TOP_FLOOR.hole.out.y];
  act(g, { type: 'move', dir: 'e' });
};
const withConfig = (over, fn) => {
  const was = CONFIG.items.rope;
  CONFIG.items.rope = { ...was, ...over };
  try {
    return fn();
  } finally {
    CONFIG.items.rope = was;
  }
};

test('a rope bears 8 climbs: good, then fair, then poor, as it is climbed down and up; how many is never shown', () => {
  const g = risen();
  g.items = [{ key: 'rope', at: 'hand', inHand: true }];
  toHole(g);
  choose(g, TEXT.hole.tie);
  const hole = currentRoom(g).hole;
  const seen = [];
  for (let k = 0; k < 6; k++) {
    g.energy = 8;
    if (g.depth === 0) {
      toHole(g);
      choose(g, TEXT.hole.climb);
    } else act(g, { type: 'ability', id: 'climb' });
    seen.push([climbsOf(hole.tiedTo), hole.tiedTo.ruin ?? 0]);
  }
  assert.deepEqual(seen, [[7, 0], [6, 0], [5, 1], [4, 1], [3, 1], [2, 2]]);
  // taken back, it is as worn as it was, and its page says its condition, not its climbs
  g.energy = 8;
  toHole(g);
  choose(g, TEXT.readout.who.rope);
  const rope = g.items.find((it) => it.key === 'rope');
  assert.deepEqual([rope.climbs, rope.ruin], [2, 2]);
  for (let k = 0; k < 4 && g.event; k++) act(g, { type: 'back' });
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: g.items.indexOf(rope) });
  const lines = view(g).event.lines.map((l) => l.text);
  assert.deepEqual(lines.slice(-2), [`${CONFIG.items.rope.yards} yards`, TEXT.items.inCondition('poor')]);
});

test('a poor rope parts under you one climb in four: you fall as from a jump, and it lies broken', () => withConfig({ parts: 1 }, () => {
  // down: from the chamber, a poor rope tied at the hole
  const g = risen();
  g.items = [{ key: 'rope', at: 'hand', inHand: true, ruin: 2, climbs: 2 }];
  toHole(g);
  choose(g, TEXT.hole.tie);
  assert.equal(currentRoom(g).hole.tiedTo.ruin, 2, 'tied, it keeps its wear');
  toHole(g);
  choose(g, TEXT.hole.climb);
  assert.equal(g.depth, 1);
  assert.ok(g.log.some((l) => l.text === TEXT.items.log.ropeParts));
  assert.equal(g.levels[0].places[4].hole.rope, null, 'nothing hangs there now');
  const fallen = currentRoom(g).loose.find((it) => it.key === 'rope');
  assert.deepEqual([fallen.ruin, fallen.x, fallen.y], [3, g.x, g.y], 'broken, at your feet');
  assert.notEqual(currentRoom(g).t[g.y * 7 + g.x], 'rope');
  // up: a poor rope hanging on level 8's north-west hole, climbed from level 9
  const h = newGame({ seed: 4 });
  const above = h.levels[8].places[0];
  assert.equal(above.hole.tiedTo.ruin, 2);
  h.depth = 9;
  h.level = h.levels[9];
  h.room = 0;
  [h.x, h.y] = [above.hole.x, above.hole.y];
  h.energy = 8;
  act(h, { type: 'ability', id: 'climb' });
  assert.equal(h.depth, 9, 'it parted before you were off the ground');
  assert.ok(h.log.some((l) => l.text === TEXT.items.log.ropeParts));
  assert.equal(above.hole.rope, null);
}));

test('cut with any blade into two pieces with the climbs the whole had; two pieces tied into one, as good as the worse', () => {
  const g = risen();
  g.items = [{ key: 'rope', at: 'hand', inHand: true, climbs: 6 }, { key: 'knife', at: 'kept', inHand: false }];
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 0 });
  choose(g, TEXT.items.item.cut);
  const ropes = [...g.items.filter((it) => it.key === 'rope'), ...currentRoom(g).loose.filter((it) => it.key === 'rope')];
  assert.deepEqual(ropes.map((r) => [r.yards, r.climbs]), [[3, 6], [3, 6]]);
  // tie them: both carried
  g.items = [{ key: 'rope', yards: 3, climbs: 6, at: 'hand', inHand: true }, { key: 'rope', yards: 3, climbs: 2, ruin: 2, at: 'kept', inHand: false }];
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 0 });
  choose(g, TEXT.items.item.join);
  assert.deepEqual(g.items.map((r) => [r.key, r.yards, r.climbs, r.ruin]), [['rope', undefined, 2, 2]]);
});

test('the hook: under a hole in the ceiling, the rope thrown up catches one time in two; at the top both come back', () => {
  const g = newGame({ seed: 8 });
  g.items = [{ key: 'rope', at: 'hand', inHand: true }, { key: 'hook', at: 'kept', inHand: false }];
  // level 1's landing square is under the chamber's hole
  assert.ok(view(g).abilities.some((a) => a.id === 'throwUp'));
  let tries = 0;
  while (view(g).abilities.some((a) => a.id === 'throwUp') && tries < 20) {
    act(g, { type: 'ability', id: 'throwUp' });
    tries++;
  }
  assert.ok(g.log.some((l) => l.text === TEXT.items.log.catches));
  assert.equal(currentRoom(g).t[g.y * 7 + g.x], 'rope', 'it hangs');
  assert.deepEqual(g.items, [], 'rope and hook up there');
  act(g, { type: 'ability', id: 'climb' });
  assert.equal(g.depth, 0);
  assert.deepEqual(g.items.map((it) => it.key).sort(), ['hook', 'rope']);
  assert.equal(g.levels[0].places[4].hole.rope, null);
});

test('a ladder: lowered from above, climbed down, taken down below, set up again from below, climbed up', () => {
  const g = risen();
  g.items = [{ key: 'woodenLadder', at: 'hand', inHand: true }];
  toHole(g);
  assert.ok(labels(g).includes(TEXT.items.item.lower));
  const turn = g.turn;
  g.energy = 8;
  choose(g, TEXT.items.item.lower);
  assert.equal(g.turn - turn, CONFIG.items.ladder.setTurns);
  assert.equal(g.energy <= 8 - CONFIG.items.ladder.setEnergy, true);
  const hole = currentRoom(g).hole;
  assert.equal(hole.ladder.key, 'woodenLadder');
  assert.equal(g.levels[1].places[4].t[4 * 7 + 3], 'ladder');
  // no rope tied at a hole with a ladder in it
  g.items = [{ key: 'rope', at: 'hand', inHand: true }];
  toHole(g);
  assert.ok(!labels(g).includes(TEXT.hole.tie));
  g.items = [];
  choose(g, TEXT.items.item.ladderDown);
  assert.deepEqual([g.depth, g.x, g.y], [1, 3, 4]);
  // held on: "ladder, standing"
  act(g, { type: 'move', dir: 'n' });
  act(g, { type: 'observe', x: 3, y: 4 });
  act(g, { type: 'move', dir: 's' });
  assert.equal(g.log.at(-1).text, `ladder, ${TEXT.items.doing.standing}`);
  g.energy = 8;
  act(g, { type: 'ability', id: 'takeDownLadder' });
  assert.equal(g.items[0].key, 'woodenLadder');
  assert.equal(hole.ladder, null);
  assert.notEqual(g.levels[1].places[4].t[4 * 7 + 3], 'ladder');
  g.energy = 8;
  act(g, { type: 'ability', id: 'setUpLadder' });
  assert.equal(hole.ladder.key, 'woodenLadder');
  g.energy = 8;
  act(g, { type: 'ability', id: 'ladderUp' });
  assert.equal(g.depth, 0);
  assert.deepEqual([g.x, g.y], [hole.out.x, hole.out.y]);
  // pulled up into empty hands
  toHole(g);
  g.energy = 8;
  choose(g, TEXT.items.item.raise);
  assert.equal(g.items[0].key, 'woodenLadder');
  assert.equal(hole.ladder, null);
  // the rope ladder hangs from above only
  g.items = [{ key: 'ropeLadder', at: 'hand', inHand: true }];
  const h = newGame({ seed: 9 });
  h.items = [{ key: 'ropeLadder', at: 'hand', inHand: true }];
  assert.ok(!view(h).abilities.some((a) => a.id === 'setUpLadder'), 'not set up from below');
});

test('laid flat, a ladder bridges a hole beside you: walked over, taken up again', () => {
  const g = risen();
  g.items = [{ key: 'aluminiumLadder', at: 'hand', inHand: true }];
  [g.x, g.y] = [2, 4];
  act(g, { type: 'ability', id: 'layLadder' });
  const room = currentRoom(g);
  assert.equal(room.t[4 * 7 + 3], 'bridge');
  assert.deepEqual(g.items, []);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.x, g.y], [0, 3, 4], 'over the hole on it');
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'ability', id: 'takeUpLadder' });
  assert.equal(room.t[4 * 7 + 3], 'hole');
  assert.equal(g.items[0].key, 'aluminiumLadder');
});
