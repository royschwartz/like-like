// Plants where they grow and gathered, the catalogue, the squeezer, potions, gas, water and the record
// kept across games (part 04 build order 2 to 14).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS, PLACERS } from '../src/core/hooks.js';
import { currentRoom, setTerrain } from '../src/core/world.js';
import { observe } from '../src/core/observe.js';
import { hasCondition } from '../src/sys/body/api.js';
import { makeAnimal } from '../src/sys/animals/api.js';
import { fillVessel } from '../src/sys/items/api.js';
import { material, essenceLiquid, partsOf, mix, pour, plantAt, freshOf, letOut, gasKey, learn } from '../src/sys/matter/api.js';
import { start, choose, page, fixture, fedWait } from './matter.helpers.mjs';

const T = TEXT.matter;

test('the catalogue: every plant, fungus, stone and special thing is a thing you can carry, named, with its slot', () => {
  const sorts = {};
  for (const [key, row] of Object.entries(KINDS.materials)) {
    sorts[row.sort] = (sorts[row.sort] ?? 0) + 1;
    if (row.sort === 'creature') continue;
    assert.ok(KINDS.items[key], `${key}: a thing`);
    assert.ok(TEXT.items.thing[key] && TEXT.items.slot[key], `${key}: named`);
  }
  assert.ok(sorts.plant + sorts.fungus >= 33, 'thirty-three plants and fungi');
  assert.ok(sorts.stone >= 14 && sorts.special >= 6);
  assert.ok(sorts.creature >= 29, 'twenty-nine small creatures');
  for (const key of ['livingSparks', 'amorousBeetles', 'leafWorms', 'ephemeralFlies', 'treeWorms', 'smallLions']) assert.ok(KINDS.items[key]?.alive, key);
  assert.equal(KINDS.items.worms.crawl, CONFIG.matter.pace.slow, 'worms leave a pocket slowly');
  assert.ok(KINDS.items.fireStone.stone, 'a stone flies from a sling');
});

test('a plant grows on its square: drawn in its colour, read on the observe line, picked, fresh then wilted then dry, and back on a healthy level', () => {
  const g = start();
  const room = currentRoom(g);
  PLACERS.plant(g.level, room, { plant: 'kingHerb', at: [2, 2] });
  [g.x, g.y] = [2, 3];
  act(g, { type: 'wait' });
  const cell = view(g).cells[2 * 7 + 2];
  assert.ok(cell.over?.some((o) => o.drawing === 40 && o.color === 'deep-yellow'), 'the cluster in deep yellow');
  const ev = [];
  observe(g, 2, 2, ev);
  assert.ok(g.log.some((l) => l.text.startsWith(`${T.name.kingHerb}, ${T.doing.flowering}`)), g.log.map((l) => l.text).join(' | '));
  [g.x, g.y] = [2, 2];
  assert.ok(view(g).abilities.some((a) => a.id === 'matter.pick'));
  act(g, { type: 'ability', id: 'matter.pick' });
  const herb = g.items.find((it) => it.key === 'kingHerb');
  assert.ok(herb, 'picked');
  assert.equal(herb.color, 'deep-yellow');
  assert.ok(plantAt(room, 2, 2).pickedAt != null);
  assert.ok(!view(g).abilities.some((a) => a.id === 'matter.pick'), 'picked bare until it bears again');
  assert.equal(freshOf(herb), 'fresh');
  herb.age = 350;
  assert.equal(freshOf(herb), 'wilted');
  herb.age = 700;
  // gathered in the light, a plant gathered in the dark comes up dry (rule 32)
  PLACERS.plant(g.level, room, { plant: 'fortuneHerb', at: [3, 3] });
  [g.x, g.y] = [3, 3];
  act(g, { type: 'ability', id: 'matter.pick' });
  assert.equal(freshOf(g.items.find((it) => it.key === 'fortuneHerb')), 'dry');
  assert.equal(freshOf(herb), 'dry');
  g.level.clock += CONFIG.matter.bears + 10;
  fedWait(g, 10);
  assert.equal(plantAt(room, 2, 2).pickedAt, undefined, 'it bears again');
});

