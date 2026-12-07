// The reviewers' findings of December 7 (three lenses: route, look, systems), each fixed where it
// was, and a test for each that a test can catch. NOTES.md, "Review fixes", says what changed.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { goToLevel } from '../src/core/ways.js';
import { descendLine } from '../src/core/log.js';
import { observableAt } from '../src/core/observe.js';
import { KINDS } from '../src/core/hooks.js';
import { gain } from '../src/sys/items/api.js';
import { apply, hasCondition, wakingPrice, statOf } from '../src/sys/body/api.js';
import { worthSensing, ownGases, gasesFoulFor } from '../src/sys/environment/api.js';
import { habitatOf, spoiledFor } from '../src/sys/life/api.js';
import { animalsOf } from '../src/sys/animals/api.js';
import { blockedAt } from '../src/core/world.js';
import { besideLord } from './lords.helpers.mjs';

const at = (g, depth, place, x, y) => {
  goToLevel(g, depth, place, x, y);
  g.event = null;
  g.menu = null;
  return currentRoom(g);
};
const options = (g) => (view(g).event?.options ?? []).map((o) => o.label);
const choose = (g, label) => act(g, { type: 'choose', index: options(g).indexOf(label) });
const carrying = (g, ...things) => {
  g.items = [];
  for (const t of things) gain(g, typeof t === 'string' ? { key: t } : t);
};

test('fire: one record of burning; a death puts it out, and one smother stops it', () => {
  const g = newGame({ seed: 3 });
  at(g, 5, 5, 3, 1);
  g.love = 5;
  act(g, { type: 'move', dir: 'n' }); // through level 5's wall of fire, dry
  assert.ok(hasCondition(g, g, 'burning'), 'on fire');
  const smothers = view(g).abilities.filter((a) => /smother/.test(a.id)).map((a) => a.id);
  assert.deepEqual(smothers, ['environment.smother'], 'one way to put it out');
  for (let k = 0; k < 20 && g.depth !== 0; k++) act(g, { type: 'wait' });
  assert.equal(g.depth, 0, 'died, and woke by the bed');
  assert.ok(!hasCondition(g, g, 'burning'), 'woke out of the fire');
  const love = g.love;
  for (let k = 0; k < 12; k++) act(g, { type: 'wait' });
  assert.equal(g.love, love, 'no second death');
  // smothered: burning no more, and no more hp to it
  const h = newGame({ seed: 3 });
  at(h, 5, 5, 3, 1);
  h.hp = 10;
  act(h, { type: 'move', dir: 'n' });
  act(h, { type: 'move', dir: 's' });
  h.energy = 8;
  act(h, { type: 'ability', id: 'environment.smother' });
  const hp = h.hp;
  for (let k = 0; k < 5; k++) act(h, { type: 'wait' });
  assert.ok(!hasCondition(h, h, 'burning'));
  assert.equal(h.hp, hp, 'put out for good');
});

test('the abyss from below: a hooked rope catches on its ledge, and you climb out beside it', () => {
  const g = newGame({ seed: 3 });
  at(g, 5, 3, 3, 3); // level 5 w, under the middle of level 4's abyss
  carrying(g, 'rope', 'hook');
  for (let k = 0; k < 20 && g.items.length; k++) act(g, { type: 'ability', id: 'throwUp' });
  assert.equal(g.items.length, 0, 'the rope and the hook went up together');
  const hole = g.levels[4].places[3].hole;
  assert.equal(hole.rope, 'down');
  const out = currentRoom(g).ropeUp;
  assert.ok(out && g.levels[4].places[3].t[out.y * 7 + out.x] !== 'abyss', 'its top on the ledge');
  g.energy = 8;
  act(g, { type: 'ability', id: 'climb' });
  assert.deepEqual([g.depth, g.x, g.y], [4, out.x, out.y]);
  assert.deepEqual(g.items.map((it) => it.key).sort(), ['hook', 'rope'], 'both back in your hands');
});

