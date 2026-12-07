// Corpses and meat (part 05 rule 55, table 3.5; part 08 D5 to D7): the carcass's clock, what comes to
// it and what comes of it, cutting meat, carrying it, cooking it, keeping it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS, PLACERS, defineKinds } from '../src/core/hooks.js';
import { setTerrain } from '../src/core/world.js';
import { harm } from '../src/sys/body/api.js';
import { stockAt, stateOf, carcassState, addCarcass, corpseAt } from '../src/sys/life/api.js';

const M = CONFIG.life.spoil.meat;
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
// The golden toad killed where it sleeps, on the worm ground; you beside it.
function killToad(seed = 3) {
  const g = newGame({ seed });
  const room = g.level.places[5];
  const toad = room.animals[0];
  g.room = 5;
  [g.x, g.y] = [4, 4];
  harm(g, toad, { much: 99, kind: 'sharp', by: g }, []);
  const c = corpseAt(room, toad.x, toad.y);
  return { g, room, toad, c };
}

test('a kill leaves a carcass of its kind: meat by its size, its taint, and how far gone it is on the observe line', () => {
  const { g, room, c } = killToad();
  assert.equal(c.kind, 'goldenToad');
  assert.equal(c.meat, CONFIG.life.meat.medium);
  assert.deepEqual(c.taint, { color: 'deep-yellow', weight: 'slight' });
  assert.equal(carcassState(c), 'fresh');
  const name = TEXT.life.corpseOf(TEXT.animals.name.goldenToad);
  assert.equal(said(g, c.x, c.y), `${name}, fresh, dirt`);
  // flies come to it in the open after 100 turns, and meat in their room turns twice as fast
  fedWait(g, CONFIG.life.flies + 1);
  assert.ok(stockAt(room, 'flies')?.now > 0, 'flies');
  assert.ok(c.age > CONFIG.life.flies + 2, 'twice as fast with flies');
  while (c.age < M.stale) fedWait(g);
  assert.equal(said(g, c.x, c.y), `${name}, stale, dirt`);
  while (c.age < M.rotten) fedWait(g);
  assert.equal(said(g, c.x, c.y), `${name}, rotten, dirt`);
  // left whole 320 turns: beetles (table 3.5, no. 7; the toad is no grazer nor hunter)
  assert.equal(stockAt(room, 'beetles'), null, 'not yet');
  while (c.age < CONFIG.life.arise.beetles) fedWait(g);
  assert.ok(stockAt(room, 'beetles')?.now > 0, 'beetles');
  // gone past rotten: bones, and worms of the meat that was left
  const worms = stockAt(room, 'worms').now;
  stockAt(room, 'worms').now = 0;
  while (!c.bones) fedWait(g);
  assert.equal(c.meat, 0);
  assert.ok(stockAt(room, 'worms').now > 0, `worms of the rot (${worms} before)`);
  assert.equal(said(g, c.x, c.y), `${TEXT.life.bones}, dirt`);
  assert.equal(stockAt(room, 'flies'), null, 'the flies gone with the meat');
  assert.deepEqual(c.items, [{ key: 'key' }], 'what it carried stays with its bones');
});

test('with a blade, cut meat on the row: a piece in 5 turns, on the carcass\'s clock; carried, it turns, and is said; gone, it is worms', () => {
  const { g, c } = killToad(4);
  [g.x, g.y] = [c.x, c.y];
  g.items.push({ key: 'dagger', at: 'hand', inHand: true }, { key: 'pants', at: 'worn', inHand: false });
  // the corpse's menu is as built; cutting is on the row beside it
  act(g, { type: 'context' });
  assert.deepEqual(view(g).menu.options.map((o) => o?.label ?? null), [TEXT.menu.eat, TEXT.menu.takeItems, null, TEXT.menu.back]);
  act(g, { type: 'back' });
  assert.deepEqual(view(g).abilities.map((a) => a.id), ['corpse', 'life.cutMeat']);
  const turn = g.turn;
  act(g, { type: 'ability', id: 'life.cutMeat' });
  assert.equal(g.turn, turn + CONFIG.life.cut);
  assert.equal(c.meat, CONFIG.life.meat.medium - 1);
  const piece = g.items.find((it) => it.key === 'meat');
  assert.ok(piece, 'a piece of meat');
  assert.equal(piece.of, 'goldenToad');
  assert.ok(piece.age >= 0 && piece.age <= c.age);
  // it turns in your pocket: said once at stale
  piece.age = M.stale - 1;
  const from = g.nextLogId;
  act(g, { type: 'move', dir: 'n' });
  fedWait(g, 2);
  assert.equal(stateOf(piece), 'stale');
  assert.ok(g.log.some((l) => l.id >= from && l.text === TEXT.life.log.turned));
  // gone: in your pocket, the worms it became
  piece.age = M.gone;
  fedWait(g);
  assert.equal(piece.key, 'worms');
});

