// Madness (part 08 J9, 3.7; build order step 14): lunatic, phantoms at the edge of the light that
// read like any other and are gone when you come beside them, and false choices on pages that find
// nothing; demented, your own page lies; fool, the page reads calm with nothing listed.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { load, madnessOf, extraWord } from '../src/sys/body/api.js';

function landed(seed = 1) {
  const g = newGame({ seed });
  currentRoom(g).animals = [];
  return g;
}

test('lunatic: a phantom comes now and then at the edge of your sight; held on, it reads like an animal; beside it, it is gone', () => {
  const g = landed(1);
  load(g, 'vapour', 9);
  assert.equal(madnessOf(g), 2);
  let p = null;
  for (let k = 0; k < 600 && !p; k++) {
    act(g, { type: 'wait' });
    p = g.body.phantoms[0] ?? null;
  }
  assert.ok(p, 'one came');
  const i = p.y * 7 + p.x;
  const cell = view(g).cells[i];
  assert.ok(cell.over?.length && cell.phantom, 'drawn over the ground');
  if (p.kind !== 'you') {
    act(g, { type: 'observe', x: p.x, y: p.y });
    assert.match(g.log.at(-1).text, new RegExp(`^${TEXT.animals.name[p.kind]}, (sleeping|awake), `));
  }
  // walk up beside it: gone
  for (let k = 0; k < 6 && g.body.phantoms.length; k++) {
    act(g, { type: 'travel', x: p.x, y: p.y });
    act(g, { type: 'continue' });
  }
  for (let k = 0; k < 8 && g.body.phantoms.some((q) => q.x === p.x && q.y === p.y); k++) {
    const dx = Math.sign(p.x - g.x);
    const dy = Math.sign(p.y - g.y);
    act(g, { type: 'move', dir: Math.abs(p.x - g.x) >= Math.abs(p.y - g.y) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n' });
  }
  assert.ok(!g.body.phantoms.some((q) => q.x === p.x && q.y === p.y));
});

test('lunatic: one page in six carries a choice from another page, which costs a turn and finds nothing', () => {
  const g = landed(2);
  load(g, 'vapour', 9);
  let found = false;
  for (let k = 0; k < 80 && !found; k++) {
    act(g, { type: 'menu', id: 'psy' });
    const opts = view(g).event.options;
    const false_ = opts.findIndex((o) => [TEXT.hole.jump, TEXT.hole.climb, TEXT.animals.toad.listen, TEXT.animals.toad.attack].includes(o.label));
    if (false_ >= 0) {
      const turn = g.turn;
      act(g, { type: 'choose', index: false_ });
      assert.equal(g.turn, turn + 1);
      assert.ok(g.log.some((l) => l.text === TEXT.body.log.nothing));
      found = true;
    } else {
      act(g, { type: 'back' });
      act(g, { type: 'wait' });
    }
  }
  assert.ok(found);
});

test('the true half of an extra word, for the creatures\' readouts; the fool\'s page reads as if you were well', () => {
  const g = landed(3);
  load(g, 'vapour', 5);
  let got = null;
  for (let k = 0; k < 200 && !got; k++) {
    g.turn++;
    got = extraWord(g, 'test', { true: 'hungry', false: 'cold' });
  }
  assert.ok(got && ['hungry', 'cold'].includes(got.word));
  load(g, 'vapour', 12);
  act(g, { type: 'menu', id: 'psy' });
  const lines = view(g).event.lines.map((l) => l.text);
  assert.equal(lines[4], TEXT.body.condition.calm);
  assert.equal(lines.length, 6, 'nothing listed under the price of waking');
});
