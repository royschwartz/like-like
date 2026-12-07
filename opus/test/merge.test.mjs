// The wave A merge's joins between the five systems (ARCHITECTURE.md, "Wave A merge"): the body's
// questions answered by the environment and the items, another system's sickness line given its
// course, the items' blast answered by the environment, the art drawing the environment's walls by
// their make, the food on the ground and in the brackets, and the healing machine's page.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { KINDS, first } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { setTerrain } from '../src/core/world.js';
import { apply, sickWith, injure, injuriesOf, injuryWord } from '../src/sys/body/api.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { lookOf } from '../esoteric/looks.js';

test('the body asks, the environment and the items answer: a hard step, burdened', () => {
  const g = newGame({ seed: 1 });
  goToLevel(g, 1, 4, 3, 3);
  const room = currentRoom(g);
  setTerrain(room, 3 * 7 + 4, 'mud');
  assert.equal(first('body.hardStep', g, room, 4, 3), true, 'mud is a hard step');
  assert.equal(first('body.hardStep', g, room, 2, 3), null, 'grass is not');
  assert.equal(first('burdened', g), null);
  g.items = Array.from({ length: 12 }, () => ({ key: 'sledgehammer', at: 'kept', inHand: false }));
  assert.equal(first('burdened', g), true, 'loaded past the line');
});

test('a sickness applied by another system takes its course; lifted, it is cured', () => {
  const g = newGame({ seed: 2 });
  assert.ok(apply(g, g, { line: 'ague', does: 'adds', long: 'healed', source: 'test' }).took);
  assert.ok(sickWith(g, g, 'ague'));
  assert.ok(apply(g, g, { line: 'ague', does: 'lifts' }).took);
  assert.ok(!sickWith(g, g, 'ague'));
  assert.ok(apply(g, g, { line: 'cough', does: 'adds', long: { dose: 250 } }).took, 'the cough too');
});

test('dynamite is one thing, and its blast the environment\'s', () => {
  assert.equal(KINDS.items.dynamite.fuse, true, 'the items\' row');
  assert.equal(TEXT.items.thing.dynamite, 'dynamite');
  const g = newGame({ seed: 3 });
  const room = currentRoom(g);
  assert.equal(first('blast', g, { room, x: 2, y: 2 }, []), true, 'answered');
});

test('the art draws a wall of a make as its kind; burning water keeps its own flames', () => {
  const g = newGame({ seed: 1 });
  const room = g.levels[2].places[1];
  const i = room.t.findIndex((t, k) => t === 'wall' && room.sys.environment.walls[k] === 'winding');
  assert.ok(i >= 0, 'the falls have a winding wall');
  const cells = room.t.map((t, k) => ({ t, state: 'visible', ...(room.sys.environment.walls[k] && { wall: room.sys.environment.walls[k] }) }));
  const env = { size: 7, key: room.key, style: null, cells, turn: 0 };
  const winding = paintEsoteric(cells[i], i % 7, Math.floor(i / 7), env);
  const plain = paintEsoteric({ ...cells[i], wall: null }, i % 7, Math.floor(i / 7), env);
  assert.ok(winding.mask && winding.mask !== plain.mask, 'drawn as the winding wall, not the cave\'s');
  assert.ok(lookOf('windingWall'));
  // a burning square of burning water: its look's flame, in flame ink, not red on its red
  goToLevel(g, 5, 6, 3, 3);
  const lake = currentRoom(g);
  const j = lake.t.findIndex((t, k) => t === 'burningWater' && lake.fire?.[k] != null);
  assert.ok(j >= 0);
  const cell = view(g).cells[j];
  assert.ok(!(cell.over ?? []).some((o) => o.drawing === 29 && o.color === 'red'));
});

test('the healing machine lists the body\'s injuries, never a grave one', () => {
  const g = newGame({ seed: 14 });
  goToLevel(g, 3, 7, 2, 3);
  injure(g, g, { place: 'leg', kind: 'sharp', grade: 'plain' });
  injure(g, g, { place: 'head', kind: 'blunt', grade: 'grave' });
  g.items = [];
  g.levels[3].places[7].fx[2 * 7 + 2].battery = { charges: 4 };
  act(g, { type: 'move', dir: 'n' });
  const lie = view(g).event.options.findIndex((o) => o.label === TEXT.items.item.lieDown);
  assert.ok(lie >= 0);
  act(g, { type: 'choose', index: lie });
  const labels = view(g).event.options.map((o) => o.label);
  assert.ok(labels.includes(injuryWord('leg', injuriesOf(g, g).leg)));
  assert.ok(!labels.includes(injuryWord('head', injuriesOf(g, g).head)));
});

test('soaked in the environment\'s water, what you carry is wet to the items too: a match will not strike', async () => {
  const { soak } = await import('../src/sys/environment/api.js');
  const g = newGame({ seed: 4 });
  g.items = [{ key: 'pants', at: 'worn', inHand: false }, { key: 'matches', at: 'pocket', inHand: false }, { key: 'candle', at: 'hand', inHand: true }];
  soak(g, []);
  assert.ok(g.items.find((it) => it.key === 'matches').wet > g.turn, 'the matches are wet');
  const offered = view(g).abilities.map((a) => a.id);
  assert.ok(!offered.includes('light'), 'nothing to light the candle with');
});

test('the cough mends only out of bad air: the environment says when the room is smoky', () => {
  const g = newGame({ seed: 5 });
  const room = currentRoom(g);
  assert.equal(first('body.badAir', g, g), null);
  room.gas = { smoke: 3 };
  assert.equal(first('body.badAir', g, g), true);
});

test('the flute\'s music ends the dance', async () => {
  const { catchSickness } = await import('../src/sys/body/api.js');
  const g = newGame({ seed: 6 });
  catchSickness(g, g, 'dance', {}, []);
  assert.ok(sickWith(g, g, 'dance'));
  g.items = [{ key: 'flute', at: 'hand', inHand: true }];
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 0 });
  const play = view(g).event.options.findIndex((o) => o.label === TEXT.items.item.play);
  assert.ok(play >= 0);
  act(g, { type: 'choose', index: play });
  assert.ok(!sickWith(g, g, 'dance'));
});
