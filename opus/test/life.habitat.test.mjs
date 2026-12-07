// Spoiled homes (part 05 rules 26 to 29, 23, 88) and tracks (rules 33 to 35).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS, defineKinds, on } from '../src/core/hooks.js';
import { makeAnimal, moveAnimal } from '../src/sys/animals/api.js';
import { habitatOf, spoiledFor, tracksAt, freshestTrack, addHelpings } from '../src/sys/life/api.js';
import { bareLevelOne } from './helpers.mjs';

const fedWait = (g, n = 1) => {
  for (let k = 0; k < n; k++) {
    Object.assign(g.body, { belly: 1, vigour: 0 });
    act(g, { type: 'wait' });
  }
};
const said = (g, x, y) => {
  act(g, { type: 'observe', x, y });
  return g.log.at(-1).text;
};
const disrupted = [];
on('life.disrupted', (g, room, cause) => disrupted.push([room.id, cause]));
const taken = new Set();
on('life.spoiled', (g, a) => taken.has(a.kind));

// A kind that walks and lives on fish no room keeps, for a home with nowhere else to go.
if (!KINDS.creatures['life.testWalker']) {
  const toad = KINDS.creatures.goldenToad;
  defineKinds('creatures', [{ ...toad, key: 'life.testWalker', page: null, day: { ...toad.day, homeStock: 'fish' } }]);
}

// Since the review fixes a room is gassed by a gas not its own that is thick or harmful: thin smoke
// no longer drives anything out.
const THICK = 8; // the most a room holds: still thick when the beat judges it (dust: thick smoke would
// smother a sleeping toad before the beat)

test('a room\'s state: gas in it is gassed, and disrupts it once; a den come under it spoils the home', () => {
  const g = newGame({ seed: 1 });
  const room = g.level.places[5];
  const toad = room.animals[0];
  assert.deepEqual(Object.entries(habitatOf(g, room)).filter(([, v]) => v), []);
  room.gas = { dust: THICK };
  disrupted.length = 0;
  for (let k = 0; k < CONFIG.life.beat * 2; k++) act(g, { type: 'wait' });
  assert.deepEqual(disrupted, [[5, 'gassed']], 'said once, as it comes');
  // the environment's air moves the smoke on as you wait (its draught); while it is there, the
  // home is spoiled
  room.gas = { dust: THICK };
  assert.equal(spoiledFor(g, room, toad), 'gassed');
  // the toad, the only one of its kind, with no other home fit for it, stays on its level, a stray
  assert.equal(toad.sys.life.stray, true);
  assert.equal(g.level.places[5].animals.includes(toad), true);
});

test('a spoiled home: the animal goes to the nearest fit room, which is its home from then; the creatures may take it over', () => {
  const g = newGame({ seed: 2 });
  const home = g.level.places[5];
  const toad = home.animals[0];
  // a second worm ground, south of its own, through the thorn-choked passage
  addHelpings(g.level.places[8], 'worms', 4, { on: ['grass'] });
  home.gas = { dust: THICK };
  fedWait(g, CONFIG.life.beat);
  assert.equal(toad.home.room, 8, 'a new home');
  assert.ok(!toad.asleep && toad.calm, 'woken by the alarm, calm, and going');
  for (let k = 0; k < 80 && toad.room !== 8; k++) fedWait(g);
  assert.equal(toad.room, 8, 'there');
  // a kind the creatures take over is theirs to move
  const h = newGame({ seed: 2 });
  const t2 = h.level.places[5].animals[0];
  addHelpings(h.level.places[8], 'worms', 4, { on: ['grass'] });
  taken.add('goldenToad');
  h.level.places[5].gas = { dust: THICK };
  fedWait(h, CONFIG.life.beat);
  taken.delete('goldenToad');
  assert.equal(t2.home.room, 5, 'left where it was');
});

test('with no fit room on its level an animal takes the stairs, and waits at their foot, a stray; never a way you just took', () => {
  const g = newGame({ seed: 3 });
  const tower = g.level.places[2];
  const walker = makeAnimal('life.testWalker', tower, 3, 3, { id: 'a99' });
  tower.animals.push(walker);
  // you took those stairs a moment ago: it waits
  g.sys.life.tookWay = { depth: 1, place: 2, turn: g.turn };
  tower.gas = { dust: THICK };
  fedWait(g, CONFIG.life.beat);
  assert.ok(tower.animals.includes(walker), 'not on your heels');
  g.sys.life.tookWay = null;
  fedWait(g, CONFIG.life.beat);
  assert.ok(!tower.animals.includes(walker), 'gone from the level');
  const below = g.levels[2].places[2];
  assert.ok(below.animals.includes(walker), 'at the foot of the stairs below');
  assert.equal(walker.depth, 2);
  assert.equal(walker.sys.life.stray, true);
});

test('tracks: yours at the passage you came through, then the toad\'s; they age, and a dull eye makes out less', () => {
  const g = bareLevelOne(newGame({ seed: 4 })); // the toad alone on level 1, as written on
  const first = g.level.places[4];
  const worm = g.level.places[5];
  worm.animals[0].hungryAt = Infinity; // the toad asleep the while
  [g.x, g.y] = [5, 3];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.room, 5, 'through the gap');
  assert.equal(tracksAt(worm.pass.w)[0].who, 'you');
  const ground = TEXT.readout.ground.purple;
  [g.x, g.y] = [2, 2];
  assert.equal(said(g, 0, 3), `${TEXT.life.tracks.yours}, ${TEXT.life.tracks.age.fresh}, ${ground}`);
  fedWait(g, CONFIG.life.tracks.fresh);
  assert.equal(said(g, 0, 3), `${TEXT.life.tracks.yours}, ${TEXT.life.tracks.age.recent}, ${ground}`);
  fedWait(g, CONFIG.life.tracks.recent);
  assert.equal(said(g, 0, 3), `${TEXT.life.tracks.word}, ${TEXT.life.tracks.age.old}, ${ground}`, 'old: only tracks');
  // the toad goes through into the first room: its tracks, the freshest
  const toad = worm.animals[0];
  moveAnimal(toad, worm, first);
  [toad.x, toad.y] = [5, 2];
  fedWait(g);
  const best = freshestTrack(g, g.level, worm, 'goldenToad');
  assert.equal(best?.dir, 'w');
  assert.equal(said(g, 0, 3), `${TEXT.life.tracks.of(TEXT.animals.name.goldenToad)}, ${TEXT.life.tracks.age.fresh}, ${ground}`);
  g.body.stats.perception = 5;
  assert.equal(said(g, 0, 3), `${TEXT.life.tracks.word}, ${TEXT.life.tracks.age.fresh}, ${ground}`, 'too dull to tell whose');
  assert.equal(tracksAt(worm.pass.w).length, 2);
});
