// The waking (frozen after F1): a game begins in bed on the song, a screen at a time, and rises
// beside the bed. The full walk through its screens is in esoteric-pages.test.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { fxOf } from '../src/core/world.js';
import { TEXT } from '../src/text.js';
import { PAGES } from '../src/core/hooks.js';
import { wakingPage } from '../src/sys/waking/api.js';

test('a game asked to open begins in bed at the top, on the song; one made without it, below', () => {
  const g = newGame({ seed: 3, opening: true });
  assert.equal(g.depth, 0);
  assert.equal(view(g).event.id, 'waking');
  assert.equal(view(g).event.page, 'lines');
  assert.deepEqual(view(g).event.lines.map((l) => l.text), TEXT.waking.lines);
  assert.equal(PAGES.waking.back, false, 'no way back');
  const h = newGame({ seed: 3 });
  assert.equal(h.depth, 1);
  assert.equal(view(h).event, null);
});

test('the screens with no choices go on at a press; rising leaves you beside the bed, no turn gone', () => {
  const g = newGame({ seed: 3, opening: true });
  for (const page of ['title', 'stir', 'voice', 'open']) {
    act(g, { type: 'next' });
    assert.equal(g.event.page, page);
  }
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.event.page, 'heavy');
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.event, null);
  assert.equal(g.turn, 0);
  const bed = fxOf(currentRoom(g), 'bed');
  assert.deepEqual([g.x, g.y], [bed.wake.x, bed.wake.y]);
  assert.equal(g.log.at(-1).text, TEXT.waking.stumble);
});

test('the figure reads "so you can’t escape" when you tried to escape or fought back', () => {
  assert.equal(wakingPage('figure', 'escape').passages[0][0].text, TEXT.waking.escaped);
  assert.equal(wakingPage('figure', 'fight').passages[0][0].text, TEXT.waking.escaped);
  assert.equal(wakingPage('figure', 'accept').passages[0][0].text, TEXT.waking.figure[0]);
  assert.equal(TEXT.waking.title[1], 'opus', 'the fork says its name under the title');
});
