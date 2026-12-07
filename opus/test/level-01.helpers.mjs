// Shared by the level agents' tests of levels 1, 2 and 3 (not a test file itself): what lies on a
// level, its economy, its connections, the ways down and up, and a long run of play on it.

import assert from 'node:assert/strict';
import { makeRng, float, pick } from '../src/rng.js';
import { act, view } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { terrainKind, DIRS, STEP, OPP } from '../src/core/world.js';
import { PLACES } from '../src/levels/load.js';
import { animalsIn, animalsOf, pointsOf } from '../src/sys/animals/api.js';
import { randomAction, logLines, idx, S } from './helpers.mjs';

export const place = (name) => PLACES.indexOf(name);
export const roomAt = (level, name) => level.places[place(name)];
export const at = (room, x, y) => room.t[y * S + x];

// Everything a level holds as things, with where each is: on the ground (and inside what lies
// there), in a fixture (and inside what is in it), in a corpse, inside an animal.
export function thingsOn(level) {
  const out = [];
  const walk = (list, where) => {
    for (const it of list ?? []) {
      out.push({ ...it, where });
      walk(it.inside, { ...where, inside: it.key });
    }
  };
  for (const room of level.rooms) {
    walk(room.loose, { room: room.id, ground: true });
    for (const fx of Object.values(room.fx ?? {})) walk(fx.items, { room: room.id, fixture: fx.kind, x: fx.x, y: fx.y });
    for (const c of room.corpses ?? []) walk(c.items, { room: room.id, corpse: true });
    for (const a of animalsIn(room)) walk(a.carries, { room: room.id, animal: a.kind });
  }
  return out;
}
export const countOf = (level, key) => thingsOn(level).filter((it) => it.key === key).length;
export const fixturesOf = (level, kind) => level.rooms.flatMap((room) => Object.values(room.fx ?? {}).filter((fx) => fx.kind === kind).map((fx) => ({ room, fx })));

// Can you get from (x, y) of place p to every square of the level, walking as you do, with every
// passage passable (a door opened, bars raised from their side, a flooded gap dived, a choked gap
// cleared, the golden door unlocked)? Returns the squares reached, by place.
export function reachedFrom(level, p, x, y) {
  const seen = {};
  for (const room of level.rooms) seen[room.id] = new Array(S * S).fill(false);
  seen[p][idx(x, y)] = true;
  const queue = [[p, x, y]];
  const arrival = { n: [3, S - 2], s: [3, 1], e: [1, 3], w: [S - 2, 3] }; // just inside the next room, by the way you go
  for (let q = 0; q < queue.length; q++) {
    const [r, cx, cy] = queue[q];
    const room = level.places[r];
    for (const d of DIRS) {
      let [nr, nx, ny] = [r, cx + STEP[d][0], cy + STEP[d][1]];
      if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
      const t = at(room, nx, ny);
      const k = terrainKind(t);
      const gap = k.passage || t === 'golddoor' || t === 'lockedDoor';
      if (gap) {
        if (room.nb[d] == null) continue;
        nr = room.nb[d];
        [nx, ny] = arrival[d];
      } else if (!k.walk || k.bump) continue;
      if (seen[nr][idx(nx, ny)]) continue;
      seen[nr][idx(nx, ny)] = true;
      queue.push([nr, nx, ny]);
    }
  }
  return seen;
}
// Is a square reached, or one straight beside it (a fixture, a hole, stairs)?
export const besideReached = (seen, p, x, y) => [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => {
  const [nx, ny] = [x + dx, y + dy];
  return nx >= 0 && ny >= 0 && nx < S && ny < S && seen[p][idx(nx, ny)];
});

// Every room's passages, each the square just inside it: [{ room, d, x, y }].
export function passagesIn(level) {
  const inside = { n: [3, 1], s: [3, S - 2], e: [S - 2, 3], w: [1, 3] };
  return level.rooms.flatMap((room) => DIRS.filter((d) => room.nb[d] != null).map((d) => ({ room, d, x: inside[d][0], y: inside[d][1] })));
}
// Every way and fixture of a level: holes, stairs, fixtures by square.
export function waysAndFixtures(level) {
  const out = [];
  for (const room of level.rooms) {
    room.t.forEach((t, i) => {
      const k = KINDS.terrain[t] ?? {};
      if (k.fixture || t === 'hole' || t === 'hatch' || t === 'stairs' || t === 'upstairs') out.push({ room, t, x: i % S, y: Math.floor(i / S) });
    });
  }
  return out;
}

