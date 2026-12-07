// Shared bits for the tests of levels 10, 11 and 12 (not a test file itself): reading a level as
// built, counting its economy, walking a room square by square, taking a way down, and a long run
// of play on one level.

import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { makeRng, float, int, pick } from '../src/rng.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { terrainKind, DIRS, STEP, arrivalCells } from '../src/core/world.js';
import { abilityIds } from '../src/core/abilities.js';
import { PLACES, SIZE } from '../src/levels/load.js';
import { animalsIn, animalsOf, pointsOf, roomPoints } from '../src/sys/animals/api.js';
import { readyMealsOn } from '../src/sys/life/api.js';
import { looseIn } from '../src/sys/items/api.js';
import { sunkAt } from '../src/sys/environment/api.js';
import { plantsIn } from '../src/sys/matter/api.js';
import { TEXT } from '../src/text.js';
import { randomAction } from './helpers.mjs';

export const S = SIZE;
export const idx = (x, y) => y * S + x;
export const game = (seed = 1) => newGame({ seed });
export const place = (name) => PLACES.indexOf(name);
export const roomOf = (g, depth, name) => g.levels[depth].places[place(name)];
export const at = (room, x, y) => room.t[idx(x, y)];

// The things lying in a room: on the ground and sunk under its water.
export function thingsIn(room) {
  const sunk = room.t.flatMap((t, i) => sunkAt(room, i));
  return [...looseIn(room), ...sunk];
}
export const thingAt = (room, key, x, y) => thingsIn(room).find((it) => it.key === key && it.x === x && it.y === y) ?? null;
export const animalsOfKind = (room, kind) => animalsIn(room).filter((a) => a.kind === kind);
// The plant of a kind growing in a room (matter's record), or null.
export const plantOf = (room, key) => plantsIn(room).find((p) => p.key === key) ?? null;
// The game's lord of a kind.
export const lordOf = (g, kind) => g.lords.find((L) => L.kind === kind);

// Everything of a level counted by kind: loose, sunk, in fixtures, in corpses, carried by animals.
export function everythingOn(level) {
  const out = [];
  for (const room of level.rooms) {
    out.push(...thingsIn(room));
    for (const fx of Object.values(room.fx ?? {})) out.push(...(fx.items ?? []));
    for (const c of room.corpses ?? []) out.push(...(c.items ?? []));
    for (const a of animalsIn(room)) out.push(...(a.carries ?? []));
  }
  return out;
}
const fixtures = (level, kind) => level.rooms.flatMap((r) => Object.values(r.fx ?? {}).filter((f) => f.kind === kind));

// opus-levels 4.1 and 4.2's columns for a level, as built: ready-made meals, batteries (and their
// charges), rope, ladders, hooks, dynamite, books, crystals by size, machines, beds, keys and locks.
export function economy(level) {
  const all = everythingOn(level);
  const count = (...keys) => all.filter((it) => keys.includes(it.key)).length;
  const crystals = { small: 0, plain: 0, great: 0 };
  for (const f of fixtures(level, 'crystal')) crystals[f.size]++;
  const batteries = [
    ...level.rooms.flatMap((r) => Object.values(r.fx ?? {}).filter((f) => f.battery).map((f) => f.battery.charges)),
    ...all.filter((it) => it.key === 'battery').map((it) => it.charges ?? 8),
  ];
  return {
    meals: readyMealsOn(level),
    batteries: batteries.length,
    charges: batteries.reduce((n, c) => n + c, 0),
    rope: count('rope'),
    ropesHanging: level.rooms.filter((r) => r.hole?.rope === 'down').length,
    ladders: count('woodenLadder', 'ropeLadder', 'aluminiumLadder'),
    hooks: count('hook'),
    dynamite: count('dynamite'),
    // every book, by its row (magic's fifteen and the items' three blank bodies)
    books: all.filter((it) => KINDS.items[it.key]?.kind === 'book').length,
    crystals,
    love: crystals.small + crystals.plain * 3 + crystals.great * 6,
    refrigerators: fixtures(level, 'refrigerator').length,
    squeezers: fixtures(level, 'squeezer').length,
    healingMachines: fixtures(level, 'healingMachine').length,
    computers: fixtures(level, 'computer').length,
    beds: fixtures(level, 'bed').length,
    keys: count('key', 'steelKey'),
    locks: level.rooms.filter((r) => Object.values(r.fx ?? {}).some((f) => f.lock) || Object.values(r.pass ?? {}).some((p) => p?.key)).length,
  };
}

// The bodies of a level: how many, of how many kinds, its whole in points; and no room over its points.
export function bodies(level) {
  const all = animalsOf(level);
  for (const room of level.rooms) assert.ok(roomPoints(room) <= 6, `level ${level.depth} ${PLACES[room.id]}: ${roomPoints(room)} points of animals`);
  return { bodies: all.length, kinds: new Set(all.map((a) => a.kind)).size, whole: all.reduce((n, a) => n + pointsOf(a), 0) };
}

