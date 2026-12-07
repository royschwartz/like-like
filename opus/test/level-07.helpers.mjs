// Shared by the tests of levels 7, 8 and 9 (not a test file itself): reading a level as the game
// makes it, counting its economy as spec/opus-levels.md 4.1 and 4.2 count it, walking it, and
// playing it for a long while.

import assert from 'node:assert/strict';
import { newGame, act, currentRoom } from '../src/game.js';
import { KINDS } from '../src/core/hooks.js';
import { buildDungeon, levelDistances, PLACES, SIZE } from '../src/levels/load.js';
import { goToLevel, jumpDown, descend, ascend, climbRope } from '../src/core/ways.js';
import { setTerrain } from '../src/core/world.js';
import { animalsIn, animalsOf, pointsOf, roomPoints } from '../src/sys/animals/api.js';
import { foodOf, mealsIn } from '../src/sys/life/api.js';
import { WAYS } from '../src/levels/plan.js';
import { makeRng, float, int, pick } from '../src/rng.js';
import { abilityIds } from '../src/core/abilities.js';
import { isBook } from '../src/sys/magic/api.js';
import { plantsIn, material } from '../src/sys/matter/api.js';

export const S = SIZE;
export const P = Object.fromEntries(PLACES.map((p, i) => [p, i]));
export const at = (room, x, y) => room.t[y * S + x];

// A game, and the level of that depth as it begins (every system's levelBuilt run).
export function levelOf(depth, seed = 1) {
  const g = newGame({ seed });
  return { g, level: g.levels[depth] };
}
export const roomOf = (level, place) => level.places[P[place]];

// What lies on the ground of a room at a square (keys), and what is in the fixture on a square.
export const looseAt = (room, x, y) => room.loose.filter((it) => it.x === x && it.y === y);
export const thingAt = (room, key, x, y) => room.loose.find((it) => it.key === key && it.x === x && it.y === y) ?? null;
export const fxItems = (room, x, y) => (room.fx[y * S + x]?.items ?? []).map((it) => it.key);
export const animalAt = (room, kind, x, y) => animalsIn(room).find((a) => a.kind === kind && a.x === x && a.y === y) ?? null;
export const kindsIn = (room) => animalsIn(room).map((a) => a.kind).sort();

// Every thing of a level, wherever it lies: on the ground, in a fixture, inside another thing,
// sunk, hanging in a hole; inside an animal too (what it carries).
export function allThings(level) {
  const out = [];
  const take = (it, where) => {
    out.push({ ...it, where });
    for (const inner of it.inside ?? []) take(inner, `${where} inside ${it.key}`);
  };
  for (const room of level.rooms) {
    for (const it of room.loose) take(it, `${PLACES[room.id]} ground`);
    for (const it of room.sys?.environment?.sunk ?? []) take(it, `${PLACES[room.id]} sunk`);
    for (const fx of Object.values(room.fx)) for (const it of fx.items ?? []) take(it, `${PLACES[room.id]} ${fx.kind}`);
    for (const a of animalsIn(room)) for (const it of a.carries ?? []) take(it, `${PLACES[room.id]} ${a.kind}`);
  }
  return out;
}
export const countOf = (level, key) => allThings(level).filter((it) => it.key === key).length;

