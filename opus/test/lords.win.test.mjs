// The whole win, played through the api (part 06 rules 28 to 34, the join's ruling 1): each of the
// game's three lords killed with its bane, its crown in its slot on the great door, the door open on
// the third, through it into the throne room, the computer used, the last page.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { goToLevel } from '../src/core/ways.js';
import { LORDS } from '../src/levels/plan.js';
import { TEXT } from '../src/text.js';
import { killWith, S } from './lords.helpers.mjs';

test('the win: the three lords killed with their banes, their crowns in the great door, the door open, the computer used', () => {
  const g = newGame({ seed: 7 });
  assert.deepEqual(g.lords.map((L) => L.kind), LORDS.map((l) => l.lord), 'the plan\'s three, in their slots');
  assert.deepEqual(g.crowns, [false, false, false]);
  const [lantern, shell, guide] = g.lords;
  const banes = { awareLantern: 'deepGreenStaff', namelessShell: 'lightGreenSickle', impersonalGuide: 'fleshMace' };

  // the throne room is shut: the great door is a wall you can walk into, the two rooms not joined
  const level = g.levels[12];
  const throne = level.places[4];
  const bottom = level.places[7];
  assert.equal(throne.kind, 'throneRoom');
  assert.equal(throne.t[6 * S + 3], 'greatDoorShut');
  assert.equal(bottom.t[0 * S + 3], 'greatDoorShut');
  assert.equal(throne.nb.s, null);
  assert.equal(bottom.nb.n, null);

  // each killed with its bane, in the order the player chooses: the Lantern, the Guide, the Shell
  let love = g.love;
  for (const L of [lantern, guide, shell]) {
    killWith(g, L, banes[L.kind]);
    assert.ok(L.dead, `${L.kind} killed`);
    assert.equal(g.crowns[L.slot], true, `${L.kind}: its crown in its slot`);
    assert.ok(g.love > love, `${L.kind}: love for its death`);
    love = g.love;
    // its body, the lower half of its sign in dim white, where it fell
    if (L.depth === g.depth && L.room === g.room) {
      const cell = view(g).cells.find((c) => c.thing?.id === L.id);
      assert.equal(cell?.thing.glyph.cut, 'lower');
      assert.equal(cell?.thing.glyph.color, 'dim-white');
    }
  }
  assert.deepEqual(g.crowns, [true, true, true]);

  // the door opened by itself on the third crown: a gap in both rooms, and a passage between them
  assert.equal(throne.t[6 * S + 3], 'door');
  assert.equal(bottom.t[0 * S + 3], 'door');
  assert.equal(throne.nb.s, bottom.id);
  assert.equal(bottom.nb.n, throne.id);
  assert.ok(level.passages.some((p) => [p.a, p.b].includes(throne.id) && [p.a, p.b].includes(bottom.id)));

  // from before the door (the Shell lies dead on its lower square) through it into the throne room
  goToLevel(g, 12, bottom.id, 3, 1);
  g.event = null;
  act(g, { type: 'move', dir: 'n' });
  assert.equal(currentRoom(g).kind, 'throneRoom', 'through the great door');
  // up to the computer, against the wall across from the door, and into it: its page
  for (let k = 0; k < 6 && g.event?.id !== 'computer'; k++) act(g, { type: 'move', dir: 'n' });
  assert.equal(g.event?.id, 'computer');
  const use = view(g).event.options.findIndex((o) => o.label === TEXT.lords.computer.use);
  assert.ok(use >= 0, 'with the three crowns in place, the computer can be used');
  act(g, { type: 'choose', index: use });

  // the last page: the game is won
  assert.equal(g.over, 'won');
  assert.equal(view(g).event.id, 'end');
  assert.equal(view(g).event.options.length, 0, 'no choices: a press goes on');
  act(g, { type: 'next' });
  assert.equal(g.over, null, 'a press begins a new game');
});

test('without the three crowns the computer ends nothing', () => {
  const g = newGame({ seed: 2 });
  g.crowns[0] = true;
  const throne = g.levels[12].places[4];
  goToLevel(g, 12, throne.id, 3, 2);
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.event?.id, 'computer');
  assert.ok(!view(g).event.options.some((o) => o.label === TEXT.lords.computer.use));
  assert.equal(g.over, null);
});
