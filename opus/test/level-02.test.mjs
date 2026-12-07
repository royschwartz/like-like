// Level 2, the young river, as spec/opus-levels.md section 3 draws it and spec/opus-fill/level-02.md
// calibrates it (the level agents, December 7): every room, its economy, its connections, its ways,
// and a long run of play on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { draughtOf, waterAt } from '../src/sys/environment/api.js';
import { readyMealsOn, mealsIn, stockAt } from '../src/sys/life/api.js';
import { animalsIn, animalsOf, signsIn, pointsOf } from '../src/sys/animals/api.js';
import { idx } from './helpers.mjs';
import { freshOf } from '../src/sys/matter/plants.js';
import { knownOf, byHeart } from '../src/sys/magic/api.js';
import { roomAt, at, thingsOn, countOf, fixturesOf, assertConnected, downHole, longRun, place, booksOn, matterOn, partSevenOn, plantsOn, assertBooksPlaced, assertNoLords } from './level-01.helpers.mjs';

const game = (seed = 1) => newGame({ seed });
const level2 = (g) => g.levels[2];
const keysOf = (list) => (list ?? []).map((it) => it.key);
const looseAt = (room, x, y) => room.loose.filter((it) => it.x === x && it.y === y);

test('level 2: nine rooms of the young river, each its kind and colour; three dark; water in three; the draught through five', () => {
  const g = game();
  const L = level2(g);
  assert.deepEqual(L.places.map((r) => r.kind), ['workshop', 'falls', 'softGrass', 'tower', 'darkMirror', 'houseOfDream', 'hole', 'fertileGround', 'wormGround']);
  assert.deepEqual(L.places.map((r) => KINDS.rooms[r.kind].color), ['flesh', 'light-blue', 'light-green', 'deep-blue', 'light-blue', 'flesh', 'deep-blue', 'deep-green', 'deep-green']);
  // lanterns in the soft grass, the tower, the dark mirror, the fertile ground and the two built
  // rooms; the falls, the hole and the worm ground dark
  assert.deepEqual(L.places.map((r) => r.lanterns.length > 0), [true, false, true, true, true, true, false, true, false]);
  assert.ok(Object.values(roomAt(L, 'ne').grassAt).includes('glowing'), 'glowing grass at the stairs up');
  // water: the falls' deep pool, fed from the crack; the tower's sump; the dark mirror's pool
  assert.deepEqual(L.rooms.filter((r) => r.water).map((r) => r.kind), ['falls', 'tower', 'darkMirror']);
  assert.equal(at(roomAt(L, 'n'), 3, 0), 'spring');
  assert.equal(waterAt(roomAt(L, 'n'), idx(3, 3)), 'deep');
  assert.deepEqual([4, 5].map((x) => waterAt(roomAt(L, 'w'), idx(x, 3))), ['deep', 'deep']);
  assert.equal(waterAt(roomAt(L, 'w'), idx(2, 2)), 'dry', 'the tower\'s high ground');
  // the passages that are not open: the door to the house of dream (shut, plain), the flooded gap
  // between the pool and the tower, the bars raised from the tower's side only, the thorns
  const kinds = Object.fromEntries(L.passages.map((p) => [`${p.a}-${p.b}`, p]));
  assert.deepEqual([kinds['2-5'].kind, kinds['2-5'].shut, !!kinds['2-5'].locked], ['door', true, false]);
  assert.equal(kinds['3-4'].kind, 'flooded');
  assert.deepEqual([kinds['3-6'].kind, kinds['3-6'].raisesFrom], ['barred', place('w')]);
  assert.equal(kinds['7-8'].kind, 'thorns');
  // the draught: in at the soft grass's nostril, out at the hole's
  goToLevel(g, 2, place('ne'), 5, 3);
  act(g, { type: 'wait' });
  assert.deepEqual(draughtOf(g, L).path, [2, 1, 4, 7, 6]);
});