// The economy of a level as opus-levels 4.1 counts it: food (every meal, ready-made or not, in
// containers too), batteries and their charges (loose or in a machine), rope (carried things and
// the short pieces hanging), ladders, hooks, dynamite, crystals and their love, machines, beds, keys;
// and since wave B the books (magic's), the plants and stones (matter's), and the lords' places
// pinned in its rooms (`lords.place`, by room: [place, lord, x, y]).
const LOVE = { small: 1, plain: 3, great: 6 };
export function economy(level) {
  const things = allThings(level);
  const fxs = level.rooms.flatMap((r) => Object.values(r.fx));
  const batteries = [
    ...things.filter((it) => it.key === 'battery').map((it) => it.charges ?? 8),
    ...fxs.filter((f) => f.battery).map((f) => f.battery.charges),
  ];
  return {
    meals: things.reduce((n, it) => n + (foodOf(it.key) ? mealsIn(it) : 0), 0),
    batteries: batteries.length,
    charges: batteries.reduce((a, b) => a + b, 0),
    ropes: things.filter((it) => it.key === 'rope').length,
    hanging: level.rooms.filter((r) => r.hole?.rope === 'down' && !r.hole.tiedTo?.fixed).map((r) => ({ place: PLACES[r.id], ...r.hole.tiedTo })),
    ladders: things.filter((it) => /ladder$/i.test(it.key)).map((it) => it.key).sort(),
    hooks: countOf(level, 'hook'),
    dynamite: countOf(level, 'dynamite'),
    crystals: fxs.filter((f) => f.kind === 'crystal').map((f) => f.size).sort(),
    crystalLove: fxs.filter((f) => f.kind === 'crystal').reduce((n, f) => n + LOVE[f.size], 0),
    machines: fxs.filter((f) => ['refrigerator', 'squeezer', 'healingMachine', 'computer'].includes(f.kind)).map((f) => f.kind).sort(),
    beds: fxs.filter((f) => f.kind === 'bed').length,
    keys: things.filter((it) => it.key === 'steelKey').map((it) => it.opens).sort(),
    locks: [
      ...level.passages.filter((p) => p.lock).map((p) => p.lock),
      ...fxs.filter((f) => f.locked).map((f) => f.locked),
    ].sort(),
    books: things.filter((it) => isBook(it)).map((it) => it.key).sort(),
    plants: level.rooms.flatMap((r) => plantsIn(r).map((p) => p.key)).sort(),
    stones: things.filter((it) => material(it.key)?.sort === 'stone').map((it) => it.key).sort(),
    lordPlaces: level.rooms.flatMap((r) => (r.sys?.lords?.places ?? []).map((p) => [PLACES[r.id], p.kind, p.x, p.y])),
  };
}
// Every plant of a level where it grows: [place, key, x, y].
export const plantsOf = (level) => level.rooms.flatMap((r) => plantsIn(r).map((p) => [PLACES[r.id], p.key, p.x, p.y]));

// Bodies, kinds and the whole in points of a level's animals; no room over its points.
export function life(level) {
  const all = animalsOf(level);
  for (const room of level.rooms) assert.ok(roomPoints(room) <= 6, `level ${level.depth} ${PLACES[room.id]}: ${roomPoints(room)} points of animals`);
  return {
    bodies: all.length,
    kinds: [...new Set(all.map((a) => a.kind))].sort(),
    whole: all.reduce((n, a) => n + pointsOf(a), 0),
  };
}

// ---- walking ------------------------------------------------------------------------------------

// The squares just inside each passage of a room: where you stand when you come in by it.
const INSIDE = { n: [3, 1], e: [5, 3], s: [3, 5], w: [1, 3] };
export function insidePassages(room) {
  return Object.entries(room.pass).filter(([, p]) => p).map(([d]) => INSIDE[d]);
}

// The level as its file makes it (every passage a gap), with these passages shut: [[place, side]].
function walled(depth, shut = []) {
  const level = buildDungeon()[depth];
  const GAP = { n: [3, 0], e: [6, 3], s: [3, 6], w: [0, 3] };
  const OPP = { n: 's', e: 'w', s: 'n', w: 'e' };
  for (const [place, side] of shut) {
    const room = roomOf(level, place);
    setTerrain(room, GAP[side][1] * S + GAP[side][0], 'wall');
    const other = level.places[room.nb[side]];
    setTerrain(other, GAP[OPP[side]][1] * S + GAP[OPP[side]][0], 'wall');
  }
  return level;
}

// Can you reach (x, y) of `place` from (fx, fy) of `from`, walking, through the passages not shut?
// A fixture, a hole or a crystal is reached when you can stand beside it, eight ways.
export function walkable(depth, from, fx, fy, place, x, y, shut = []) {
  const level = walled(depth, shut);
  const dist = levelDistances(level, { place: from, x: fx, y: fy })[P[place]];
  if (dist[y * S + x] >= 0) return true;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const [nx, ny] = [x + dx, y + dy];
    if (nx >= 0 && ny >= 0 && nx < S && ny < S && dist[ny * S + nx] >= 0) return true;
  }
  return false;
}

// Every way and fixture of a level: [place, x, y, what].
export function waysAndFixtures(depth) {
  const level = buildDungeon()[depth];
  const out = [];
  for (const room of level.rooms) {
    room.t.forEach((t, i) => {
      const [x, y] = [i % S, Math.floor(i / S)];
      if (KINDS.terrain[t]?.fixture || ['hole', 'hatch', 'stairs', 'upstairs', 'rope'].includes(t)) out.push([PLACES[room.id], x, y, t]);
    });
  }
  return out;
}

