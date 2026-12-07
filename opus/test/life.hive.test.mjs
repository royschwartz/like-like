// What small things make, which is seen (part 05 3.4): the hive, the hornets' nest and the ant heap;
// and the standing dangers (rule 61): mosquitoes, leeches, fleas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS, defineTerrain, LEGEND, PLACERS } from '../src/core/hooks.js';
import { setTerrain } from '../src/core/world.js';
import { addHelpings, stockAt } from '../src/sys/life/api.js';
import { sickWith, cure, hasCondition } from '../src/sys/body/api.js';

const OPEN = { walk: true, sight: true, corner: false, solid: false, lie: true, fly: true, bump: false, creature: true };
if (!KINDS.terrain.shallowWater) defineTerrain('shallowWater', { ...OPEN });

const fedWait = (g, n = 1) => {
  for (let k = 0; k < n; k++) {
    Object.assign(g.body, { belly: 1, vigour: 0 });
    act(g, { type: 'wait' });
  }
};
// Find a fixture of a kind on a level: { room, fx }.
const findFx = (level, kind) => {
  for (const room of level.rooms) for (const fx of Object.values(room.fx)) if (fx.kind === kind) return { room, fx };
  return null;
};
// Put you on a level, in a room, on a square.
const putYou = (g, depth, room, x, y) => Object.assign(g, { level: g.levels[depth], depth, room: room.id, x, y });

test('the legend\'s hive and ant heap are fixtures on the levels that draw them', () => {
  assert.equal(LEGEND.X.ground.t, 'hive');
  const g = newGame({ seed: 1 });
  assert.ok(findFx(g.levels[6], 'hive'), 'level 6\'s garden');
  assert.ok(findFx(g.levels[9], 'hive'), 'level 9\'s tree');
  assert.ok(findFx(g.levels[3], 'antHeap') && findFx(g.levels[4], 'antHeap'), 'ant heaps on 3 and 4');
});

test('the hive: walked into, its page; take honey; with no smoke the bees sting; its honey comes back with flowers near', () => {
  const g = newGame({ seed: 2 });
  const { room, fx } = findFx(g.levels[6], 'hive');
  putYou(g, 6, room, fx.x - 1, fx.y + 1);
  g.items.push({ key: 'pants', at: 'worn', inHand: false });
  fx.honey = 2;
  act(g, { type: 'observe', x: fx.x, y: fx.y });
  assert.equal(g.log.at(-1).text, `${TEXT.life.fixture.hive}, ${TEXT.life.humming}, dirt`);
  [g.x, g.y] = [fx.x - 1, fx.y];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(view(g).event.id, 'hive');
  assert.deepEqual([view(g).event.lines[0].text, view(g).event.lines[0].title], [TEXT.life.fixture.hive, true], 'titled with its name');
  const hp = g.hp;
  act(g, { type: 'choose', index: 0 });
  assert.ok(g.items.some((it) => it.key === 'honey'));
  assert.equal(fx.honey, 1);
  assert.equal(g.hp, hp - CONFIG.life.hive.sting, 'stung, with no smoke');
  // with a lit torch in your hand, no sting
  g.items.push({ key: 'torch', at: 'hand', inHand: true, lit: true });
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'choose', index: 0 });
  assert.equal(g.hp, hp - CONFIG.life.hive.sting, 'smoke quiets them');
  assert.equal(fx.honey, 0);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual(view(g).event.options.map((o) => o.label).filter((l) => l === TEXT.life.choice.takeHoney), [], 'none to take');
  act(g, { type: 'back' });
  // a helping back in 60 turns with flowers near (the garden's plants), on a healthy level
  g.items.find((it) => it.key === 'torch').lit = false;
  fx.since = 0;
  // the bees still about you: a test of the honey's clock, not of their stings
  for (let k = 0; k < CONFIG.life.hive.every * CONFIG.life.hive.noFlowers && !(fx.honey >= 1); k++) {
    g.hp = Math.max(g.hp, 8);
    fedWait(g);
  }
  assert.equal(g.depth, 6, 'still by the hive');
  assert.ok(fx.honey >= 1);
});

