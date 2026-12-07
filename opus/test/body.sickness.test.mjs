// Sicknesses and parasites (part 08 H, 3.5; build order step 18): each a course, caught against
// will by its weight, hidden a while, showing with its word, ending by itself or only by its cure;
// none ended by dying.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { catchSickness, cure, sickWith, showing, weaknessOf, apply, hasCondition, soak, eat, isCold } from '../src/sys/body/api.js';
import { putToad } from './helpers.mjs';

const S = CONFIG.body.sickness;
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
const fed = (g, n) => {
  for (let k = 0; k < n && !g.over; k++) (g.body.belly = 1), (g.wokeAt = g.turn), act(g, { type: 'wait' });
};

test('the ague: hidden, then bouts of shaking (cold, weakness by its stage); only its cure ends it, not dying', () => {
  const g = landed(1);
  assert.ok(catchSickness(g, g, 'ague'));
  assert.ok(!showing(g, g, 'ague'));
  fed(g, S.ague.hidden + 2);
  assert.ok(hasCondition(g, g, 'shaking'));
  assert.ok(isCold(g, g));
  assert.ok(weaknessOf(g, g) >= 2 + 1);
  assert.ok(page(g).includes(TEXT.body.condition.shaking));
  fed(g, S.ague.bout);
  assert.ok(!hasCondition(g, g, 'shaking'));
  assert.ok(page(g).includes(TEXT.body.condition.ague), 'between bouts, only its word');
  g.hp = 0;
  putToad(g, g.x + 1, g.y, false);
  act(g, { type: 'wait' });
  assert.ok(sickWith(g, g, 'ague'), 'not by dying');
  assert.ok(apply(g, g, { line: 'ague', does: 'lifts' }).took, 'its cure');
  assert.ok(!sickWith(g, g, 'ague'));
});

test('the flux burns the belly twice as fast; worms hide, then burn it half again, then raise the vapour', () => {
  const g = landed(2);
  catchSickness(g, g, 'flux');
  g.body.belly = 1;
  wait(g, 30);
  assert.ok(Math.abs(g.body.belly - (1 - 60 / CONFIG.body.belly.burns)) < 0.01);
  assert.ok(page(g).includes(TEXT.body.condition.flux));
  cure(g, g, 'flux');
  catchSickness(g, g, 'worms');
  fed(g, S.worms.hidden + 1);
  assert.ok(showing(g, g, 'worms'));
  assert.ok(page(g).includes(TEXT.body.how(TEXT.body.condition.worms, [TEXT.body.inBelly])));
  const vapour = g.body.residue.vapour;
  g.body.sick.worms.rises = g.turn + 1;
  fed(g, 2);
  assert.ok(g.body.residue.vapour > vapour);
});

test('the cough is a noise now and then; fleas make you lousy until water drowns them; the dance never lets you be still', () => {
  const g = landed(3);
  catchSickness(g, g, 'cough');
  wait(g, 120);
  assert.ok(g.log.some((l) => l.text === TEXT.body.log.cough));
  catchSickness(g, g, 'fleas');
  assert.ok(page(g).includes(TEXT.body.condition.lousy));
  for (let k = 0; k < 6; k++) {
    soak(g, g);
    act(g, { type: 'wait' });
  }
  assert.ok(!sickWith(g, g, 'fleas'));
  catchSickness(g, g, 'dance');
  const [x, y] = [g.x, g.y];
  g.energy = 4;
  wait(g, 10);
  assert.ok(g.x !== x || g.y !== y, 'a still turn is a step');
  assert.equal(g.energy, 4 - Math.floor(0), 'no breath comes back');
});

test('the sacred fire after three meals of red grass: bouts that burn an arm or a leg with no fire', () => {
  const g = landed(4);
  for (let k = 0; k < 3; k++) {
    g.body.belly = 0;
    eat(g, { meals: 0.25, color: 'red', weight: 'slight', catches: [{ key: 'sacredFire' }] });
  }
  assert.ok(showing(g, g, 'sacredFire'));
  fed(g, S.sacredFire.every + 2);
  assert.ok(['arm', 'leg'].some((p) => g.body.injuries[p]?.kind === 'burning'));
});

test('caught against will by its weight', () => {
  let n = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const g = landed(seed);
    if (catchSickness(g, g, 'flux', { weight: 10 })) n++;
  }
  assert.ok(Math.abs(n / 200 - 0.45) < 0.1, `${n}`);
});