test('meat cooked at a fire keeps twice as long; kept in honey it keeps for good', () => {
  const g = newGame({ seed: 6 });
  const room = currentRoom(g);
  g.items.push({ key: 'meat', of: 'goldenToad', age: 0, at: 'hand', inHand: true }, { key: 'honey', at: 'pocket', inHand: false });
  const open = () => {
    act(g, { type: 'menu', id: 'inv' });
    act(g, { type: 'choose', index: 0 });
    return view(g).event.options.map((o) => o.label);
  };
  assert.ok(!open().includes(TEXT.life.choice.cook), 'no fire, no cooking');
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  room.fire = { [g.y * 7 + g.x + 1]: 20 };
  assert.ok(open().includes(TEXT.life.choice.cook));
  act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.life.choice.cook) });
  assert.equal(g.items[0].cooked, true);
  room.fire = {};
  const a0 = g.items[0].age;
  fedWait(g, 20);
  assert.ok(Math.abs(g.items[0].age - a0 - 20 * CONFIG.life.keep.cooked) < 1e-9, 'half as fast');
  // honey: a helping to a piece, and the meat ages no more
  const labels = open();
  act(g, { type: 'choose', index: labels.indexOf(TEXT.life.choice.keepInHoney) });
  assert.equal(g.items.find((it) => it.key === 'meat').honeyed, true);
  assert.ok(!g.items.some((it) => it.key === 'honey'), 'the honey used');
  const a1 = g.items.find((it) => it.key === 'meat').age;
  act(g, { type: 'back' });
  act(g, { type: 'back' });
  fedWait(g, 20);
  assert.equal(g.items.find((it) => it.key === 'meat').age, a1);
  // its page says how it is kept
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: g.items.findIndex((it) => it.key === 'meat') });
  assert.ok(view(g).event.lines.some((l) => l.text.includes(TEXT.life.kept.honeyed)));
});

test('eating at a carcass: ten turns a meal; rotten meat fills half', () => {
  const { g, c } = killToad(7);
  [g.x, g.y] = [c.x, c.y];
  g.body.belly = 0;
  c.age = M.rotten;
  act(g, { type: 'context' });
  const turn = g.turn;
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.turn, turn + CONFIG.life.eat.carcass);
  assert.ok(Math.abs(g.body.belly - CONFIG.life.rotten.meals) < 0.02, `half a meal: ${g.body.belly}`);
  assert.equal(c.meat, CONFIG.life.meat.medium - 1);
});

test('a carcass a level is made with; frozen in ice it does not age; no more than twelve lie on a level', () => {
  const g = newGame({ seed: 2 });
  const room = g.level.places[4];
  PLACERS.corpse(g.level, room, { corpse: 'fox', at: [1, 1], age: 200 });
  const fox = corpseAt(room, 1, 1);
  assert.equal(carcassState(fox), 'stale', 'dead before you came');
  assert.equal(fox.meat, CONFIG.life.meat[KINDS.creatures.fox.size], 'the meat of its size (the fox is built since wave B: small)');
  PLACERS.corpse(g.level, room, { corpse: 'goldenToad', at: [5, 1], frozen: true });
  const frozen = corpseAt(room, 5, 1);
  fedWait(g, 30);
  assert.equal(frozen.age, 0);
  assert.equal(carcassState(frozen), 'frozen');
  // twelve at most: the oldest is bones when another falls
  for (let k = 0; k < CONFIG.life.carcasses; k++) addCarcass(g, g.level.places[3], { kind: 'goldenToad', x: 1 + (k % 5), y: 1 + Math.floor(k / 5), items: [], meat: 3, age: k });
  assert.ok(fox.bones, 'the oldest, the fox, is bones');
  const all = g.level.rooms.flatMap((r) => r.corpses).filter((c) => !c.bones);
  assert.equal(all.length, CONFIG.life.carcasses);
});