test('the hornets\' nest stings what comes within a square of it; smoke keeps them off', () => {
  // its hornets are the creatures' stock on its square, the one sting (the polish of the log: the
  // nest stung too, twice a turn with its stock)
  const nest = (g) => {
    const room = currentRoom(g);
    const i = 1 * 7 + 1;
    setTerrain(room, i, 'nest');
    room.fx[i] = { kind: 'nest', x: 1, y: 1, under: 'grass' };
    PLACERS.small(g.level, room, { small: 'hornets', at: [1, 1], n: 6 });
    [g.x, g.y] = [2, 2];
    return room;
  };
  const g = newGame({ seed: 3 });
  nest(g);
  const stung = () => g.log.filter((l) => l.text === TEXT.animals.log.stings.hornets);
  for (let k = 0; k < 30 && !stung().length; k++) fedWait(g);
  assert.ok(stung().length, 'stung');
  assert.ok(hasCondition(g, g, 'poisoned'), 'the creatures\' sting');
  for (let k = 0; k < 40; k++) fedWait(g);
  const turns = stung().map((l) => l.turn);
  assert.equal(new Set(turns).size, turns.length, 'one sting a turn');
  const h = newGame({ seed: 3 });
  nest(h);
  h.items.push({ key: 'torch', at: 'hand', inHand: true, lit: true });
  fedWait(h, 30);
  assert.ok(!h.log.some((l) => l.text === TEXT.animals.log.stings.hornets), 'smoke');
});

test('the ants carry off food left lying in their room and the next; the heap dug gives back a quarter', () => {
  const g = newGame({ seed: 4 });
  const { room, fx } = findFx(g.levels[3], 'antHeap');
  putYou(g, 3, room, fx.x - 1, fx.y + 1);
  for (let k = 0; k < 4; k++) room.loose.push({ key: 'crackers', x: 1, y: 4 + (k % 2) });
  fedWait(g, CONFIG.life.ants.every * 4 + 1);
  assert.equal(room.loose.filter((it) => it.key === 'crackers').length, 0, 'food gone from the floor');
  assert.equal(fx.took.length, 4);
  [g.x, g.y] = [fx.x - 1, fx.y];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(view(g).event.id, 'antHeap');
  act(g, { type: 'choose', index: 0 });
  assert.equal(fx.took.length, 0);
  const back = g.items.filter((it) => it.key === 'crackers').length + room.loose.filter((it) => it.key === 'crackers').length;
  assert.equal(back, 1, 'a quarter of four');
});

test('mosquitoes bite in their room; a leech fastens in its water and lets go full; fleas pass in a bed', () => {
  // mosquitoes and leeches are the creatures' small things since the review fixes (one owner: a
  // turn said a leech twice, in two cases)
  const g = newGame({ seed: 5 });
  const room = currentRoom(g);
  setTerrain(room, g.y * 7 + g.x, 'shallowWater');
  addHelpings(room, 'mosquitoes', 4);
  fedWait(g, 80);
  assert.ok(g.log.some((l) => l.text === TEXT.animals.log.mosquito), 'bitten');
  room.stocks = room.stocks.filter((s) => s.kind !== 'mosquitoes');
  addHelpings(room, 'leeches', 4);
  const on = () => (g.sys.animals?.on ?? []).filter((o) => o.kind === 'leeches');
  for (let k = 0; k < 60 && !on().length; k++) fedWait(g);
  assert.ok(on().length > 0, 'one fastened');
  assert.ok(g.log.some((l) => l.text === TEXT.animals.log.leech));
  const turns = g.log.filter((l) => l.text === TEXT.animals.log.leech).map((l) => l.turn);
  assert.equal(new Set(turns).size, turns.length, 'told once a turn, by the creatures');
  room.stocks = room.stocks.filter((s) => s.kind !== 'leeches');
  fedWait(g, 151);
  assert.equal(on().length, 0, 'let go, full');
  // fleas in a bed: you sleep, you itch, and you take them to the next bed
  const top = g.levels[0].places[4];
  const bed = Object.values(top.fx).find((fx) => fx.kind === 'bed');
  addHelpings(top, 'fleas', 2, { on: ['bed'] });
  Object.assign(g, { level: g.levels[0], depth: 0, room: 4, x: bed.x, y: bed.y + 1 });
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  act(g, { type: 'move', dir: 'n' });
  // one sickness, the body's (the merge of the levels), and one line, the body's as it comes (the
  // polish of the log: life said "[you itch]" too, and kept a mark of its own for good)
  assert.ok(sickWith(g, g, 'fleas'), 'lousy');
  assert.equal(g.sys.life.lousy, undefined);
  assert.ok(!g.log.some((l) => l.text === TEXT.life.log.itch));
  // drowned in water, you give the next bed none
  cure(g, g, 'fleas');
  top.stocks = top.stocks.filter((s) => s.kind !== 'fleas');
  for (const fx of Object.values(top.fx)) delete fx.fleas;
  g.wokeAt = g.turn - CONFIG.body.sleep.tiredAfter;
  Object.assign(g, { x: bed.x, y: bed.y + 1 });
  act(g, { type: 'move', dir: 'n' });
  assert.ok(!stockAt(top, 'fleas'), 'no fleas given');
});
