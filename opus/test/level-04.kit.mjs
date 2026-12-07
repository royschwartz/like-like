// Shared by the tests of levels 4, 5 and 6 (the level agent's own; not a test file itself): what a
// room holds, the economy of a level as spec/opus-levels.md 4.1 and 4.2 count it, the ways down
// taken as you take them, every room joined, and a long run of random play on one level.

import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { KINDS } from '../src/core/hooks.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { goToLevel } from '../src/core/ways.js';
import { terrainKind, DIRS, STEP, OPP } from '../src/core/world.js';
import { abilityIds } from '../src/core/abilities.js';
import { foodOf, mealsIn } from '../src/sys/life/api.js';
import { pointsOf } from '../src/sys/animals/api.js';
import { makeRng, float, int, pick } from '../src/rng.js';
import { randomAction, idx, S } from './helpers.mjs';

const PICK_UP = TEXT.items.log.pickUp('\u0000').split('\u0000')[0];
export const PLACES = ['nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'];
export const game = (seed = 1) => {
  const g = newGame({ seed });
  g.event = null;
  return g;
};
export const roomOf = (g, depth, place) => g.levels[depth].places[PLACES.indexOf(place)];

// Everything a room holds that a player can find, each with where it is: on the ground (buried or
// not), on the bottom of deep water, inside a fixture, inside a container or with the dead.
export function holdings(room) {
  const out = [];
  const walk = (it, where) => {
    out.push({ ...it, where });
    for (const t of it.inside ?? []) walk({ ...t, x: it.x, y: it.y }, 'inside');
  };
  for (const it of room.loose ?? []) walk(it, it.hidden ? 'buried' : 'ground');
  for (const it of room.sys?.environment?.sunk ?? []) walk(it, 'sunk');
  for (const fx of Object.values(room.fx ?? {})) for (const it of fx.items ?? []) walk({ ...it, x: fx.x, y: fx.y }, fx.kind);
  for (const c of room.corpses ?? []) for (const it of c.items ?? []) walk({ ...it, x: c.x, y: c.y }, 'corpse');
  return out;
}
export const thingAt = (room, key, x, y) => holdings(room).find((it) => it.key === key && it.x === x && it.y === y) ?? null;
export const fxAt = (room, x, y) => room.fx?.[y * S + x] ?? null;
export const animalAt = (room, kind, x, y) => (room.animals ?? []).find((a) => a.kind === kind && a.x === x && a.y === y) ?? null;
export const stockOf = (room, kind) => (room.stocks ?? []).find((s) => s.kind === kind) ?? null;
export const remainsAt = (room, x, y) => (room.corpses ?? []).some((c) => c.bones && c.x === x && c.y === y);
export const terrainAt = (room, x, y) => room.t[y * S + x];

// Check a room against a list of what the design puts there.
export function checkRoom(g, depth, place, want) {
  const room = roomOf(g, depth, place);
  const where = `level ${depth} ${place}`;
  assert.equal(room.kind, want.kind, `${where}: its kind`);
  for (const [kind, x, y, state = {}] of want.animals ?? []) {
    const a = animalAt(room, kind, x, y);
    assert.ok(a, `${where}: a ${kind} at ${x}, ${y}`);
    if ('asleep' in state) assert.equal(a.asleep, state.asleep, `${where}: the ${kind} at ${x}, ${y} asleep`);
    if (state.hidden) assert.ok(a.sys?.animals?.hidden, `${where}: the ${kind} at ${x}, ${y} hidden`);
  }
  if (want.bodies != null) assert.equal(room.animals.length, want.bodies, `${where}: ${want.bodies} animals`);
  for (const [key, x, y, fields = {}] of want.things ?? []) {
    const it = thingAt(room, key, x, y);
    assert.ok(it, `${where}: a ${key} at ${x}, ${y}`);
    for (const [k, v] of Object.entries(fields)) assert.deepEqual(it[k], v, `${where}: the ${key} at ${x}, ${y}: ${k}`);
  }
  for (const [kind, x, y, fields = {}] of want.fx ?? []) {
    const fx = fxAt(room, x, y);
    assert.equal(fx?.kind, kind, `${where}: a ${kind} at ${x}, ${y}`);
    for (const [k, v] of Object.entries(fields)) assert.deepEqual(fx[k], v, `${where}: the ${kind}'s ${k}`);
  }
  for (const [x, y] of want.remains ?? []) assert.ok(remainsAt(room, x, y), `${where}: remains at ${x}, ${y}`);
  for (const kind of want.stocks ?? []) assert.ok(stockOf(room, kind)?.now > 0, `${where}: ${kind} there`);
  for (const [t, x, y] of want.ground ?? []) assert.equal(terrainAt(room, x, y), t, `${where}: ${t} at ${x}, ${y}`);
  if (want.empty) {
    assert.equal(room.animals.length, 0, `${where}: no animal`);
    assert.equal(holdings(room).length, 0, `${where}: no thing`);
  }
  return room;
}