test('a shut hatch overhead: nothing to throw a rope up to', () => {
  const g = newGame({ seed: 3 });
  at(g, 8, 6, 3, 3);
  assert.equal(g.levels[7].places[6].t[3 * 7 + 3], 'hatch');
  carrying(g, 'rope', 'hook');
  assert.ok(!view(g).abilities.some((a) => a.id === 'throwUp'));
});

test('a rope is secured at any hole below the top room; the abyss takes six yards', () => {
  const g = newGame({ seed: 3 });
  at(g, 11, 7, 2, 3);
  carrying(g, 'rope');
  act(g, { type: 'move', dir: 'e' });
  assert.ok(options(g).includes(TEXT.hole.tie), 'level 11 s');
  choose(g, TEXT.hole.tie);
  assert.equal(g.levels[11].places[7].hole.rope, 'down');
  assert.equal(currentRoom(g).hole.tiedTo.what, 'rim');
  const h = newGame({ seed: 3 });
  at(h, 4, 3, 1, 3);
  carrying(h, { key: 'rope', yards: 3 });
  act(h, { type: 'move', dir: 'e' });
  assert.ok(!options(h).includes(TEXT.hole.climb) && !options(h).includes(TEXT.hole.tie), 'three yards: jump or nothing');
  act(h, { type: 'back' });
  carrying(h, 'rope');
  act(h, { type: 'move', dir: 'e' });
  assert.ok(options(h).includes(TEXT.hole.climb), 'six yards: climb down');
});

test('a climb takes its turns, with nothing of size in your hands', () => {
  const g = newGame({ seed: 3 });
  at(g, 4, 6, 1, 2); // level 4 sw, its short rope at (2, 2)
  carrying(g, 'spear');
  g.energy = 8;
  act(g, { type: 'move', dir: 'e' });
  let turn = g.turn;
  choose(g, TEXT.hole.climb);
  assert.equal(g.depth, 4, 'refused, a spear in hand');
  assert.equal(g.turn, turn);
  assert.equal(g.log.at(-1).text, TEXT.items.log.handsFull);
  g.items = [];
  act(g, { type: 'move', dir: 'e' });
  turn = g.turn;
  choose(g, TEXT.hole.climb);
  assert.equal(g.depth, 5);
  assert.equal(g.turn - turn, CONFIG.items.rope.downTurns);
  assert.equal(descendLine(g), TEXT.log.descendOn(TEXT.environment.ground.bareRock), 'the ground under the rope');
  turn = g.turn;
  g.energy = 8;
  act(g, { type: 'ability', id: 'climb' });
  assert.equal(g.depth, 4);
  assert.equal(g.turn - turn, CONFIG.items.rope.upTurns);
});

test('deep water takes a large thing from your hands, and says so', () => {
  const g = newGame({ seed: 3 });
  at(g, 10, 4, 1, 3);
  carrying(g, 'spear');
  act(g, { type: 'move', dir: 'e' });
  assert.ok(!g.items.some((it) => it.key === 'spear'));
  assert.ok(g.log.some((l) => l.text === TEXT.environment.log.letGo(TEXT.items.thing.spear)));
});

test('a narrow passage turns you back for what you carry, with a line', () => {
  const g = newGame({ seed: 3 });
  at(g, 7, 1, 5, 3);
  carrying(g, 'lightBlueBow');
  const turn = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.room, g.turn], [1, turn]);
  assert.equal(g.log.at(-1).text, TEXT.environment.log.tooBig(TEXT.items.thing.lightBlueBow));
});

test('held in the water, a step is a turn strained against it, so the hold wears off', () => {
  const g = newGame({ seed: 3 });
  at(g, 10, 4, 1, 3);
  act(g, { type: 'move', dir: 'e' });
  apply(g, g, { line: 'animals.held', does: 'adds', much: 2 }, { ev: [] });
  const turn = g.turn;
  act(g, { type: 'move', dir: 'e' });
  assert.equal(g.turn, turn + 1, 'the turn passes');
  for (let k = 0; k < 4 && g.x === 2; k++) act(g, { type: 'move', dir: 'e' });
  assert.ok(g.x > 2, 'free, and moved on');
});