test('level 2, room by room: what lies where, and who lives where', () => {
  const L = level2(game());
  // [0,0] the workshop: the squeezer on its own 3 charges; the hatch, shut; the chest
  const nw = roomAt(L, 'nw');
  assert.deepEqual([nw.fx[idx(2, 1)].kind, nw.fx[idx(2, 1)].battery], ['squeezer', { charges: 3 }]);
  assert.equal(at(nw, 2, 4), 'hatch');
  assert.deepEqual(keysOf(nw.fx[idx(5, 1)].items), ['vial', 'vial', 'jar', 'pot', 'tape', 'handNet', 'box', 'hardHat']);
  // [1,0] the falls: fish and a few leeches in the pool; a crystal on the bank; breath moss on the
  // wet rock of the west bank, moon milk on the wall by the east bank
  const n = roomAt(L, 'n');
  assert.deepEqual([stockAt(n, 'fish').now, stockAt(n, 'leeches').now], [3, 1]);
  assert.equal(at(n, 5, 5), 'crystal');
  assert.deepEqual(n.sys.matter.plants.map((p) => [p.key, p.x, p.y, waterAt(n, idx(p.x, p.y))]), [['breathMoss', 1, 1, 'dry'], ['moonMilk', 5, 1, 'dry']]);
  assert.equal(n.loose.length + animalsIn(n).length, 0);
  // [2,0] the soft grass at the stairs up: the pause, nothing lying, no one
  const ne = roomAt(L, 'ne');
  assert.equal(at(ne, 6, 3), 'upstairs');
  assert.equal(ne.loose.length + animalsIn(ne).length + ne.stocks.length, 0);
  // [0,1] the tower: its stairs down, the sling with its pebbles beside it, a crystal
  const w = roomAt(L, 'w');
  assert.equal(at(w, 0, 3), 'stairs');
  assert.deepEqual(keysOf(looseAt(w, 2, 5)), ['sling']);
  assert.deepEqual([keysOf(looseAt(w, 1, 5)), keysOf(looseAt(w, 2, 4))], [['pebble'], ['pebble']]);
  assert.equal(at(w, 1, 1), 'crystal');
  // [1,1] the dark mirror: the life vest and the line; fish, mosquitoes, ephemeral flies; no leeches
  const c = roomAt(L, 'c');
  assert.deepEqual(keysOf(looseAt(c, 5, 1)), ['lifeVest']);
  assert.deepEqual(keysOf(looseAt(c, 2, 5)), ['fishingLine']);
  assert.deepEqual(c.stocks.map((s) => s.kind).sort(), ['ephemeralFlies', 'fish', 'mosquitoes']);
  // the solar drop in the reeds of the south-east bank
  assert.deepEqual(c.sys.matter.plants.map((p) => [p.key, p.x, p.y, at(c, p.x, p.y)]), [['solarDrop', 5, 4, 'reeds']]);
  // [2,1] the house of dream: the bed, no fleas, waking below it; the closet; the chest
  const e = roomAt(L, 'e');
  const bed = e.fx[idx(1, 2)];
  assert.deepEqual([bed.kind, bed.wake, !!bed.fleas], ['bed', { x: 1, y: 3 }, false]);
  const closet = e.fx[idx(5, 2)];
  assert.deepEqual(keysOf(closet.items), ['pamphletInnerFire', 'rope', 'raincoat', 'coat', 'shirt', 'pants', 'candle', 'jar']);
  assert.equal(closet.items[0].color, 'red', 'the pamphlet in its cover\'s colour, vital magic\'s');
  assert.deepEqual([closet.items[1].ruin, closet.items[1].climbs, closet.items[1].yards], [1, 5, undefined], 'the rope, 6 yards, fair, 5 climbs');
  assert.deepEqual(keysOf(e.fx[idx(4, 4)].items), ['jarOfHoney', 'canOfFish', 'crackers', 'chocolate', 'soda', 'pills', 'alcohol', 'bandage']);
  // [0,2] the hole: the thief at its den, its fleas; the fox's carcass and its flies; one dead
  // traveller's kit by the remains
  const sw = roomAt(L, 'sw');
  const [thief] = animalsIn(sw);
  assert.deepEqual([thief.kind, thief.x, thief.y, thief.asleep], ['thief', 1, 5, true]);
  assert.deepEqual([stockAt(sw, 'fleas').x, stockAt(sw, 'fleas').y], [1, 5]);
  assert.deepEqual(sw.corpses.map((cp) => [cp.kind, cp.x, cp.y, cp.age]), [['fox', 4, 5, 200]]);
  assert.ok(stockAt(sw, 'flies'));
  assert.deepEqual([at(sw, 3, 1), at(sw, 4, 1)], ['bones', 'bones']);
  assert.deepEqual(looseAt(sw, 3, 2).map((it) => [it.key, it.ruin, keysOf(it.inside)]), [['sack', 2, ['torch', 'plasticBag', 'rubberBoots', 'sickle']]]);
  assert.deepEqual(sw.loose.map((it) => it.key).sort(), ['brassKnuckles', 'club', 'crowbar', 'flute', 'hatchet', 'lid', 'sack', 'wineBottle']);
  // [1,2] the fertile ground, full: the warren, the urchin's nest and hoard, the small toads' heap
  const s = roomAt(L, 's');
  const who = animalsIn(s);
  assert.deepEqual(who.map((a) => a.kind), ['rabbit', 'rabbit', 'rabbit', 'urchin', 'smallToad', 'smallToad']);
  assert.equal(who.reduce((n2, a) => n2 + pointsOf(a), 0), 6, 'six points: full');
  assert.deepEqual(signsIn(s).map((sg) => [sg.kind, sg.x, sg.y]), [['warren', 1, 1], ['warren', 5, 1], ['warren', 1, 5], ['hoard', 5, 5]]);
  assert.deepEqual([who[3].x, who[3].y, at(s, 5, 5)], [5, 5, 'thorns']);
  assert.deepEqual([who[4].x, who[4].y], [5, 4]);
  assert.ok(who.filter((a) => a.kind === 'rabbit').every((a) => a.sys.animals.group === who[0].id), 'one warren');
  assert.ok(stockAt(s, 'leafWorms') && stockAt(s, 'cicadas'));
  // fortune herb in the grass, bird flower among the garden plants (no king herb: calibration)
  assert.deepEqual(s.sys.matter.plants.map((p) => [p.key, p.x, p.y, at(s, p.x, p.y)]), [['fortuneHerb', 2, 2, 'grass'], ['birdFlower', 3, 4, 'gardenPlants']]);
  assert.deepEqual(keysOf(looseAt(s, 5, 1)), ['snare']);
  // [2,2] the worm ground: its worms with no toad; a spider in the thorns; the satchel
  const se = roomAt(L, 'se');
  assert.deepEqual([stockAt(se, 'worms').now, stockAt(se, 'worms').every], [4, 60]);
  assert.deepEqual([stockAt(se, 'hangedSpiders').x, stockAt(se, 'hangedSpiders').y], [0, 3]);
  assert.deepEqual(looseAt(se, 1, 1).map((it) => [it.key, keysOf(it.inside)]), [['satchel', ['rag', 'bottle']]]);
  assert.equal(animalsIn(se).length, 0);
});