// ---- the economy (opus-levels 4.1, 4.2) -----------------------------------------------------------

const LADDERS = ['woodenLadder', 'ropeLadder', 'aluminiumLadder'];
const MACHINES = ['refrigerator', 'squeezer', 'healingMachine', 'computer'];
const BOOKS = ['pamphlet', 'book', 'largeBook'];
export function economy(level) {
  const all = level.rooms.flatMap((r) => holdings(r).map((it) => ({ ...it, room: r })));
  const fxs = level.rooms.flatMap((r) => Object.values(r.fx ?? {}).map((f) => ({ ...f, room: r })));
  const count = (key) => all.filter((it) => it.key === key).length;
  return {
    meals: all.reduce((n, it) => n + (foodOf(it.key)?.ready ? mealsIn(it) : 0), 0),
    batteries: [
      ...fxs.filter((f) => f.battery).map((f) => `${f.kind} ${f.battery.charges}`),
      ...all.filter((it) => it.key === 'battery').map((it) => `loose ${it.charges ?? 8}`),
    ].sort(),
    ropes: count('rope'),
    hanging: level.rooms.filter((r) => r.hole?.rope === 'down').map((r) => ({ yards: r.hole.tiedTo?.yards, ruin: r.hole.tiedTo?.ruin })),
    ladders: LADDERS.reduce((n, k) => n + count(k), 0),
    hooks: count('hook'),
    dynamite: count('dynamite'),
    crystals: fxs.filter((f) => f.kind === 'crystal').map((f) => f.size).sort(),
    machines: fxs.filter((f) => MACHINES.includes(f.kind)).map((f) => f.kind).sort(),
    beds: fxs.filter((f) => f.kind === 'bed').length,
    keys: count('steelKey'),
    books: BOOKS.reduce((n, k) => n + count(k), 0),
  };
}

// The animals of a level: bodies, kinds, whole (in points).
export function census(level) {
  const all = level.rooms.flatMap((r) => r.animals ?? []);
  return { bodies: all.length, kinds: new Set(all.map((a) => a.kind)).size, whole: all.reduce((n, a) => n + pointsOf(a), 0) };
}

// ---- walking a level: every room joined ----------------------------------------------------------

// The squares of a level you can stand on, walking as you do, every gap counted open (a door, bars,
// rubble, a wall of fire, a lock: each a thing to deal with, never a wall), water swum.
const gapLike = (t) => {
  const k = terrainKind(t);
  return !!k.passage || ['golddoor', 'opendoor', 'shutDoor', 'bars', 'rubbleGap', 'thornGap', 'floodedGap', 'fireGap', 'lockedDoor'].includes(t);
};
const standOn = (t) => {
  const k = terrainKind(t);
  return k.walk && !k.bump && !k.passage;
};
export function walkLevel(level, from) {
  const seen = {};
  for (const r of level.rooms) seen[r.id] = new Array(S * S).fill(false);
  const queue = [[from.place, from.x, from.y]];
  seen[from.place][idx(from.x, from.y)] = true;
  for (let q = 0; q < queue.length; q++) {
    const [p, x, y] = queue[q];
    const room = level.places[p];
    for (const d of DIRS) {
      let [nr, nx, ny] = [p, x + STEP[d][0], y + STEP[d][1]];
      if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
      const t = room.t[idx(nx, ny)];
      if (gapLike(t)) {
        if (room.nb[d] == null) continue;
        nr = room.nb[d];
        [nx, ny] = ARRIVE[OPP[d]];
      } else if (!standOn(t)) continue;
      if (seen[nr][idx(nx, ny)]) continue;
      seen[nr][idx(nx, ny)] = true;
      queue.push([nr, nx, ny]);
    }
  }
  return seen;
}
// The square just inside a room's gap on side d.
const ARRIVE = { n: [3, 1], e: [5, 3], s: [3, 5], w: [1, 3] };