// From each passage of each room, every way and fixture of the level can be reached (every door
// open, as a key or a tool opens it).
export function assertConnected(depth) {
  const level = buildDungeon()[depth];
  const targets = waysAndFixtures(depth);
  for (const room of level.rooms) {
    for (const [fx, fy] of insidePassages(room)) {
      const dist = levelDistances(level, { place: room.id, x: fx, y: fy });
      for (const [place, x, y, what] of targets) {
        const d = dist[P[place]];
        let ok = d[y * S + x] >= 0;
        for (let dy = -1; dy <= 1 && !ok; dy++) for (let dx = -1; dx <= 1 && !ok; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx >= 0 && ny >= 0 && nx < S && ny < S && d[ny * S + nx] >= 0) ok = true;
        }
        assert.ok(ok, `level ${depth}: ${what} at ${place} (${x}, ${y}) from ${PLACES[room.id]} (${fx}, ${fy})`);
      }
    }
  }
}

// ---- the ways between levels --------------------------------------------------------------------

// Take way n of the plan (opus-levels 2.2) in a fresh game, from the square beside it; where you
// land: { depth, place, x, y }.
export function takeWay(n, seed = 7) {
  const w = WAYS.find((v) => v.n === n);
  const g = newGame({ seed });
  const ev = [];
  const room = g.levels[w.from].places[P[w.place]];
  if (w.kind === 'stairs') {
    const [x, y] = w.at;
    const side = x === 0 ? [1, y] : x === S - 1 ? [S - 2, y] : y === 0 ? [x, 1] : [x, S - 2];
    goToLevel(g, w.from, P[w.place], ...side);
    descend(g, ev, x, y);
  } else {
    goToLevel(g, w.from, P[w.place], room.hole.out.x, room.hole.out.y);
    jumpDown(g, ev, w.kind === 'root' || !!w.rope);
  }
  return { g, depth: g.depth, place: PLACES[g.room], x: g.x, y: g.y };
}
export { ascend, climbRope };

// ---- a long while on a level ----------------------------------------------------------------------

// Play `turns` turns of a level from (place, x, y): moves, waits, the abilities on offer, the
// wide button, looking and travelling, and the choices of the pages that open (never the options
// menu, whose restart would end the run); kept alive and on the level (brought back if a way took
// you off it), so the level lives its days under you. Nothing may throw. Returns what was done.
export function longRun(depth, place, x, y, turns = 3000, seed = 1) {
  const g = newGame({ seed: depth * 1000 + seed });
  const r = makeRng(depth * 77 + seed);
  goToLevel(g, depth, P[place], x, y);
  const start = g.turn;
  const level = g.levels[depth];
  let actions = 0;
  let away = 0;
  const used = new Set();
  while (g.turn - start < turns && actions < turns * 4) {
    const roll = float(r);
    let action;
    if (g.event || g.menu || g.inv) {
      const id = g.event?.id ?? '';
      action = /options|menu|end|waking/.test(id) || g.menu || roll < 0.3 ? { type: 'back' } : { type: 'choose', index: int(r, 0, 3) };
    } else if (roll < 0.4) action = { type: 'move', dir: pick(r, ['n', 'e', 's', 'w']) };
    else if (roll < 0.72) action = { type: 'wait' };
    else if (roll < 0.84) {
      const ids = abilityIds(g).filter((id) => !/restart|sleep/.test(id));
      action = ids.length ? { type: 'ability', id: pick(r, ids) } : { type: 'wait' };
    } else if (roll < 0.9) action = { type: 'context' };
    else if (roll < 0.95) action = { type: 'observe', x: int(r, 0, S - 1), y: int(r, 0, S - 1) };
    else action = { type: 'travel', x: int(r, 1, S - 2), y: int(r, 1, S - 2) };
    if (action.type === 'ability') used.add(String(action.id).split(':')[0]);
    try {
      act(g, action);
    } catch (e) {
      assert.fail(`level ${depth} turn ${g.turn - start} ${JSON.stringify(action)} threw: ${e.stack}`);
    }
    actions++;
    // kept alive, fed and rested, so the run stays a run of this level
    g.hp = g.maxHp;
    g.energy = Math.max(g.energy, 4);
    if (g.body) g.body.belly = 1;
    if (g.depth !== depth || g.over) {
      away++;
      g.over = null;
      g.event = null;
      g.menu = null;
      goToLevel(g, depth, P[place], x, y);
    }
    assert.equal(g.levels[depth], level, `level ${depth}: the same game`);
    for (const room of level.rooms) {
      for (const a of animalsIn(room)) {
        assert.ok(Number.isInteger(a.x) && Number.isInteger(a.y) && a.x >= 0 && a.y >= 0 && a.x < S && a.y < S, `level ${depth}: ${a.kind} at ${a.x}, ${a.y}`);
        assert.ok(Number.isFinite(a.hp), `level ${depth}: ${a.kind} hp ${a.hp}`);
      }
    }
  }
  return { g, actions, away, used, turns: g.turn - start, room: currentRoom(g) };
}

export { pick };