// Inside a room, square by square, as a body walks (animals not counted): from where you come in by
// each passage (and the squares given), every passage, way and fixture can be reached; a fixture, a
// hole or stairs counts as reached from a square beside it.
const FOUR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ground = (room, x, y) => {
  const k = terrainKind(at(room, x, y));
  return x > 0 && y > 0 && x < S - 1 && y < S - 1 && k.walk && !k.bump && !k.passage;
};
export function insideReach(room, from) {
  const seen = new Set([idx(...from)]);
  const queue = [from];
  for (let q = 0; q < queue.length; q++) {
    const [x, y] = queue[q];
    for (const [dx, dy] of FOUR) {
      const [nx, ny] = [x + dx, y + dy];
      if (!ground(room, nx, ny) || seen.has(idx(nx, ny))) continue;
      seen.add(idx(nx, ny));
      queue.push([nx, ny]);
    }
  }
  return seen;
}
// What in a room must be reached: its passages' inner squares, its stairs (the square just inside),
// its hole, every fixture; and the squares you arrive on from above (`landings`).
export function targetsOf(room, landings = []) {
  const out = arrivalCells(room).map(([x, y]) => ({ what: 'passage', x, y }));
  room.t.forEach((t, i) => {
    const [x, y] = [i % S, Math.floor(i / S)];
    if (t === 'stairs' || t === 'upstairs') out.push({ what: t, x, y });
    if (t === 'hole') out.push({ what: 'hole', x, y });
    if (room.fx?.[i]) out.push({ what: room.fx[i].kind, x, y });
  });
  for (const [x, y] of landings) out.push({ what: 'landing', x, y });
  return out;
}
export function reachedIn(room, seen, { x, y }) {
  if (seen.has(idx(x, y))) return true;
  return [...FOUR, [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dy]) => seen.has(idx(x + dx, y + dy)) && (Math.abs(dx) + Math.abs(dy) === 1 || terrainKind(at(room, x, y)).fixture));
}
// Each room of a level joined within itself: from every source every target is reached.
export function roomsJoined(level, landings = {}, extra = {}) {
  for (const room of level.rooms) {
    const name = PLACES[room.id];
    const targets = targetsOf(room, landings[name] ?? []);
    const sources = [...targets.filter((t) => t.what === 'passage' || t.what === 'landing').map((t) => [t.x, t.y]), ...(extra[name] ?? [])];
    for (const s of targets.filter((t) => t.what === 'upstairs' || t.what === 'stairs')) {
      const side = DIRS.find((d) => {
        const [ix, iy] = [s.x - STEP[d][0], s.y - STEP[d][1]];
        return ground(room, ix, iy) && (s.x === 0 || s.y === 0 || s.x === S - 1 || s.y === S - 1) && [ix, iy].every((v) => v > 0 && v < S - 1);
      });
      if (side) sources.push([s.x - STEP[side][0], s.y - STEP[side][1]]);
    }
    assert.ok(sources.length, `level ${level.depth} ${name}: somewhere to come in`);
    for (const from of sources) {
      const seen = insideReach(room, from);
      for (const t of targets) assert.ok(reachedIn(room, seen, t), `level ${level.depth} ${name}: the ${t.what} at (${t.x}, ${t.y}) from (${from})`);
    }
  }
}

// Down a hole, from the square you come out on beside it: the hole's page, then the jump (or the
// climb down a rope). Returns the game.
export function jumpDown(g, depth, name) {
  const room = roomOf(g, depth, name);
  const h = room.hole;
  goToLevel(g, depth, room.id, h.out.x, h.out.y);
  const dir = DIRS.find((d) => h.out.x + STEP[d][0] === h.x && h.out.y + STEP[d][1] === h.y);
  act(g, { type: 'move', dir });
  assert.equal(g.event?.id, 'hole', `level ${depth} ${name}: the hole's page`);
  const k = view(g).event.options.findIndex((o) => o.label === TEXT.hole.jump || o.label === TEXT.hole.climb);
  assert.ok(k >= 0, `level ${depth} ${name}: a way down the hole`);
  act(g, { type: 'choose', index: k });
  return g;
}

// ---- a long run of play on one level -------------------------------------------------------------