// Is (x, y) of place p reached, standing on it or beside it (straight)?
export function reached(seen, p, x, y) {
  if (seen[p][idx(x, y)]) return true;
  return [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => {
    const [a, b] = [x + dx, y + dy];
    return a >= 0 && b >= 0 && a < S && b < S && seen[p][idx(a, b)];
  });
}

// Every room of a level joined: from the square inside each of its passages, and from each
// arrival, every room, every way down and up and every fixture is reached.
export function checkJoined(level, arrivals) {
  const starts = [...arrivals];
  for (const room of level.rooms) for (const d of DIRS) if (room.nb[d] != null) starts.push({ place: room.id, x: ARRIVE[d][0], y: ARRIVE[d][1] });
  const targets = [];
  for (const room of level.rooms) {
    room.t.forEach((t, i) => {
      const [x, y] = [i % S, Math.floor(i / S)];
      const k = terrainKind(t);
      if (k.fixture || ['hole', 'hatch', 'abyss', 'slope', 'stairs', 'upstairs', 'rope', 'crystal'].includes(t)) targets.push({ place: room.id, x, y, t });
    });
  }
  for (const s of starts) {
    const seen = walkLevel(level, s);
    for (const room of level.rooms) assert.ok(seen[room.id].some(Boolean), `level ${level.depth}: ${PLACES[room.id]} from ${PLACES[s.place]} (${s.x}, ${s.y})`);
    for (const t of targets) assert.ok(reached(seen, t.place, t.x, t.y) || (t.t === 'abyss' && targets.some((o) => o.t === 'abyss' && o.place === t.place && reached(seen, o.place, o.x, o.y))), `level ${level.depth}: the ${t.t} at ${PLACES[t.place]} (${t.x}, ${t.y}) from ${PLACES[s.place]} (${s.x}, ${s.y})`);
  }
  return targets.length;
}

// ---- the ways ------------------------------------------------------------------------------------

const DIR_OF = (dx, dy) => DIRS.find((d) => STEP[d][0] === dx && STEP[d][1] === dy);
const keep = (g) => {
  g.hp = g.maxHp;
  g.energy = 8;
  g.love = Math.max(g.love, 10);
  if (g.body) g.body.belly = 2;
};
// Down the stairs at (x, y) of a place: where you come out below.
export function downStairs(g, depth, place, x, y) {
  const p = PLACES.indexOf(place);
  const s = g.levels[depth].stairs.find((st) => st.place === p && st.x === x && st.y === y && st.way === 'down');
  assert.ok(s, `level ${depth} ${place}: stairs down at ${x}, ${y}`);
  goToLevel(g, depth, p, x - STEP[s.side][0], y - STEP[s.side][1]);
  keep(g);
  act(g, { type: 'move', dir: s.side });
  return [g.depth, PLACES[g.room], g.x, g.y];
}
// Into a hole (or a hatch, or the abyss) from beside it, then over: where you land below.
export function downHole(g, depth, place, x, y, from) {
  const p = PLACES.indexOf(place);
  goToLevel(g, depth, p, from[0], from[1]);
  keep(g);
  const dir = DIR_OF(x - from[0], y - from[1]);
  act(g, { type: 'move', dir });
  if (g.event?.id !== 'hole') act(g, { type: 'move', dir }); // a hatch lifted, then into the hole
  assert.equal(g.event?.id, 'hole', `level ${depth} ${place}: the hole's page`);
  const opts = view(g).event.options;
  const down = opts.findIndex((o) => o.label === TEXT.hole.jump || o.label === TEXT.hole.climb);
  assert.ok(down >= 0, `level ${depth} ${place}: a way over`);
  keep(g);
  act(g, { type: 'choose', index: down });
  return [g.depth, PLACES[g.room], g.x, g.y];
}
// Into the slope from beside it: where you come out.
export function downSlope(g, depth, place, x, y, from) {
  goToLevel(g, depth, PLACES.indexOf(place), from[0], from[1]);
  keep(g);
  act(g, { type: 'move', dir: DIR_OF(x - from[0], y - from[1]) });
  return [g.depth, PLACES[g.room], g.x, g.y];
}