test('level 2\'s economy, as opus-levels 4.1 and 4.2 deal it', () => {
  const L = level2(game());
  // food: 4 meals that keep, in the house of dream's chest (the jar of honey 2 of them)
  const honey = thingsOn(L).filter((it) => it.key === 'jarOfHoney').reduce((n, it) => n + mealsIn(it), 0);
  assert.equal(honey, 2);
  assert.equal(readyMealsOn(L), 4, 'readyMealsOn counts the jar of honey with them');
  assert.equal(fixturesOf(L, 'refrigerator').length, 0, 'none that spoils');
  // one battery of 3, the squeezer's own
  assert.deepEqual(L.rooms.flatMap((r) => Object.values(r.fx)).filter((fx) => fx.battery).map((fx) => [fx.kind, fx.battery.charges]), [['squeezer', 3]]);
  // the rope, fair; no ladder, hook or dynamite
  assert.deepEqual(['rope', 'woodenLadder', 'hook', 'dynamite', 'battery'].map((k) => countOf(L, k)), [1, 0, 0, 0, 0]);
  // three small crystals
  assert.deepEqual(fixturesOf(L, 'crystal').map(({ room, fx }) => [room.kind, fx.x, fx.y, fx.size]), [['falls', 5, 5, 'small'], ['tower', 1, 1, 'small'], ['wormGround', 5, 5, 'small']]);
  // the squeezer and the bed, the upper band's
  assert.deepEqual(['refrigerator', 'squeezer', 'healingMachine', 'bed'].map((k) => fixturesOf(L, k).length), [0, 1, 0, 1]);
  assert.equal(countOf(L, 'steelKey') + countOf(L, 'key'), 0, 'no key');
  // part 07's things: the design's 43 are its 42 and the pamphlet (magic's)
  assert.equal(partSevenOn(L).length, 42);
  assert.deepEqual(booksOn(L).map((b) => [b.key, b.where.room, b.where.fixture, b.color]), [['pamphletInnerFire', place('e'), 'closet', 'red']]);
  assertBooksPlaced(L);
  // matter's: the sling's two pebbles; six plants (the green wand is every reed, cut)
  assert.deepEqual(matterOn(L).map((it) => [it.key, it.where.room]), [['pebble', place('w')], ['pebble', place('w')]]);
  assert.deepEqual(plantsOn(L), [['n', 'breathMoss', 1, 1], ['n', 'moonMilk', 5, 1], ['c', 'solarDrop', 5, 4], ['s', 'fortuneHerb', 2, 2], ['s', 'birdFlower', 3, 4]]);
  assert.equal(thingsOn(L).length, 42 + 1 + 2);
  // animals: 7 of 4 kinds; whole 7
  assert.equal(animalsOf(L).length, 7);
  assert.deepEqual([...new Set(animalsOf(L).map((a) => a.kind))].sort(), ['rabbit', 'smallToad', 'thief', 'urchin']);
  assert.equal(L.whole, 7);
});

test('level 2: no lord can reach it: none sleeps, stands or comes here, no crossing, no lord\'s things', () => {
  assertNoLords(game(), 2);
});