test('the hanged root shrieks as it is dug: sleepers wake, everyone is frightened, the digger is struck', () => {
  const g = start();
  const room = currentRoom(g);
  PLACERS.plant(g.level, room, { plant: 'hangedRoot', at: [2, 2] });
  const hare = makeAnimal('hare', room, 4, 4, { asleep: true });
  room.animals.push(hare);
  [g.x, g.y] = [2, 2];
  act(g, { type: 'ability', id: 'matter.dig' });
  assert.ok(g.items.some((it) => it.key === 'hangedRoot'));
  assert.ok(!hare.asleep, 'the hare wakes');
  assert.ok(g.log.some((l) => l.text === T.log.shriek));
  assert.ok(g.hp < 10, 'struck on the head');
});

test('the squeezer: a helping in, a charge spent, a dose into a vial; pulp left; anything else wastes the charge', () => {
  const g = start();
  const fx = fixture(g, 'squeezer', 3, 2, { battery: { charges: 4 }, items: [{ key: 'worms' }] });
  [g.x, g.y] = [3, 3];
  g.items.push({ key: 'vial', at: 'hand', inHand: true });
  act(g, { type: 'move', dir: 'n' });
  assert.equal(view(g).event.id, 'squeezer');
  choose(g, T.choice.squeezeLiquid);
  const vial = g.items.find((it) => it.key === 'vial');
  assert.deepEqual(partsOf(vial.liquid), [{ color: 'deep-green', strength: 'slight', lun: null, n: 1 }]);
  assert.equal(fx.battery.charges, 3);
  assert.equal(fx.items[0]?.key, 'pulp', 'pulp is left');
  assert.equal(g.sys.matter.known.things.worms.liquid, 'deep-green');
  // a stone in the hopper: the squeezer runs, nothing comes out, the charge is spent
  fx.items = [{ key: 'pebble' }];
  g.event = null;
  act(g, { type: 'move', dir: 'n' });
  choose(g, T.choice.squeezeLiquid);
  assert.equal(fx.battery.charges, 2);
  assert.equal(fx.items[0].key, 'pebble');
  assert.ok(g.log.some((l) => l.text === T.log.nothing));
});

test('to gas: 3 charges into a canister; let out, it fills the room and every breath doses (rules 8, 21)', () => {
  const g = start();
  const fx = fixture(g, 'squeezer', 3, 2, { battery: { charges: 3 }, items: [{ key: 'hangedRoot', age: 0, color: 'violet' }] });
  [g.x, g.y] = [3, 3];
  g.items.push({ key: 'canister', at: 'hand', inHand: true });
  act(g, { type: 'move', dir: 'n' });
  choose(g, T.choice.squeezeGas);
  const can = g.items.find((it) => it.key === 'canister');
  assert.equal(partsOf(can.liquid)[0].color, 'deep-green', "the hanged root's vapour is deep green");
  assert.ok(can.liquid.gas);
  assert.equal(fx.battery.charges, 0);
  g.event = null;
  const room = currentRoom(g);
  letOut(g, room, 'deep-green', 'heavy', 1);
  assert.ok(room.gas[gasKey('deep-green')] > 0);
  fedWait(g, 1);
  assert.ok(g.sys.matter.faces?.length, 'a breath, a dose');
});

test('potions mix: both act, banes destroy each other, lunaria turns a sibling, water thins', () => {
  const g = start();
  const red = essenceLiquid('red', 'plain', 1);
  const flesh = essenceLiquid('flesh', 'plain', 1);
  const both = mix(g, red, flesh);
  assert.equal(both.doses, 2);
  assert.deepEqual(partsOf(both).map((p) => p.color).sort(), ['flesh', 'red']);
  const quenched = mix(g, both, essenceLiquid('light-blue', 'slight', 1));
  assert.deepEqual(partsOf(quenched).map((p) => p.color), ['flesh'], 'light blue destroys the red');
  const raised = mix(g, essenceLiquid('deep-green', 'slight', 1), essenceLiquid('white', 'plain', 1, false, 'full'));
  assert.deepEqual(partsOf(raised).map((p) => p.color), ['light-green'], 'lunaria at its full raises deep green to light');
  const thin = mix(g, { what: 'shallowWater', color: 'light-blue', doses: 1 }, essenceLiquid('violet', 'heavy', 1));
  assert.equal(partsOf(thin)[0].strength, 'plain');
  assert.equal(thin.doses, 2);
  // poured together through the items' vessels
  const flask = { key: 'flask', liquid: essenceLiquid('red', 'plain', 1) };
  fillVessel(g, flask, essenceLiquid('flesh', 'plain', 1), 1);
  assert.deepEqual(partsOf(flask.liquid).map((p) => p.color).sort(), ['flesh', 'red']);
});