// ---- a long run of random play on one level ------------------------------------------------------

// About `turns` turns of random play on level `depth`, starting in a room of it: kept alive and fed,
// put back on the level if a way or a death took you off it. Nothing throws, you stand where you
// may, every animal of the level stands on its room's grid where its kind may, and no action says
// more than two lines.
export function longRun(depth, seed, turns = 3000, { kit = [] } = {}) {
  const g = game(depth * 1000 + seed);
  const r = makeRng(depth * 77 + seed);
  const level = g.levels[depth];
  const start = () => {
    const rooms = level.rooms.filter((room) => openSquares(room).length);
    const room = pick(r, rooms);
    const [x, y] = pick(r, openSquares(room));
    goToLevel(g, depth, room.id, x, y);
    g.event = null;
    g.menu = null;
  };
  start();
  g.items = kit.map((it) => ({ ...it }));
  const from = g.turn;
  let actions = 0;
  let moved = 0;
  while (g.turn - from < turns && actions < turns * 4) {
    keep(g);
    if (g.over) break;
    if (g.depth !== depth) {
      start();
      moved++;
    }
    const v = view(g);
    let action;
    const roll = float(r);
    if (v.event && v.event.options.length && roll < 0.5) action = { type: 'choose', index: int(r, 0, v.event.options.length - 1) };
    else if (!v.event && roll < 0.25) {
      const ids = abilityIds(g);
      action = ids.length ? { type: 'ability', id: pick(r, ids) } : { type: 'wait' };
    } else if (roll < 0.35) action = { type: 'wait' };
    else action = randomAction(r);
    // never the settings (restart would make a new game under the run)
    if (action?.type === 'menu' && ['sys', 'options'].includes(action.id)) action = { type: 'wait' };
    if (g.menu?.id === 'sys' || v.event?.id === 'options') action = { type: 'back' };
    const fromLog = g.nextLogId;
    const where = `level ${depth} seed ${seed} turn ${g.turn - from} ${JSON.stringify(action)}`;
    try {
      act(g, action);
    } catch (e) {
      assert.fail(`${where} threw: ${e.stack}`);
    }
    actions++;
    const said = g.log.filter((l) => l.id >= fromLog);
    const gained = said.some((l) => l.text === TEXT.life.inspect.purple.gained);
    // (a pile of clothing picked up says a line a piece: the items' pickUp, NOTES.md Level 6's
    // placer problems; a pile of three is level 6's design)
    const pile = said.filter((l) => l.text.startsWith(PICK_UP)).length > CONFIG.saysAtMost;
    assert.ok(gained || pile || said.length <= CONFIG.saysAtMost, `${where} said ${said.length}: ${said.map((l) => l.text).join(' | ')}`);
    if (g.depth === depth) {
      const here = currentRoom(g);
      assert.ok(terrainKind(here.t[idx(g.x, g.y)]).walk || g.over, `${where}: you on ${here.t[idx(g.x, g.y)]}`);
    }
    for (const room of level.rooms) {
      for (const a of room.animals ?? []) {
        assert.ok(Number.isInteger(a.x) && Number.isInteger(a.y) && a.x >= 0 && a.y >= 0 && a.x < S && a.y < S, `${where}: ${a.kind} at ${a.x}, ${a.y}`);
        assert.ok(Number.isFinite(a.hp), `${where}: ${a.kind} hp ${a.hp}`);
        if (a.sys?.animals?.below) continue;
        const k = KINDS.terrain[room.t[idx(a.x, a.y)]];
        assert.ok(k && (k.creature ?? k.walk), `${where}: ${a.kind} on ${room.t[idx(a.x, a.y)]}`);
      }
    }
  }
  return { g, turns: g.turn - from, actions, moved };
}
function openSquares(room) {
  const out = [];
  room.t.forEach((t, i) => {
    const k = KINDS.terrain[t] ?? {};
    const [x, y] = [i % S, Math.floor(i / S)];
    if (x < 1 || y < 1 || x > S - 2 || y > S - 2) return;
    if (k.walk && !k.bump && !k.passage && !k.fixture && !/deep|running|burning|strong|foul|hot|cold|black/i.test(t)) out.push([x, y]);
  });
  return out;
}
