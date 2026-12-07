// Shared by the level agents' tests of levels 1, 2 and 3 (not a test file itself): what lies on a
// level, its economy, its connections, the ways down and up, and a long run of play on it.

import assert from 'node:assert/strict';
import { makeRng, float, pick } from '../src/rng.js';
import { act, view } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { KINDS } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { terrainKind, DIRS, STEP, OPP } from '../src/core/world.js';
import { PLACES } from '../src/levels/load.js';
import { animalsIn, animalsOf, pointsOf } from '../src/sys/animals/api.js';
import { waterAt } from '../src/sys/environment/api.js';
import { randomAction, logLines, idx, S } from './helpers.mjs';

export const place = (name) => PLACES.indexOf(name);
export const roomAt = (level, name) => level.places[place(name)];
export const at = (room, x, y) => room.t[y * S + x];

// Everything a level holds as things, with where each is: on the ground (and inside what lies
// there), sunk on the bottom of deep water, in a fixture (and inside what is in it), in a corpse,
// inside an animal.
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
    walk(room.sys?.environment?.sunk, { room: room.id, sunk: true });
    for (const fx of Object.values(room.fx ?? {})) walk(fx.items, { room: room.id, fixture: fx.kind, x: fx.x, y: fx.y });
    for (const c of room.corpses ?? []) walk(c.items, { room: room.id, corpse: true });
    for (const a of animalsIn(room)) walk(a.carries, { room: room.id, animal: a.kind });
  }
  return out;
}
export const countOf = (level, key) => thingsOn(level).filter((it) => it.key === key).length;
// What kind of thing: a book (magic's), a thing of matter (a stone, a special thing, something
// gathered), or one of part 07's (the rest; the golden key is the toad's).
export const isBook = (key) => !!KINDS.items[key]?.book;
export const isMatter = (key) => !!KINDS.materials?.[key];
export const booksOn = (level) => thingsOn(level).filter((it) => isBook(it.key));
export const matterOn = (level) => thingsOn(level).filter((it) => isMatter(it.key));
export const partSevenOn = (level) => thingsOn(level).filter((it) => !isBook(it.key) && !isMatter(it.key) && it.key !== 'key');
// The plants growing on a level (matter's records): [place name, key, x, y].
export const plantsOn = (level) => level.rooms.flatMap((room) => (room.sys?.matter?.plants ?? []).map((p) => [PLACES[room.id], p.key, p.x, p.y]));

// Part 02's rule for books (rule 12 and its placing): every pamphlet and first book within one room
// of a lit square (a lantern or glowing grass, in its room or a room beside it), and no two books of
// one school on a level.
export function assertBooksPlaced(level) {
  const books = booksOn(level);
  const lit = (room) => room.lanterns.length > 0 || Object.values(room.grassAt ?? {}).includes('glowing');
  for (const b of books) {
    const room = level.places[b.where.room];
    const body = KINDS.items[b.key].book.body;
    if (body === 'largeBook') continue;
    const near = [room, ...Object.values(room.nb).filter((n) => n != null).map((n) => level.places[n])];
    assert.ok(near.some(lit), `level ${level.depth}: ${b.key} in ${PLACES[room.id]} within a room of light`);
    assert.ok(!b.where.sunk && waterAt(room, idx(b.x ?? b.where.x, b.y ?? b.where.y)) === 'dry', `${b.key} never in water`);
  }
  const schools = books.map((b) => KINDS.items[b.key].book.school);
  assert.equal(new Set(schools).size, schools.length, `level ${level.depth}: no two books of one school`);
}

// No lord can reach a level of the upper band: none sleeps, stands, rests or is coming there, no
// lord's crossing is there, and none of their things (the great door, the computer, a crown's slot,
// a magic weapon) lies there.
export function assertNoLords(g, depth) {
  for (const L of g.lords ?? []) {
    assert.ok(KINDS.lords[L.kind].reach > depth, `${L.kind} cannot rise to level ${depth}`);
    assert.ok(L.depth !== depth && L.home.depth !== depth, `${L.kind} not on level ${depth}`);
    assert.ok(!L.coming || L.coming.depth !== depth, `${L.kind} not coming to level ${depth}`);
  }
  assert.ok(!(depth in CONFIG.lords.crossings), `no crossing of the Guide's on level ${depth}`);
  const level = g.levels[depth];
  for (const room of level.rooms) {
    assert.ok(!room.t.some((t) => /greatDoor|computer/.test(t)), `level ${depth}: no great door or computer`);
    assert.ok(!room.sys?.lords?.places?.length, `level ${depth}: no place pinned for a lord`);
  }
  assert.ok(!thingsOn(level).some((it) => KINDS.items[it.key]?.magic), `level ${depth}: no magic weapon`);
}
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
    // his two lines of the worm ground run past two rows, as built (an ability gained, as levels.fuzz)
    const gained = said.some((l) => l.text === TEXT.life.inspect.purple.gained || l.text.startsWith('gained new ability'));
    assert.ok(gained || (said.length <= CONFIG.saysAtMost && wrapped <= CONFIG.saysAtMost + 1), `level ${depth}: ${JSON.stringify(action)} said ${said.map((l) => l.text).join(' | ')}`);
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