// From each passage of each room, every way and every fixture of the level is reached.
export function assertConnected(level) {
  const targets = waysAndFixtures(level);
  for (const from of passagesIn(level)) {
    const seen = reachedFrom(level, from.room.id, from.x, from.y);
    for (const t of targets) {
      assert.ok(besideReached(seen, t.room.id, t.x, t.y), `level ${level.depth}: from ${PLACES[from.room.id]}'s ${from.d} passage to the ${t.t} at ${PLACES[t.room.id]} (${t.x}, ${t.y})`);
    }
  }
}

// Walk into a hole from the square you come out on beside it, and take the way down (jump, or climb
// down a hanging rope); a hatch is lifted first.
export function downHole(g, depth, p, TEXT) {
  const room = g.levels[depth].places[p];
  const { hole } = room;
  goToLevel(g, depth, p, hole.out.x, hole.out.y);
  g.event = null;
  const dir = DIRS.find((d) => hole.out.x + STEP[d][0] === hole.x && hole.out.y + STEP[d][1] === hole.y);
  if (at(room, hole.x, hole.y) === 'hatch') act(g, { type: 'move', dir }); // lifted, it is a hole
  g.event = null;
  act(g, { type: 'move', dir });
  assert.equal(g.event?.id, 'hole', `level ${depth} ${PLACES[p]}: the hole's page`);
  const down = view(g).event.options.findIndex((o) => o.label === TEXT.hole.jump || o.label === TEXT.hole.climb);
  assert.ok(down >= 0, 'a way down on its page');
  act(g, { type: 'choose', index: down });
}

// A long run of play on one level: random moves and waits, with the random actions the fuzz uses
// mixed in, until the level's own clock has run `turns` turns. You are kept alive, fed and on the
// level; every action is checked: nothing throws, two lines an action at most, every animal on
// ground it may stand on, every room within its points.
export function longRun(g, depth, start, turns = 3000, seed = depth) {
  const r = makeRng(seed * 101 + 7);
  const keep = () => {
    g.hp = g.maxHp;
    g.energy = 8;
    if (g.body) {
      g.body.belly = 1;
      g.body.vigour = 0;
      g.body.collapsed = null;
      g.body.injuries = {};
      g.body.pale = 0;
    }
    g.love = Math.max(g.love, 5);
    g.wokeAt = g.turn;
  };
  goToLevel(g, depth, start.place, start.x, start.y);
  g.event = null;
  keep();
  const level = g.levels[depth];
  const clock0 = level.clock;
  let actions = 0;
  while (level.clock - clock0 < turns && actions < turns * 6) {
    actions++;
    if (g.over) break;
    const roll = float(r);
    let action = g.event || g.menu ? (roll < 0.5 ? { type: 'back' } : randomAction(r))
      : roll < 0.6 ? { type: 'move', dir: pick(r, ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']) }
        : roll < 0.75 ? { type: 'wait' } : randomAction(r);
    // never the settings (a restart would make the dungeon anew)
    if (action?.type === 'menu' && (action.id === 'sys' || action.id === 'options')) action = { type: 'wait' };
    if (g.menu?.id === 'sys' || g.event?.id === 'options') action = { type: 'back' };
    const from = g.nextLogId;
    const ev = act(g, action);
    assert.ok(Array.isArray(ev));
    const said = g.log.filter((l) => l.id >= from);
    const wrapped = said.reduce((n, l) => n + logLines(l.text), 0);
    assert.ok(said.length <= CONFIG.saysAtMost && wrapped <= CONFIG.saysAtMost + 1, `level ${depth}: ${JSON.stringify(action)} said ${said.map((l) => l.text).join(' | ')}`);
    for (const room of g.level.rooms) {
      let points = 0;
      for (const a of animalsIn(room)) {
        const t = room.t[idx(a.x, a.y)];
        const k = KINDS.terrain[t];
        assert.ok(t === 'floor' || t === 'grass' || !!k?.ground || !!k?.env?.water, `level ${g.depth}: a ${a.kind} on ${t}`);
        assert.equal(a.room, room.id);
        points += pointsOf(a);
      }
      assert.ok(points <= CONFIG.animals.roomPoints, `level ${g.depth} ${PLACES[room.id]}: ${points} points`);
    }
    keep();
    if (g.depth !== depth) {
      goToLevel(g, depth, start.place, start.x, start.y);
      g.event = null;
    }
  }
  assert.equal(g.levels[depth], level, 'the same dungeon throughout');
  assert.ok(level.clock - clock0 >= turns, `level ${depth}: ${level.clock - clock0} turns played`);
  return animalsOf(level);
}

export { OPP };