test('drunk: a dose, one turn; a stone steeped works in its manner; a splash on an animal shows its face', () => {
  const g = start();
  const vial = { key: 'vial', at: 'hand', inHand: true, liquid: essenceLiquid('flesh', 'plain', 1) };
  g.items.push(vial);
  page(g, vial);
  choose(g, TEXT.items.item.drink);
  assert.ok(hasCondition(g, g, 'healing'));
  // the nightmare stone turns the face at once
  const jar = { key: 'jar', liquid: essenceLiquid('deep-blue', 'slight', 2) };
  g.items.push(jar, { key: 'nightmareStone' });
  page(g, g.items.find((it) => it.key === 'nightmareStone'));
  choose(g, T.choice.steep);
  if (view(g).event?.id === 'matter.which') choose(g, TEXT.items.thing.jar);
  assert.equal(jar.stone, 'nightmareStone');
  page(g, jar);
  choose(g, TEXT.items.item.drink);
  assert.ok(hasCondition(g, g, 'ruled'), 'its bad face at once');
});

test('poured on the ground, a puddle the first to step in takes; into water, the pool is tainted', () => {
  const g = start();
  const room = currentRoom(g);
  pour(g, room, 2, 2, essenceLiquid('violet', 'slight', 1));
  assert.equal(room.sys.matter.puddles.length, 1);
  [g.x, g.y] = [2, 3];
  act(g, { type: 'move', dir: 'n' });
  assert.ok(hasCondition(g, g, 'unnoticed'), 'you stepped in it');
  assert.equal(room.sys.matter.puddles.length, 0);
  setTerrain(room, 4 * 7 + 4, 'shallowWater');
  pour(g, room, 4, 4, essenceLiquid('white', 'slight', 1));
  assert.equal(room.sys.matter.water.color, 'white');
});

test('what is learned is kept: a keep event, and the next game knows it', () => {
  const g = start();
  const ev = [];
  learn(g, 'thing', 'ditimo', 'liquid', 'flesh', ev);
  const k = ev.find((e) => e.type === 'keep' && e.key === 'matter');
  assert.ok(k);
  const next = newGame({ seed: 2, kept: { matter: k.value } });
  assert.equal(next.sys.matter.known.things.ditimo.liquid, 'flesh');
  // the attributes page shows it, and the record behind `> known`
  act(next, { type: 'menu', id: 'psy' });
  const labels = view(next).event.options.map((o) => o.label.replace(/^> /, ''));
  assert.ok(labels.includes(T.choice.known), labels.join(','));
});

test('placing: a plant, a stone, a special thing and the small creatures part 04 adds, by the level placers', () => {
  const g = newGame({ seed: 3 });
  const room = g.level.places[4];
  PLACERS.plant(g.level, room, { plant: 'lunaria', at: [1, 1], moon: 'full' });
  PLACERS.thing(g.level, room, { thing: 'fireStone', at: [5, 5] });
  PLACERS.small(g.level, room, { small: 'treeWorms', n: 2 });
  assert.equal(material('lunaria').moons, true);
  assert.ok(plantAt(room, 1, 1));
  assert.ok(room.loose.some((it) => it.key === 'fireStone'));
  assert.ok(room.stocks.some((s) => s.kind === 'treeWorms'));
  assert.throws(() => PLACERS.plant(g.level, room, { plant: 'nope', at: [1, 1] }));
});

test('a splash of deep green on the toad: it sleeps, swallowed (build order 6); missed, a puddle', async () => {
  const { emit } = await import('../src/core/hooks.js');
  const g = start();
  const room = g.level.places[5];
  const toad = room.animals.find((a) => a.kind === 'goldenToad');
  toad.asleep = false;
  emit('items.splash', g, { room, x: toad.x, y: toad.y, animal: toad, liquid: essenceLiquid('deep-green', 'heavy', 2) }, []);
  assert.ok(hasCondition(g, toad, 'swallowed'));
  assert.equal(g.sys.matter.known.colours['deep-green'].excess, 'swallowed', 'its face is learned');
  emit('items.splash', g, { room, x: 2, y: 2, animal: null, liquid: { ...essenceLiquid('red', 'slight', 1), stone: 'fireStone' } }, []);
  assert.ok(room.sys.matter.puddles.some((p) => p.x === 2 && p.y === 2));
  assert.ok(room.loose.some((it) => it.key === 'fireStone' && it.x === 2), 'the stone lies where the vessel broke');
});
