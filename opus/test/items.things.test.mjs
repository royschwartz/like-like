// Lights, dynamite, traps, locks and small live things (part 07 rules 14, 39 to 42, 65, 68, 69, 87):
// a candle lit with a match stays lit put down and lights where it lies; a lantern filled from lamp
// oil; dynamite lit, thrown, gone off, a hole through the floor; nothing lit in water; a jaw trap
// set, armed, catching the toad and you; a chest and a door locked, opened with their key or a
// crowbar; worms crawling out of a pocket, dying shut in a box.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS, emit, on } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { setTerrain } from '../src/core/world.js';
import { lightSources } from '../src/core/sight.js';
import { buildLevel } from '../src/levels/load.js';
import { animalsIn } from '../src/sys/animals/api.js';
import { burnWord } from '../src/sys/items/light.js';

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

test('a candle lit with a match, put down lit, lights where it lies and burns down; a torch put down goes out', () => {
  const g = newGame({ seed: 31 });
  g.items = [{ key: 'candle', at: 'hand', inHand: true }, { key: 'matches', at: 'kept', inHand: false, count: 1 }];
  const light = view(g).abilities.find((a) => a.id === 'light');
  assert.equal(light.label, TEXT.items.ability.light('candle'));
  act(g, { type: 'ability', id: 'light' });
  assert.equal(g.items[0].lit, true);
  assert.ok(!g.items.some((it) => it.key === 'matches'), 'the last match, used up');
  page(g, 0);
  choose(g, TEXT.items.item.drop);
  const room = currentRoom(g);
  const candle = room.loose.find((it) => it.key === 'candle');
  assert.equal(candle.lit, true, 'it stays lit put down (rule 39)');
  assert.ok(lightSources(room, g).some((s) => s.x === candle.x && s.y === candle.y && s.reach === 1.5));
  act(g, { type: 'move', dir: 'n' });
  act(g, { type: 'observe', x: candle.x, y: candle.y });
  assert.match(g.log.at(-1).text, /^candle, lit, /);
  for (let k = 0; k < 300; k++) act(g, { type: 'wait' });
  assert.equal(candle.lit, undefined, 'burned down');
  assert.equal(burnWord(candle), TEXT.items.burn.out);
  // a torch put down goes out
  g.items = [{ key: 'torch', at: 'hand', inHand: true, lit: true }];
  page(g, 0);
  choose(g, TEXT.items.item.drop);
  assert.equal(room.loose.find((it) => it.key === 'torch').lit, undefined);
});

test('a lantern burns a fill, and is filled from a bottle of lamp oil; nothing is lit standing in water', () => {
  const g = newGame({ seed: 32 });
  g.items = [{ key: 'lantern', at: 'hand', inHand: true, fuel: 10 }, { key: 'lampOil', at: 'kept', inHand: false }];
  page(g, 0);
  choose(g, TEXT.items.item.fill);
  assert.equal(g.items[0].fuel, 400);
  assert.equal(g.items[1].fills, 1);
  // matches, but your square is water
  g.items.push({ key: 'matches', at: 'kept', inHand: false });
  setTerrain(currentRoom(g), g.y * 7 + g.x, 'shallowWater');
  closeAll(g);
  act(g, { type: 'ability', id: 'light' });
  assert.equal(g.items[0].lit, undefined);
  assert.equal(g.log.at(-1).text, TEXT.items.log.wontLight);
});

test('dynamite: lit, thrown, goes off at the end of its third turn; harm beside it, a noise, a hole through the floor', () => {
  const g = newGame({ seed: 33 });
  g.items = [{ key: 'dynamite', at: 'hand', inHand: true }, { key: 'matches', at: 'kept', inHand: false }, { key: 'pants', at: 'worn', inHand: false }];
  const heard = [];
  on('heard', (h, noise) => heard.push(noise.loud));
  act(g, { type: 'ability', id: 'light' });
  assert.equal(g.items[0].lit, 2, 'lit: three turns, one gone with the lighting');
  page(g, 0);
  assert.ok(!labels(g).includes(TEXT.items.item.unequip), 'a lit stick is not put away');
  choose(g, TEXT.items.item.throw);
  const [tx, ty] = [5, 2];
  act(g, { type: 'travel', x: tx, y: ty });
  const room = currentRoom(g);
  assert.ok(room.loose.some((it) => it.key === 'dynamite' && it.lit));
  for (let k = 0; k < 3; k++) act(g, { type: 'wait' });
  assert.ok(g.log.some((l) => l.text === TEXT.items.log.blast));
  assert.ok(!room.loose.some((it) => it.key === 'dynamite'), 'used up');
  assert.ok(heard.includes(CONFIG.items.dynamite.loud), 'a great noise');
  assert.deepEqual([room.hole?.x, room.hole?.y], [tx, ty], 'a hole where it lay');
  assert.equal(room.t[ty * 7 + tx], 'hole');
  // environment may answer the blast itself
  const h = newGame({ seed: 34 });
  let answered = 0;
  on('blast', () => {
    answered++;
    return true;
  });
  h.items = [{ key: 'dynamite', at: 'hand', inHand: true, lit: 1 }];
  const hp = h.hp;
  act(h, { type: 'wait' });
  assert.equal(answered, 1);
  assert.equal(h.hp, hp, 'answered: nothing done here');
  assert.equal(currentRoom(h).hole, null);
});