test('each waking costs more than the last', () => {
  const g = newGame({ seed: 3 });
  const first = wakingPrice(g);
  g.body.wakings = 3;
  assert.equal(wakingPrice(g), first + 3 * CONFIG.body.wake.perWaking);
});

test('lines in the log are in lower case: what is still a slot too', () => {
  const caps = [];
  const walk = (o, path, inLog) => {
    if (typeof o === 'string') {
      if (inLog && /[A-Z]/.test(o.replace(/\b(DEE|MOTHER|I)\b/g, ''))) caps.push(`${path}: ${o}`);
    } else if (typeof o === 'function') {
      try {
        walk(o('x', 'y'), `${path}()`, inLog);
      } catch {
        // a line that wants more than names
      }
    } else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`, inLog || k === 'log');
  };
  walk(TEXT, 'TEXT', false);
  assert.deepEqual(caps, []);
});

test('a lantern put out is drawn cold', () => {
  const g = newGame({ seed: 3 });
  at(g, 1, 0, 3, 3);
  const room = currentRoom(g);
  const l = room.lanterns?.[0];
  assert.ok(l, 'a lantern room');
  l.lit = false;
  const cell = view(g).cells[l.y * 7 + l.x];
  assert.equal(cell.lanternCold, true);
});

test('the abyss is drawn dark, not as the brown hole over you', () => {
  assert.equal(KINDS.terrain.abyss.glyph.ink, undefined);
  assert.equal(KINDS.terrain.abyss.glyph.color, 'black');
});

test('sense: offered only where something is written; his rock line only for a plain cave', () => {
  const g = newGame({ seed: 3 });
  at(g, 1, 7, 3, 4); // level 1's kitchen: a built room, its lines all slots
  assert.ok(!worthSensing(g));
  at(g, 5, 6, 3, 3); // the lake of fire
  const page = () => {
    act(g, { type: 'ability', id: 'sense' });
    const lines = view(g).event?.lines?.map((l) => l.text) ?? [];
    g.event = null;
    return lines;
  };
  assert.ok(!page().some((l) => /blasted out of rock/.test(l)), 'the lake of fire waits for its own');
  at(g, 1, 4, 3, 4);
  assert.ok(page().some((l) => /blasted out of rock/.test(l)), 'the room under the chamber keeps his line');
});

test('a thing on the bottom of the water reads first: "key, deep water"', () => {
  const g = newGame({ seed: 3 });
  const room = at(g, 5, 4, 1, 2);
  const sunk = (room.sys.environment.sunk ?? []).find((it) => it.x === 2 && it.y === 2);
  assert.ok(sunk, 'the bath has a thing on its bottom');
  const list = observableAt(g, room, 2 * 7 + 2).list.map((o) => o.text);
  assert.equal(list[0], `${TEXT.items.thing[sunk.key] ?? sunk.key}, ${TEXT.environment.water?.depth?.deep ?? 'deep water'}`);
});

test('the Guide pays for a point of a stat only when one is taken, and not for one at nothing', () => {
  const g = newGame({ seed: 3 });
  const L = g.lords.find((l) => l.kind === 'impersonalGuide');
  const dir = besideLord(g, L);
  assert.ok(dir);
  const sell = () => {
    act(g, { type: 'move', dir });
    choose(g, TEXT.lords.choice.sellStat);
    const label = TEXT.body.condition?.strength ?? 'strength';
    if (!options(g).includes(label)) return false;
    choose(g, label);
    return true;
  };
  const love = g.love;
  const was = statOf(g, g, 'strength');
  assert.ok(sell());
  assert.ok(sell(), 'twice in one turn');
  assert.equal(statOf(g, g, 'strength'), was - 2, 'two points');
  assert.equal(g.love, love + 2 * CONFIG.lords.buysStat);
  for (let k = 0; k < 40 && sell(); k++);
  assert.equal(statOf(g, g, 'strength'), 0);
  assert.equal(g.love, love + was * CONFIG.lords.buysStat, 'nothing for nothing');
});

test('a fish, panicked, never leaves the water', () => {
  const g = newGame({ seed: 77 });
  const fish = animalsOf(g.levels[10]).find((a) => a.kind === 'fishOfMusic');
  const room = g.levels[10].places[fish.room];
  fish.sys.animals = { ...fish.sys.animals, panicked: true };
  const dry = room.t.findIndex((t, i) => t === 'floor' && i % 7 > 0 && i % 7 < 6);
  assert.ok(dry >= 0);
  assert.ok(blockedAt(g, room, dry % 7, Math.floor(dry / 7), fish));
});

test("a room's own gas spoils no home; a rooted animal is never moved", () => {
  const g = newGame({ seed: 3 });
  const bath = g.levels[5].places[4];
  bath.gas = { steam: 4 };
  assert.ok(ownGases(bath).has('steam'));
  assert.deepEqual(gasesFoulFor(bath), []);
  assert.equal(habitatOf(g, bath).gassed, false);
  // the circular serpent lives in fume
  const serpent = animalsOf(g.levels[12]).find((a) => a.kind === 'circularSerpent');
  const den = g.levels[12].places[serpent.room];
  den.gas = { fume: 8 };
  assert.equal(spoiledFor(g, den, serpent, ['gassed']), null);
  const home = { ...serpent.home };
  at(g, 12, serpent.room === 4 ? 0 : 4, 3, 3);
  for (let k = 0; k < 30; k++) act(g, { type: 'wait' });
  assert.deepEqual(serpent.home, home);
});

test('hanged spiders keep off the doorways; a web spun anew counts from nothing', () => {
  assert.ok(!CONFIG.life.stocks.hangedSpiders.on.includes('door'));
  const g = newGame({ seed: 3 });
  at(g, 1, 4, 3, 4);
  for (let k = 0; k < 400; k++) act(g, { type: 'wait' });
  for (const level of g.levels) for (const room of level.rooms) for (const s of room.stocks ?? []) {
    if (s.kind === 'hangedSpiders' && 'spun' in s) assert.ok(Number.isFinite(s.spun), `level ${level.depth} place ${room.id}`);
  }
});

test('the bird of the branch lays no more sprigs while a few lie in its room', () => {
  const g = newGame({ seed: 3 });
  const bird = animalsOf(g.levels[9]).find((a) => a.kind === 'birdOfBranch');
  assert.ok(bird);
  at(g, 9, bird.room === 4 ? 0 : 4, 3, 3);
  for (let k = 0; k < CONFIG.animals.day * 12; k++) {
    g.hp = Math.max(g.hp, 5);
    if (g.body) g.body.belly = 2;
    act(g, { type: 'wait' });
    g.event = null;
  }
  const home = g.levels[9].places[bird.home.room];
  assert.ok(home.loose.filter((it) => it.key === 'sprig').length <= CONFIG.animals.sprigsAtMost);
});

test('what was known in a game before shows under its heading in a new one', () => {
  const g = newGame({ seed: 3, kept: { matter: { colours: { red: { measure: 'strong' } }, things: { salt: { liquid: 'white' } } } } });
  const page = (g2) => {
    act(g2, { type: 'menu', id: 'psy' });
    const lines = view(g2).event?.lines?.map((l) => l.text) ?? [];
    g2.event = null;
    return lines;
  };
  const lines = page(g);
  const k = lines.indexOf(TEXT.matter.known);
  assert.ok(k >= 0, 'the heading');
  assert.ok(lines.length > k + 1 && lines[k + 1] !== '', 'a line under it');
});
