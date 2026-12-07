// Doses on bodies (part 04 rules 1 to 5, 40, 42, 43; build order 1, 6, 7): in measure or in excess
// by the body's sheet, a creature's own colour and its bane, banes quench, white seals, a lord is
// never harmed or bound.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { currentRoom } from '../src/core/world.js';
import { hasCondition, statOf } from '../src/sys/body/api.js';
import { makeAnimal } from '../src/sys/animals/api.js';
import { dose, facesNow } from '../src/sys/matter/api.js';
import { start, choose, page, fedWait } from './matter.helpers.mjs';

test('chewing glowing grass gives a slight dose of light green: energy at once, the record its first line (build order 1)', () => {
  const g = start();
  g.energy = 2;
  g.items.push({ key: 'glowingGrass', at: 'hand', inHand: true, age: 0, color: 'light-green' });
  assert.ok(page(g, g.items.at(-1)).includes(TEXT.matter.choice.chew));
  choose(g, TEXT.matter.choice.chew);
  assert.ok(g.energy >= 3, `energy ${g.energy}`);
  assert.ok(!g.items.some((it) => it.key === 'glowingGrass'), 'chewed, it is gone');
  assert.ok(g.body.residue.gall > 0, 'its weight on the heart (green)');
  assert.ok(g.sys.matter.known.colours['light-green'].measure, 'the record has its first line');
  assert.ok(g.log.some((l) => l.text === TEXT.matter.log.measure('light green')));
});

test('a dose shows its good face in measure and its bad face in excess: three heavy reds tip you', () => {
  const g = start();
  const before = statOf(g, g, 'strength');
  assert.equal(dose(g, g, { color: 'red', strength: 'heavy' }).face, 'good');
  assert.equal(statOf(g, g, 'strength'), before + 5);
  assert.equal(dose(g, g, { color: 'red', strength: 'heavy' }).face, 'bad', 'the seat is past its threshold of 8');
  assert.ok(hasCondition(g, g, 'enraged'));
});

test('a heavy dose stills a small animal and only quickens a large one; its own colour always feeds it', () => {
  const g = start();
  const room = currentRoom(g);
  const hare = makeAnimal('hare', room, 2, 2, { asleep: false });
  const horse = makeAnimal('horse', room, 4, 4, { asleep: false });
  assert.equal(dose(g, hare, { color: 'light-blue', strength: 'heavy' }).face, 'bad');
  assert.ok(hasCondition(g, hare, 'still'));
  assert.ok(hare.asleep, 'held still, it lies helpless');
  assert.equal(dose(g, horse, { color: 'light-blue', strength: 'heavy' }).face, 'good');
  const own = KINDS.creatures.hare.color;
  assert.equal(dose(g, hare, { color: own, strength: 'heavy' }).face, 'good', `the hare's own ${own}`);
});

test('the toad put to sleep with deep green: swallowed, helpless, and up again when it ends (build order 6)', () => {
  const g = start();
  const toad = g.level.places[5].animals.find((a) => a.kind === 'goldenToad');
  toad.asleep = false;
  // the toad is medium: two heavy doses at once tip it
  dose(g, toad, { color: 'deep-green', strength: 'heavy' });
  const r = dose(g, toad, { color: 'deep-green', strength: 'heavy' });
  assert.equal(r.face, 'bad');
  assert.ok(hasCondition(g, toad, 'swallowed'));
  assert.ok(toad.asleep);
  const f = facesNow(g, toad).find((x) => x.key === 'swallowed');
  g.turn = f.until + 1;
  act(g, { type: 'wait' });
  assert.ok(!facesNow(g, toad).some((x) => x.key === 'swallowed'));
});

test('a dose meets its bane at work: both are gone, and each takes its weight off (rule 5)', () => {
  const g = start();
  dose(g, g, { color: 'red', strength: 'heavy' });
  dose(g, g, { color: 'red', strength: 'heavy' });
  assert.ok(hasCondition(g, g, 'enraged'));
  const tartar = g.body.residue.tartar;
  assert.equal(dose(g, g, { color: 'light-blue', strength: 'slight' }).face, 'quenched');
  assert.ok(!hasCondition(g, g, 'enraged'), 'the rage ends');
  assert.ok(g.body.residue.tartar < tartar, 'the weight comes off');
  assert.equal(g.sys.matter.known.colours.red.bane, 'light-blue');
});

test('white in measure seals you: every dose but black is refused until black breaks it', () => {
  const g = start();
  assert.equal(dose(g, g, { color: 'white', strength: 'slight' }).face, 'good');
  assert.ok(hasCondition(g, g, 'pure'));
  assert.equal(dose(g, g, { color: 'red', strength: 'plain' }).face, 'refused');
  assert.equal(dose(g, g, { color: 'black', strength: 'slight' }).face, 'quenched');
  assert.ok(!hasCondition(g, g, 'pure'));
});

test('healing doubles rest; light green\'s want comes when dependence ends', () => {
  const g = start();
  g.hp = 4;
  dose(g, g, { color: 'flesh', strength: 'plain' });
  assert.ok(hasCondition(g, g, 'healing'));
  fedWait(g, 40);
  assert.ok(g.hp >= 10, `rest twice as fast: hp ${g.hp}`);
  const h = start();
  h.body.residue.gall = 9;
  dose(h, h, { color: 'light-green', strength: 'slight' });
  assert.ok(hasCondition(h, h, 'dependent'));
  const will = statOf(h, h, 'will');
  fedWait(h, 30);
  assert.ok(statOf(h, h, 'will') < will, 'the want: will 2 lower');
});

test('no dose harms or binds a lord; its bad faces last a fifth as long (rule 42)', () => {
  const g = start();
  const lord = { lord: true, kind: 'test', color: 'red', hp: 12, body: {}, sys: {} };
  g.lords = [lord];
  assert.equal(dose(g, lord, { color: 'violet', strength: 'grave' }).face, 'good', 'under its threshold of 16');
  // its bane, light blue, counts double: two grave doses tip it, and it is held still a fifth as long
  dose(g, lord, { color: 'light-blue', strength: 'grave' });
  assert.equal(dose(g, lord, { color: 'light-blue', strength: 'grave' }).key, 'still');
  const still = facesNow(g, lord).find((f) => f.key === 'still');
  assert.ok(still.until - g.turn <= 30, 'still, a fifth as long');
  // and no dose binds it: deep blue in excess rules nothing
  const blue = { lord: true, kind: 'test', color: 'deep-yellow', hp: 12, body: {}, sys: {} };
  g.lords.push(blue);
  dose(g, blue, { color: 'deep-blue', strength: 'grave' });
  assert.equal(dose(g, blue, { color: 'deep-blue', strength: 'grave' }).key, null, 'not ruled');
  const fresh = { lord: true, kind: 'test', color: 'red', hp: 12, body: {}, sys: {} };
  g.lords.push(fresh);
  assert.equal(dose(g, fresh, { color: 'red', strength: 'slight' }).face, 'good');
  assert.equal(fresh.hp, 13, 'its own colour mends it 1');
});

test('unnoticed: an animal in your room is unwary of you while it lasts', () => {
  const g = start();
  dose(g, g, { color: 'violet', strength: 'slight' });
  assert.ok(hasCondition(g, g, 'unnoticed'));
  const hare = makeAnimal('hare', currentRoom(g), 1, 1, { asleep: false });
  currentRoom(g).animals.push(hare);
  act(g, { type: 'wait' });
  assert.ok((hare.sys.animals?.unwaryUntil ?? 0) >= g.turn);
  assert.ok(view(g));
});
