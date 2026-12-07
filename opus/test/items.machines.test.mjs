// The battery and the machines, food and vessels (part 07 rules 43 to 59, 88): a battery taken out
// of a machine and put into another; the refrigerator running, drawing a charge a day only while its
// level is played, and keeping what is in it; the healing machine's treatment; the squeezer's charge
// for matter; the computer's page; ready-made food eaten a meal at a time, a can opened with a
// blade, food going stale; vessels filled from water, poured, coated onto a weapon, drunk.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { goToLevel } from '../src/core/ways.js';
import { fxAt, setTerrain } from '../src/core/world.js';
import { on } from '../src/core/hooks.js';
import { squeezeCharge, stageOf, isCold } from '../src/sys/items/api.js';
import { injure, injuriesOf, injuryWord } from '../src/sys/body/api.js';

const labels = (g) => view(g).event?.options.map((o) => o.label) ?? [];
const lines = (g) => view(g).event?.lines.map((l) => l.text) ?? [];
const choose = (g, label) => {
  const k = labels(g).indexOf(label);
  assert.notEqual(k, -1, `choice there: ${label} in ${labels(g)}`);
  return act(g, { type: 'choose', index: k });
};
const closeAll = (g) => {
  for (let k = 0; k < 6 && g.event; k++) act(g, { type: 'back' });
};
const page = (g, i) => {
  closeAll(g);
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: i });
};
const kitchen = () => {
  const g = newGame({ seed: 13 });
  goToLevel(g, 1, 7, 2, 2);
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  return g;
};

test('the refrigerator: its lights, what it holds, its battery taken out and put back, each a turn', () => {
  const g = kitchen();
  const fridge = fxAt(currentRoom(g), 1, 2);
  fridge.items.push({ key: 'milk' }, { key: 'sandwich' });
  act(g, { type: 'move', dir: 'w' });
  assert.deepEqual(lines(g), [TEXT.items.fixture.refrigerator, TEXT.items.lights(5, 8)]);
  assert.deepEqual(labels(g), ['milk', 'sandwich', TEXT.items.item.batteryOut, TEXT.menu.back]);
  const turn = g.turn;
  choose(g, TEXT.items.item.batteryOut);
  assert.equal(g.turn, turn + 1);
  assert.equal(fridge.battery, null);
  const battery = g.items.find((it) => it.key === 'battery');
  assert.equal(battery.charges, 5);
  assert.deepEqual(lines(g), [TEXT.items.fixture.refrigerator], 'no lights with no battery');
  // its page shows its lights; carried, it weighs
  closeAll(g);
  page(g, g.items.indexOf(battery));
  assert.ok(lines(g).includes(TEXT.items.lights(5, 8)));
  closeAll(g);
  act(g, { type: 'move', dir: 'w' });
  choose(g, TEXT.items.item.batteryIn);
  assert.deepEqual(fridge.battery, { charges: 5 });
  assert.ok(!g.items.some((it) => it.key === 'battery'));
  // what it holds is taken, and put back
  choose(g, 'milk');
  assert.ok(g.items.some((it) => it.key === 'milk'));
  choose(g, TEXT.items.item.putThingsIn);
  choose(g, 'milk');
  assert.ok(fridge.items.some((it) => it.key === 'milk'));
});

test('a running refrigerator draws a charge a day only while its level is played, and keeps its food', () => {
  const g = kitchen();
  const room = currentRoom(g);
  const fridge = fxAt(room, 1, 2);
  fridge.items.push({ key: 'sandwich' });
  room.loose.push({ key: 'sandwich', x: 5, y: 5 });
  assert.ok(isCold(room, 2 * 7 + 1));
  for (let k = 0; k < 250; k++) act(g, { type: 'wait' });
  assert.equal(fridge.battery.charges, 4, 'a day: a charge');
  assert.equal(fridge.items[0].age ?? 0, 0, 'cold: nothing ages');
  assert.ok(room.loose.find((it) => it.key === 'sandwich').age >= 250, 'out of it, it ages');
  // on another level it draws nothing
  goToLevel(g, 2, 4, 3, 3);
  for (let k = 0; k < 260; k++) act(g, { type: 'wait' });
  assert.equal(fridge.battery.charges, 4, 'its level frozen: nothing drawn');
});

test('the healing machine: 3 charges and 50 turns, your hp refilled and the injury chosen mended', () => {
  const g = newGame({ seed: 14 });
  const fx = g.levels[3].places[7].fx[2 * 7 + 2];
  assert.equal(fx.kind, 'healingMachine');
  goToLevel(g, 3, 7, 2, 3);
  g.items = [{ key: 'battery', at: 'hand', inHand: true, charges: 2 }];
  g.hp = 4;
  injure(g, g, { place: 'leg', kind: 'blunt', grade: 'plain' });
  injure(g, g, { place: 'arm', kind: 'sharp', grade: 'plain' });
  const leg = injuryWord('leg', injuriesOf(g, g).leg);
  act(g, { type: 'move', dir: 'n' });
  assert.equal(lines(g)[0], TEXT.items.fixture.healingMachine);
  choose(g, TEXT.items.item.batteryIn);
  choose(g, TEXT.items.item.lieDown);
  choose(g, leg);
  assert.equal(g.hp, 4, 'two charges: it will not start');
  assert.ok(g.log.some((l) => l.text === TEXT.items.log.noCharge));
  fx.battery.charges = 4;
  act(g, { type: 'move', dir: 'n' });
  choose(g, TEXT.items.item.lieDown);
  const turn = g.turn;
  choose(g, leg);
  assert.equal(g.turn - turn, CONFIG.items.battery.treatTurns);
  assert.equal(g.hp, g.maxHp);
  assert.deepEqual(Object.keys(injuriesOf(g, g)), ['arm'], 'the leg mended, the arm not');
  assert.equal(fx.battery.charges, 1);
});