test('level 2: every plant comes up as it should where it grows: breath moss and moon milk scraped in the dark falls, the solar drop picked in the reeds, the fortune herb dry in the garden\'s light, the bird flower fresh; the green wand cut from any reed', () => {
  const g = game(4);
  const gather = (p, x, y, how, key) => {
    goToLevel(g, 2, place(p), x, y);
    g.event = null;
    g.items = [{ key: 'pants', at: 'worn', inHand: false, pockets: 3 }];
    Object.assign(g.body, { belly: 1, vigour: 0 });
    g.wokeAt = g.turn;
    assert.ok(view(g).abilities.some((a) => a.id === `matter.${how}`), `${key}: ${how} offered`);
    act(g, { type: 'ability', id: `matter.${how}` });
    const it = g.items.find((t) => t.key === key);
    assert.ok(it, `${key} gathered`);
    return it;
  };
  assert.deepEqual([gather('n', 1, 1, 'scrape', 'breathMoss')].map((it) => [it.color, freshOf(it)]), [['light-blue', 'fresh']]);
  assert.equal(gather('n', 5, 1, 'scrape', 'moonMilk').color, 'white');
  assert.deepEqual([gather('c', 5, 4, 'pick', 'solarDrop')].map((it) => [it.color, freshOf(it)]), [['red', 'fresh']]);
  assert.deepEqual([gather('s', 2, 2, 'pick', 'fortuneHerb')].map((it) => [it.color, freshOf(it)]), [['deep-yellow', 'dry']], 'picked in the light');
  assert.deepEqual([gather('s', 3, 4, 'pick', 'birdFlower')].map((it) => [it.color, freshOf(it)]), [['light-yellow', 'fresh']]);
  // the green wand: any reed of the dark mirror, with a blade
  goToLevel(g, 2, place('c'), 1, 1);
  g.event = null;
  g.items = [{ key: 'pants', at: 'worn', inHand: false, pockets: 3 }, { key: 'knife', at: 'hand', inHand: true }];
  act(g, { type: 'ability', id: 'matter.handful' });
  assert.ok(g.items.some((it) => it.key === 'greenWand'), 'a green wand cut');
});

test('level 2: the pamphlet taken from the house of dream\'s closet and read there by its lantern: a night, and the inner fire held by heart', () => {
  const g = game(4);
  goToLevel(g, 2, place('e'), 4, 2);
  g.event = null;
  g.items = [{ key: 'pants', at: 'worn', inHand: false, pockets: 3 }];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.event?.id, 'closet');
  act(g, { type: 'choose', index: 0 });
  assert.deepEqual(g.items.map((it) => it.key), ['pants', 'pamphletInnerFire']);
  while (g.event) act(g, { type: 'back' });
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  const k = view(g).event.options.findIndex((o) => o.label === TEXT.magic.choice.read);
  assert.ok(k >= 0, 'read on its page');
  const t0 = g.turn;
  act(g, { type: 'choose', index: k });
  assert.equal(g.turn - t0, 100, 'a night, with no table');
  assert.equal(knownOf(g, 'innerFire'), 'dim');
  assert.ok(byHeart(g, 'innerFire'));
});

test('level 2: from every passage of every room, every way and every fixture can be reached', () => {
  assertConnected(level2(game()));
});

test('level 2\'s ways: the stairs down and up, the hole into the foul lake, the hatch into the mire', () => {
  const g = game(2);
  g.hp = g.maxHp = 1000;
  // the tower's stairs, down to just inside level 3's stairs up, and back
  goToLevel(g, 2, place('w'), 1, 3);
  act(g, { type: 'move', dir: 'w' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [3, place('w'), 1, 3]);
  act(g, { type: 'move', dir: 'w' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [2, place('w'), 1, 3]);
  // the stairs up to level 1's tower, and back
  goToLevel(g, 2, place('ne'), 5, 3);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, place('ne'), 5, 3]);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [2, place('ne'), 5, 3]);
  // the hole, into level 3's foul lake
  downHole(g, 2, place('sw'), TEXT);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [3, place('sw'), 3, 3]);
  assert.equal(at(g.level.places[g.room], 3, 3), 'foulWater');
  // the workshop's hatch, lifted, into level 3's mire, in the mud
  g.hp = 1000;
  downHole(g, 2, place('nw'), TEXT);
  assert.deepEqual([g.depth, g.room, g.x, g.y], [3, place('nw'), 2, 4]);
  assert.equal(at(g.level.places[g.room], 2, 4), 'mud');
  assert.ok(view(g));
});

test('level 2: 3000 turns of play from the stairs up, nothing breaks', () => {
  const g = game(32);
  longRun(g, 2, { place: place('ne'), x: 5, y: 3 }, 3000);
  assert.ok(g.levels[2].clock >= 3000);
  assertNoLords(g, 2);
});