test('a jaw trap: set where you stand, armed once you step off; it catches the toad, which cannot step until it breaks free', () => {
  const g = newGame({ seed: 35 });
  goToLevel(g, 1, 5, 4, 5);
  const room = currentRoom(g);
  const toad = animalsIn(room)[0];
  g.items = [{ key: 'jawTrap', at: 'hand', inHand: true }];
  page(g, 0);
  choose(g, TEXT.items.item.setTrap);
  const trap = room.loose.find((it) => it.key === 'jawTrap');
  assert.deepEqual([trap.set, trap.armed, g.turn], [true, false, 5]);
  act(g, { type: 'move', dir: 'w' });
  assert.equal(trap.armed, true);
  Object.assign(toad, { asleep: false, calm: false, x: 4, y: 5, hp: 50 });
  act(g, { type: 'wait' });
  assert.ok(toad.sys.items.held, 'caught');
  assert.equal(trap.holding, toad.id);
  const at = [toad.x, toad.y];
  for (let k = 0; k < 3; k++) act(g, { type: 'wait' });
  if (toad.sys.items?.held) assert.deepEqual([toad.x, toad.y], at, 'held where it stands');
  // stepping on it is not picking it up; taking it up is a choice
  assert.ok(room.loose.includes(trap));
});

test('you, on an armed jaw trap: held, bitten on the leg; break free for 2 energy a try', () => {
  const g = newGame({ seed: 36 });
  currentRoom(g).loose.push({ key: 'jawTrap', x: g.x + 1, y: g.y, set: true, armed: true });
  const hp = g.hp;
  act(g, { type: 'move', dir: 'e' });
  assert.ok(g.sys.items.held);
  assert.equal(hp - g.hp, 3);
  const at = [g.x, g.y];
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.x, g.y], at, 'no step while held');
  act(g, { type: 'menu', id: 'psy' });
  assert.ok(lines(g).includes(TEXT.items.state.held));
  closeAll(g);
  for (let k = 0; k < 12 && g.sys.items.held; k++) {
    g.energy = 8;
    act(g, { type: 'ability', id: 'breakFree' });
  }
  assert.equal(g.sys.items.held, null);
  assert.ok(g.log.some((l) => l.text === TEXT.items.log.youFree));
  const trap = currentRoom(g).loose.find((it) => it.key === 'jawTrap');
  assert.equal(trap.ruin, 1, 'it wears a step each time something breaks free');
});