// Open squares of a room to start on: dry walkable ground, no passage, no fixture.
export function openSquares(room) {
  const out = [];
  room.t.forEach((t, i) => {
    const k = KINDS.terrain[t] ?? {};
    const [x, y] = [i % S, Math.floor(i / S)];
    if (x < 1 || y < 1 || x > S - 2 || y > S - 2) return;
    if (k.walk && !k.bump && !k.passage && !k.fixture && !KINDS.terrain[t]?.env?.water && !/water|foul|shallow/i.test(t)) out.push([x, y]);
  });
  return out;
}
const KITS = [
  // a blade in the hand
  () => [{ key: 'pants', at: 'worn', inHand: false }, { key: 'shirt', at: 'worn', inHand: false }, { key: 'dagger', at: 'hand', inHand: true }],
  // a lit torch: the serpent's poison air, the mire's blast, the little king's look in light
  () => [{ key: 'pants', at: 'worn', inHand: false }, { key: 'torch', at: 'hand', inHand: true, lit: true }, { key: 'matches', at: 'pocket', inHand: false }],
  // nothing in the hands, and a jar and a flute
  () => [{ key: 'pants', at: 'worn', inHand: false }, { key: 'jar', at: 'pocket', inHand: false }, { key: 'bandage', at: 'pocket', inHand: false }],
];

// `turns` of the level's own clock played on level `depth`: random actions (moves, the wide button,
// the abilities on offer, the pages' choices, waiting), a room at a time in turn, kept on the level
// (a way off it, or a death, brings you back), a new game if the old one ends; the settings menu
// left alone (its restart would begin again on level 1). The turns are counted across games.
// Every action is checked: nothing throws, you stand where you may, hp in bounds, every animal on
// its room's grid on ground its kind may stand on. Returns what was seen.
export function longRun(depth, turns = 3000, seed = 7) {
  const r = makeRng(depth * 1000 + seed);
  let g = newGame({ seed: depth * 17 + seed });
  const level = () => g.levels[depth];
  const seen = { actions: 0, turns: 0, rooms: new Set(), deaths: 0, games: 1, kinds: new Set() };
  const startIn = (k) => {
    const rooms = level().rooms.filter((room) => openSquares(room).length);
    const room = rooms[k % rooms.length];
    const [x, y] = pick(r, openSquares(room));
    goToLevel(g, depth, room.id, x, y);
    g.event = null;
    g.menu = null;
  };
  let segment = 0;
  let kitAt = -1;
  let clock = 0;
  startIn(0);
  while (seen.turns < turns && seen.actions < turns * 6) {
    // a new room every 200 turns; a new kit every 1000
    const seg = Math.floor(seen.turns / 200);
    if (seg !== segment) {
      segment = seg;
      startIn(seg);
    }
    const kit = Math.floor(seen.turns / 1000) % KITS.length;
    if (kit !== kitAt) {
      kitAt = kit;
      g.items = KITS[kit]();
    }
    const v = view(g);
    let action;
    const roll = float(r);
    if (v.event && v.event.options.length && roll < 0.5) action = { type: 'choose', index: int(r, 0, v.event.options.length - 1) };
    else if (!v.event && roll < 0.25) {
      const ids = abilityIds(g);
      action = ids.length ? { type: 'ability', id: pick(r, ids) } : { type: 'wait' };
    } else if (roll < 0.55) action = { type: 'wait' };
    else action = randomAction(r);
    if (action?.type === 'menu' && ['sys', 'options'].includes(action.id)) action = { type: 'wait' };
    const where = `level ${depth} turn ${seen.turns} ${JSON.stringify(action)}`;
    try {
      act(g, action);
    } catch (e) {
      assert.fail(`${where} threw: ${e.stack}`);
    }
    seen.actions++;
    if (g.menu?.id === 'sys') g.menu = null;
    if (g.over) {
      seen.turns += level().clock - clock;
      g = newGame({ seed: depth * 17 + seed + seen.games++ });
      clock = 0;
      startIn(segment);
      continue;
    }
    seen.turns += level().clock - clock;
    clock = level().clock;
    if (g.depth !== depth) {
      if (g.depth === 0) seen.deaths++;
      startIn(segment);
      continue;
    }
    seen.rooms.add(g.room);
    const here = currentRoom(g);
    const t = here.t[idx(g.x, g.y)];
    assert.ok(KINDS.terrain[t]?.walk, `${where}: you on ${t}`);
    assert.ok(g.hp >= 0 && g.hp <= g.maxHp + 10, `${where}: hp ${g.hp}`);
    for (const room of level().rooms) {
      for (const a of animalsIn(room)) {
        seen.kinds.add(a.kind);
        assert.ok(Number.isInteger(a.x) && Number.isInteger(a.y) && a.x > 0 && a.y > 0 && a.x < S - 1 && a.y < S - 1, `${where}: ${a.kind} at ${a.x},${a.y}`);
        assert.ok(Number.isFinite(a.hp), `${where}: ${a.kind} hp ${a.hp}`);
        if (a.sys?.animals?.below) continue;
        const k = KINDS.terrain[room.t[idx(a.x, a.y)]];
        assert.ok(k && (k.creature ?? k.walk), `${where}: ${a.kind} on ${room.t[idx(a.x, a.y)]}`);
      }
    }
  }
  assert.ok(seen.turns >= turns, `level ${depth}: ${seen.turns} turns played in ${seen.actions} actions`);
  return seen;
}