test('what comes of a whole carcass: a grazer\'s killed without blood, a hive; a hunter\'s, a hornets\' nest', () => {
  if (!KINDS.creatures['life.testGrazer']) {
    defineKinds('creatures', [
      { key: 'life.testGrazer', size: 'medium', color: 'light-green', glyph: { char: 'g' }, hp: 4, blow: { kind: 'blunt', much: 1, lands: 0.5 }, brain: 'toad', niche: 'grazer' },
      { key: 'life.testHunter', size: 'medium', color: 'red', glyph: { char: 'h' }, hp: 4, blow: { kind: 'sharp', much: 1, lands: 0.5 }, brain: 'toad', niche: 'hunter' },
    ]);
  }
  const g = newGame({ seed: 2 });
  const room = g.level.places[4];
  room.corpses.push({ kind: 'life.testGrazer', x: 1, y: 2, items: [], meat: 3, age: 0, bloodless: true });
  room.corpses.push({ kind: 'life.testHunter', x: 5, y: 2, items: [], meat: 3, age: 0 });
  fedWait(g, CONFIG.life.arise.hive + 1);
  assert.equal(room.t[2 * 7 + 1], 'hive', 'a hive where the grazer lay');
  assert.ok(corpseAt(room, 1, 2).bones, 'only bones left of it');
  assert.equal(room.t[2 * 7 + 5], 'nest', 'a nest where the hunter lay');
  // its hornets: the creatures' stock on its square, the nest's one sting (the polish of the log)
  const hornets = stockAt(room, 'hornets');
  assert.deepEqual([hornets.x, hornets.y, hornets.now > 0], [5, 2, true]);
  assert.ok(room.fx[2 * 7 + 1].honey >= 0);
  // a carcass cut or eaten from gives rise to nothing whole
  const h = newGame({ seed: 2 });
  const r2 = h.level.places[4];
  r2.corpses.push({ kind: 'life.testHunter', x: 5, y: 2, items: [], meat: 2, age: 0, cut: true });
  fedWait(h, CONFIG.life.arise.nest + 1);
  assert.notEqual(r2.t[2 * 7 + 5], 'nest');
  assert.equal(stockAt(r2, 'beetles'), null);
  setTerrain(r2, 0, r2.t[0]);
});

test('meat kept a hundred turns by a fire is smoked; meat left on worm ground goes into the worms', () => {
  const g = newGame({ seed: 8 });
  const room = currentRoom(g);
  g.items.push({ key: 'meat', of: 'goldenToad', age: 0, at: 'hand', inHand: true });
  room.fire = { [g.y * 7 + g.x + 2]: 999 };
  fedWait(g, CONFIG.life.smokeTurns + 1);
  assert.equal(g.items[0].smoked, true);
  room.fire = {};
  // on the worm ground, a piece lying on the purplish grass
  const worm = g.level.places[5];
  worm.animals[0].hungryAt = Infinity;
  const worms = stockAt(worm, 'worms');
  worms.now = 1;
  worm.loose.push({ key: 'meat', of: 'goldenToad', age: 0, x: 2, y: 2, taint: { color: 'red', weight: 'plain' } });
  fedWait(g, CONFIG.life.wormGround + 1);
  assert.ok(!worm.loose.some((it) => it.key === 'meat'), 'gone into the ground');
  assert.equal(worms.now, worms.holds, 'the worms gained it');
  assert.deepEqual(worms.taint, { color: 'red', weight: 'plain' }, 'taint and all');
});