test('locks: a chest and a door locked by a level\'s file; opened with the key, or forced with a crowbar', () => {
  const file = {
    depth: 1, tendency: [], rooms: {
      c: { kind: 'kitchen', map: ['HHHHHHH', 'H_____H', 'H__Q__H', 'H_____+', 'H_____H', 'H_____H', 'HHHHHHH'], put: [{ lock: [3, 2], key: 'kitchenChest' }, { lock: [6, 3], key: 'cavern' }, { thing: 'jar', in: [3, 2] }] },
      e: { kind: 'kitchen', map: ['HHHHHHH', 'H_____H', 'H_____H', 'd_____H', 'H_____H', 'H_____H', 'HHHHHHH'] },
    },
  };
  const g = newGame({ seed: 37 });
  const level = buildLevel(file);
  assert.equal(level.places[4].t[3 * 7 + 6], 'door', 'as the loader makes it');
  emit('levelBuilt', g, level);
  Object.assign(g, { level, depth: 1, room: 4, x: 3, y: 3, items: [] });
  g.levels[1] = level;
  assert.equal(level.places[4].t[3 * 7 + 6], 'lockedDoor');
  assert.equal(level.places[5].t[3 * 7 + 0], 'lockedDoor', 'drawn in both rooms');
  act(g, { type: 'move', dir: 'n' });
  assert.equal(view(g).event, null);
  assert.equal(g.log.at(-1).text, TEXT.items.log.locked);
  g.items = [{ key: 'steelKey', opens: 'kitchenChest', at: 'kept', inHand: false }];
  act(g, { type: 'move', dir: 'n' });
  assert.deepEqual(lines(g), ['chest', TEXT.items.state.locked]);
  choose(g, TEXT.items.item.unlock);
  act(g, { type: 'move', dir: 'n' });
  assert.equal(view(g).event.id, 'chest');
  assert.ok(labels(g).includes('jar'));
  closeAll(g);
  // the door: the wrong key does nothing; a crowbar forces it, loudly, in 5 turns and 2 energy
  [g.x, g.y] = [5, 3];
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.log.at(-1).text, TEXT.items.log.locked);
  g.items.push({ key: 'crowbar', at: 'hand', inHand: true });
  g.energy = 8;
  act(g, { type: 'move', dir: 'e' });
  const turn = g.turn;
  choose(g, TEXT.items.item.force);
  assert.equal(g.turn - turn, CONFIG.items.open.force);
  assert.equal(level.places[4].t[3 * 7 + 6], 'door');
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.room, 5, 'through');
});

test('worms crawl out of a pocket; in a jar with holes they stay; shut in a box they die', () => {
  const g = newGame({ seed: 38 });
  const pace = KINDS.items.worms.crawl;
  KINDS.items.worms.crawl = 1;
  try {
    const crawled = [];
    on('items.crawledOut', (h, at) => crawled.push(at.thing.key));
    g.items = [
      { key: 'pants', at: 'worn', inHand: false }, { key: 'worms', at: 'pocket', inHand: false },
      { key: 'jar', holes: true, at: 'pocket', inHand: false, inside: [{ key: 'worms' }] },
      { key: 'box', at: 'pocket', inHand: false, inside: [{ key: 'worms' }] },
    ];
    act(g, { type: 'wait' });
    assert.deepEqual(crawled, ['worms'], 'out of the pocket, hidden where they fall');
    assert.deepEqual(g.items.map((it) => it.key), ['pants', 'jar', 'box']);
    assert.equal(g.items[1].inside.length, 1, 'the jar with holes keeps them');
    assert.equal(g.items[2].inside.length, 1, 'the box keeps them');
    assert.ok(g.log.some((l) => l.text === TEXT.items.log.crawls));
  } finally {
    KINDS.items.worms.crawl = pace;
  }
  // in the hand they stay
  const h = newGame({ seed: 39 });
  h.items = [{ key: 'worms', at: 'hand', inHand: true }];
  for (let k = 0; k < 200; k++) act(h, { type: 'wait' });
  assert.deepEqual(h.items.map((it) => it.at), ['hand']);
  // shut in a box: dead in 100 turns; in a jar with holes: alive
  const k2 = newGame({ seed: 40 });
  k2.items = [{ key: 'box', at: 'hand', inHand: true, inside: [{ key: 'worms' }] }, { key: 'jar', holes: true, at: 'kept', inHand: false, inside: [{ key: 'worms' }] }];
  for (let k = 0; k < 101; k++) act(k2, { type: 'wait' });
  assert.equal(k2.items[0].inside[0].dead, true);
  assert.equal(k2.items[1].inside[0].dead, undefined);
});

test('things buried or sunk lie unseen until you feel for them: three still turns on the square, one with a shovel', () => {
  const g = newGame({ seed: 41 });
  const room = currentRoom(g);
  g.items = [];
  room.loose.push({ key: 'dynamite', x: g.x + 1, y: g.y, hidden: true });
  assert.equal(view(g).cells[g.y * 7 + g.x + 1].thing, null, 'not drawn');
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual(g.items, [], 'not picked up by a step');
  act(g, { type: 'wait' });
  act(g, { type: 'wait' });
  assert.deepEqual(g.items, []);
  act(g, { type: 'wait' });
  assert.deepEqual(g.items.map((it) => it.key), ['dynamite'], 'found, and taken');
  // with a shovel in your hands, a turn
  room.loose.push({ key: 'lid', x: g.x + 1, y: g.y, hidden: true });
  g.items = [{ key: 'shovel', at: 'hand', inHand: true }];
  act(g, { type: 'move', dir: 'e' });
  act(g, { type: 'wait' });
  assert.ok(g.items.some((it) => it.key === 'lid') || room.loose.some((it) => it.key === 'lid' && !it.hidden));
});