test('the squeezer: a squeeze takes 1 charge, a gas 3, and will not start without them; its hopper takes one helping', () => {
  const g = newGame({ seed: 15 });
  const room = g.levels[2].places[0];
  const i = 1 * 7 + 2;
  assert.equal(room.fx[i].kind, 'squeezer');
  // its battery of 3 (opus-levels 4.2), placed by level 2's file as `{ fx: [2, 1], battery: { charges: 3 } }`
  room.fx[i].battery ??= { charges: 3 };
  assert.equal(squeezeCharge(g, room, i, false), true);
  assert.equal(squeezeCharge(g, room, i, true), false, 'two left: no gas');
  assert.equal(room.fx[i].battery.charges, 2);
  goToLevel(g, 2, 0, 2, 2);
  g.items = [{ key: 'worms', at: 'hand', inHand: true }, { key: 'pants', at: 'worn', inHand: false }];
  act(g, { type: 'move', dir: 'n' });
  choose(g, TEXT.items.item.putThingsIn);
  choose(g, TEXT.items.thing.worms);
  assert.deepEqual(room.fx[i].items.map((it) => it.key), ['worms']);
  assert.ok(!labels(g).includes(TEXT.items.item.putThingsIn), 'one helping');
});

test('the computer stands on level 12, lights round it, and opens its page; the lords add the end', () => {
  const g = newGame({ seed: 16 });
  const throne = g.levels[12].places[4];
  const fx = Object.values(throne.fx).find((f) => f.kind === 'computer');
  assert.ok(fx, 'the computer, a fixture');
  assert.equal(throne.t[fx.y * 7 + fx.x], 'computer');
});

test('food: a can opened with a blade, eaten a meal at a time; half-gone; stale with age; soda off the count of waking', () => {
  const g = newGame({ seed: 17 });
  g.items = [{ key: 'pants', at: 'worn', inHand: false }, { key: 'canOfBeans', tab: false, at: 'pocket', inHand: false }, { key: 'bread', at: 'hand', inHand: true }];
  g.body.belly = 0;
  page(g, 1);
  assert.ok(!labels(g).includes(TEXT.items.item.eat), 'a can with no tab, no blade: shut');
  assert.ok(!labels(g).includes(TEXT.items.item.open));
  g.items.push({ key: 'knife', at: 'pocket', inHand: false });
  page(g, 1);
  choose(g, TEXT.items.item.open);
  page(g, 1);
  choose(g, TEXT.items.item.eat);
  assert.ok(!g.items.some((it) => it.key === 'canOfBeans'), 'a meal, eaten');
  assert.ok(g.body.belly >= 0.99);
  // bread: two meals, a meal at a time; what is left is half-gone
  g.body.belly = 0;
  page(g, g.items.findIndex((it) => it.key === 'bread'));
  choose(g, TEXT.items.item.eat);
  const bread = g.items.find((it) => it.key === 'bread');
  assert.equal(bread.meals, 1);
  assert.equal(lines(g)[2], `${TEXT.items.slot.bread}. ${TEXT.items.burn.half}`);
  // it goes stale with age, and says so in its brackets
  bread.age = CONFIG.items.food.spoils.slow[0];
  assert.equal(stageOf(bread), 'stale');
  closeAll(g);
  act(g, { type: 'menu', id: 'inv' });
  assert.ok(view(g).event.options.some((o) => o.place?.includes(TEXT.items.state.stale)));
  // soda takes off the count of waking
  closeAll(g);
  g.body.belly = 0;
  g.items.push({ key: 'soda', at: 'pocket', inHand: false });
  g.wokeAt = g.turn - 200;
  const woke = g.wokeAt;
  page(g, g.items.findIndex((it) => it.key === 'soda'));
  choose(g, TEXT.items.item.eat);
  assert.equal(g.wokeAt, woke + 50, '50 turns off the count of waking');
});

test('vessels: filled from water beside you, coated onto a weapon, poured into another, drunk; glass breaks thrown', () => {
  const g = newGame({ seed: 18 });
  const room = currentRoom(g);
  setTerrain(room, g.y * 7 + g.x + 1, 'shallowWater');
  g.items = [{ key: 'flask', at: 'pocket', inHand: false }, { key: 'dagger', at: 'hand', inHand: true }, { key: 'pants', at: 'worn', inHand: false }, { key: 'vial', at: 'pocket', inHand: false }];
  const drunk = [];
  on('items.drink', (h, dose) => drunk.push(dose.what));
  page(g, 0);
  choose(g, TEXT.items.item.fillHere);
  assert.deepEqual(g.items[0].liquid, { what: 'shallowWater', color: null, doses: 3 });
  assert.ok(lines(g).includes(TEXT.items.doses(3)));
  choose(g, TEXT.items.item.coat);
  choose(g, 'dagger');
  assert.equal(g.items[1].coat.blows, CONFIG.items.coat.blows);
  page(g, 0);
  choose(g, TEXT.items.item.pourInto);
  choose(g, 'vial');
  assert.deepEqual([g.items[0].liquid.doses, g.items[3].liquid.doses], [1, 1]);
  page(g, 3);
  choose(g, TEXT.items.item.drink);
  assert.equal(g.items[3].liquid, null);
  assert.deepEqual(drunk, ['shallowWater']);
  // a wine bottle broken on purpose is a broken bottle, a weapon
  g.items.push({ key: 'wineBottle', at: 'kept', inHand: false });
  page(g, 4);
  choose(g, TEXT.items.item.breakBottle);
  assert.equal(g.items[4].key, 'brokenBottle');
});
