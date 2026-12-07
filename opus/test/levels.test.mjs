// The levels (ARCHITECTURE.md 4.1, 4.2; F2): every level file against the format and the plan, and
// the block as a whole: levels lie exactly over one another, every way down lands on open ground in
// the room below, stairs pair a level apart, and every level is one piece from wherever you arrive.
// Then level 1 played from where you land to the stairs, and every level walked down to 12 and back
// up by the stairs and a hanging rope.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view, currentRoom } from '../src/game.js';
import { LEVELS } from '../src/levels/index.js';
import { buildDungeon, buildLevel, levelDistances, reaches, meaningOf, putType, PLACES, SIZE } from '../src/levels/load.js';
import { BLOCK, WAYS, BUILT_WAYS, TENDENCIES, LORDS, WEAPONS } from '../src/levels/plan.js';
import { KINDS, LEGEND, PLACERS } from '../src/core/hooks.js';
import { terrainKind, DIRS, STEP, OPP, ringSide } from '../src/core/world.js';
import { goToLevel } from '../src/core/ways.js';
import { animalsIn } from '../src/sys/animals/api.js';
import { TEXT } from '../src/text.js';

const S = SIZE;
const at = (room, x, y) => room.t[y * S + x];
const onRing = (x, y) => x === 0 || y === 0 || x === S - 1 || y === S - 1;
const open = (t) => {
  const k = terrainKind(t);
  return k.walk && !k.bump && !k.passage;
};

test('there are thirteen level files, the chamber and twelve under it, each its own depth', () => {
  assert.equal(LEVELS.length, 13);
  LEVELS.forEach((file, d) => assert.equal(file.depth, d, `level-${d}`));
});

test('every level file: rooms of 7 rows of 7, every character in the legend, every placement of a known type and kind', () => {
  for (const file of LEVELS) {
    for (const [name, spec] of Object.entries(file.rooms)) {
      const where = `level ${file.depth} ${name}`;
      assert.ok(PLACES.includes(name), `${where}: a place`);
      assert.equal(spec.map.length, S, `${where}: ${S} rows`);
      spec.map.forEach((row, y) => {
        assert.equal([...row].length, S, `${where} row ${y}: ${S} squares`);
        [...row].forEach((c, x) => assert.ok(meaningOf(c, onRing(x, y)), `${where} (${x}, ${y}): "${c}" in the legend`));
      });
      assert.ok(KINDS.rooms[spec.kind], `${where}: room kind ${spec.kind}`);
      for (const put of spec.put ?? []) {
        const type = putType(put);
        assert.ok(type && PLACERS[type], `${where}: a placer for ${JSON.stringify(put)}`);
        if (type === 'animal') for (const k of [].concat(put.animal)) assert.ok(KINDS.creatures[k], `${where}: creature ${k}`); // a mixed group: each its kind (the merge of the levels)
        if (type === 'thing') assert.ok(KINDS.items[put.thing], `${where}: item ${put.thing}`);
      }
    }
    for (const t of file.tendency ?? []) assert.ok(KINDS.tendencies[t], `level ${file.depth}: tendency ${t}`);
  }
  // nothing about a level is drawn by chance: two builds are the same
  assert.deepEqual(JSON.stringify(buildDungeon()), JSON.stringify(buildDungeon()));
});

test('the ring: corners are wall; gaps only at a side\'s middle, a room beyond whose facing side is a gap; none on the dungeon\'s edge', () => {
  for (const level of buildDungeon()) {
    for (const room of level.rooms) {
      const where = `level ${level.depth} ${PLACES[room.id]}`;
      for (const [x, y] of [[0, 0], [S - 1, 0], [0, S - 1], [S - 1, S - 1]]) assert.ok(['wall', 'void'].includes(at(room, x, y)), `${where}: corner (${x}, ${y})`);
      room.t.forEach((t, i) => {
        const [x, y] = [i % S, Math.floor(i / S)];
        if (!terrainKind(t).passage && t !== 'golddoor') return;
        const side = ringSide(x, y);
        assert.ok(side && [3].includes(side === 'n' || side === 's' ? x : y), `${where}: a gap at a side's middle (${x}, ${y})`);
        const [nx, ny] = [room.gx + STEP[side][0], room.gy + STEP[side][1]];
        assert.ok(nx >= 0 && ny >= 0 && nx < 3 && ny < 3, `${where}: no gap on the dungeon's edge`);
        const other = level.places[ny * 3 + nx];
        assert.ok(other, `${where}: a room beyond the gap ${side}`);
        const [ox, oy] = [[3, 6], [0, 3], [3, 0], [6, 3]][DIRS.indexOf(side)];
        assert.equal(at(other, ox, oy), t, `${where}: the gap drawn the same in the room beyond`);
        assert.equal(room.pass[side], other.pass[OPP[side]], `${where}: one passage shared by the two`);
      });
    }
  }
});

test('walls round open ground: every square beside open ground is wall, a gap or a way; rock touches none', () => {
  for (const level of buildDungeon()) {
    for (const room of level.rooms) {
      room.t.forEach((t, i) => {
        const [x, y] = [i % S, Math.floor(i / S)];
        if (t !== 'void') return;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
          assert.ok(['wall', 'void'].includes(at(room, nx, ny)) || terrainKind(at(room, nx, ny)).solid, `level ${level.depth} ${PLACES[room.id]}: rock at (${x}, ${y}) touches open ground`);
        }
      });
      // the ring is closed: nothing open on it but gaps and ways
      room.t.forEach((t, i) => {
        const [x, y] = [i % S, Math.floor(i / S)];
        if (onRing(x, y)) assert.ok(!open(t), `level ${level.depth} ${PLACES[room.id]}: open ground on the ring (${x}, ${y})`);
      });
    }
  }
});

test('stairs: in the ring, not at a corner, open ground inside, walls either side; a level\'s stairs down pair with the stairs up below at the same place and square', () => {
  const levels = buildDungeon();
  for (const level of levels) {
    for (const s of level.stairs) {
      const room = level.places[s.place];
      const where = `level ${level.depth} ${PLACES[s.place]} (${s.x}, ${s.y})`;
      assert.ok(s.side, `${where}: in the ring, not at a corner`);
      assert.ok(open(at(room, s.x - STEP[s.side][0], s.y - STEP[s.side][1])), `${where}: open ground inside`);
      const along = s.side === 'n' || s.side === 's' ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]];
      for (const [dx, dy] of along) assert.ok(terrainKind(at(room, s.x + dx, s.y + dy)).solid, `${where}: wall beside`);
      const [nx, ny] = [room.gx + STEP[s.side][0], room.gy + STEP[s.side][1]];
      assert.ok(nx < 0 || ny < 0 || nx > 2 || ny > 2 || room.nb[s.side] === null, `${where}: no passage where the stairs are`);
      const other = levels[level.depth + (s.way === 'down' ? 1 : -1)];
      const pair = other?.stairs.find((o) => o.place === s.place && o.x === s.x && o.y === s.y);
      assert.ok(pair && pair.way !== s.way, `${where}: paired a level ${s.way}`);
    }
  }
  assert.equal(levels[0].stairs.length, 0, 'no stairs from the chamber');
  assert.ok(!levels[12].stairs.some((s) => s.way === 'down'), 'none down from level 12');
});

test('holes: one a room, inside the ring, a square beside to come out on; the same square of the level below is open ground in a room', () => {
  const levels = buildDungeon();
  for (const level of levels) {
    for (const room of level.rooms) {
      const h = room.hole;
      if (!h) continue;
      const where = `level ${level.depth} ${PLACES[room.id]} (${h.x}, ${h.y})`;
      assert.ok(!onRing(h.x, h.y), `${where}: inside the ring`);
      assert.ok(room.height?.[h.y * S + h.x] !== 'low', `${where}: not on a low square`);
      assert.ok(open(at(room, h.out.x, h.out.y)) && Math.max(Math.abs(h.out.x - h.x), Math.abs(h.out.y - h.y)) === 1, `${where}: a square beside it to come out on`);
      assert.deepEqual(h.below, { depth: level.depth + 1, room: room.id, x: h.x, y: h.y }, `${where}: over the same place and square`);
      const below = levels[level.depth + 1]?.places[room.id];
      assert.ok(below, `${where}: a room below`);
      const t = at(below, h.x, h.y);
      assert.ok(open(t) || t === 'rope', `${where}: lands on open ground (${t})`);
    }
  }
});

// Where you can arrive on a level: its own arrival, the squares under the holes above, the squares
// just inside its stairs, beside its ropes.
function arrivals(levels, d) {
  const out = [];
  const level = levels[d];
  if (level.arrive) out.push(level.arrive);
  for (const room of levels[d - 1]?.rooms ?? []) if (room.hole) out.push({ place: room.id, x: room.hole.x, y: room.hole.y });
  for (const s of level.stairs) out.push({ place: s.place, x: s.x - STEP[s.side][0], y: s.y - STEP[s.side][1] });
  return out;
}

test('every level is one piece: from every place you can arrive, every room and every way down can be reached (the golden door counted open)', () => {
  const levels = buildDungeon();
  // the throne room is shut behind the great door until the lords' part makes the door
  const shut = (room) => room.kind === 'throneRoom' && !KINDS.terrain.greatDoor;
  for (let d = 1; d <= 12; d++) {
    const level = levels[d];
    const from = arrivals(levels, d);
    assert.ok(from.length, `level ${d}: somewhere to arrive`);
    for (const a of from) {
      const dist = levelDistances(level, a);
      for (const room of level.rooms) {
        if (shut(room)) continue;
        assert.ok(dist[room.id].some((n) => n >= 0), `level ${d}: ${PLACES[room.id]} reached from ${PLACES[a.place]} (${a.x}, ${a.y})`);
      }
      for (const s of level.stairs) assert.ok(reaches(level, a, s.place, s.x, s.y), `level ${d}: the stairs at ${PLACES[s.place]} from ${PLACES[a.place]}`);
      for (const room of level.rooms) if (room.hole) assert.ok(reaches(level, a, room.id, room.hole.x, room.hole.y), `level ${d}: the hole in ${PLACES[room.id]}`);
    }
  }
});

test('every level from 1 to 11 has a way down; level 12 has none', () => {
  const levels = buildDungeon();
  for (let d = 1; d <= 11; d++) {
    const ways = levels[d].stairs.filter((s) => s.way === 'down').length + levels[d].rooms.filter((r) => r.hole).length;
    assert.ok(ways >= 1, `level ${d}`);
  }
  assert.equal(levels[12].rooms.filter((r) => r.hole).length + levels[12].stairs.filter((s) => s.way === 'down').length, 0);
});

test('every level matches the plan: its rooms\' kinds at their places, its passages and their kinds, its ways down, its fixtures, its tendency', () => {
  const levels = buildDungeon();
  for (const level of levels) {
    const plan = BLOCK[level.depth];
    assert.deepEqual(level.places.map((r) => r?.kind ?? null), plan.block, `level ${level.depth}: the block`);
    assert.deepEqual(level.tendency, TENDENCIES[level.depth], `level ${level.depth}: tendency`);
    const passages = level.passages.map((p) => `${PLACES[Math.min(p.a, p.b)]}-${PLACES[Math.max(p.a, p.b)]}:${p.kind}`).sort();
    const planned = plan.passages.map(([a, b, k]) => {
      const [pa, pb] = [PLACES.indexOf(a), PLACES.indexOf(b)];
      return `${PLACES[Math.min(pa, pb)]}-${PLACES[Math.max(pa, pb)]}:${k}`;
    }).sort();
    // a passage whose gap is not built yet (the great door) stands as wall, and is no passage yet
    assert.deepEqual(passages, planned.filter((p) => !p.endsWith(':great')), `level ${level.depth}: passages`);
    for (const f of plan.fixtures) {
      const room = level.places[PLACES.indexOf(f.place)];
      const t = at(room, ...f.at);
      assert.ok(t === f.what || !KINDS.terrain[f.what], `level ${level.depth} ${f.place}: a ${f.what} at ${f.at} (${t})`);
    }
  }
  for (const w of WAYS) {
    if (!BUILT_WAYS.includes(w.kind)) continue;
    const room = levels[w.from].places[PLACES.indexOf(w.place)];
    const where = `way ${w.n}: level ${w.from} ${w.place} ${w.at}`;
    if (w.kind === 'stairs') assert.equal(at(room, ...w.at), 'stairs', where);
    else {
      assert.ok(room.hole && room.hole.x === w.at[0] && room.hole.y === w.at[1], `${where}: a hole`);
      if (w.rope) assert.equal(room.hole.rope, 'down', `${where}: its rope hanging`);
      if (w.kind === 'root') assert.ok(room.hole.tiedTo?.fixed, `${where}: the root, which cannot be taken`);
    }
  }
  // every hole and every stairs down is one of the plan's ways
  for (const level of levels) {
    for (const room of level.rooms) {
      if (room.hole) assert.ok(WAYS.some((w) => w.from === level.depth && PLACES.indexOf(w.place) === room.id && w.at[0] === room.hole.x && w.at[1] === room.hole.y), `level ${level.depth} ${PLACES[room.id]}: a hole the plan has`);
    }
    for (const s of level.stairs.filter((st) => st.way === 'down')) assert.ok(WAYS.some((w) => w.from === level.depth && w.kind === 'stairs' && PLACES.indexOf(w.place) === s.place && w.at[0] === s.x && w.at[1] === s.y), `level ${level.depth}: stairs the plan has`);
  }
  assert.equal(LORDS.length, 3);
  assert.equal(WEAPONS.length, 5);
});

test('the chamber is level 0\'s one room, at the middle place, as built and with nothing by chance; its hole is over level 1\'s soft grass at (3, 4)', () => {
  const [top, first] = buildDungeon();
  assert.equal(top.rooms.length, 1);
  const room = top.places[4];
  assert.equal(room.kind, 'chamber');
  assert.equal(room.style, 'tiled');
  assert.deepEqual([at(room, 1, 1), at(room, 3, 1), at(room, 5, 1), at(room, 3, 4)], ['bed', 'closet', 'chest', 'hole']);
  assert.deepEqual(room.fx[1 * S + 1].wake, { x: 1, y: 2 });
  assert.deepEqual(room.fx[1 * S + 5].items.map((it) => it.key), ['dagger', 'spear', 'torch']);
  assert.equal(room.fx[1 * S + 5].items[0].ruin, 1, 'the dagger fair');
  assert.deepEqual(room.fx[1 * S + 3].items.map((it) => it.key), ['stainedShirt', 'rope', 'pants', 'belt']);
  assert.equal(room.fx[1 * S + 3].items[2].pockets, 3);
  assert.deepEqual(room.lanterns.map((l) => [l.x, l.y]), [[0, 3], [6, 3]]);
  assert.deepEqual(room.hole.out, { x: 2, y: 4 });
  assert.equal(first.places[4].kind, 'softGrass');
  assert.equal(at(first.places[4], 3, 4), 'floor');
  assert.deepEqual(first.arrive, { place: 4, x: 3, y: 4 });
});

test('level 1: the golden toad asleep on its worm ground with the golden key in it, worms under its purplish grass; glowing grass where you land; lanterns; the kitchen\'s battery', () => {
  const level = buildDungeon()[1];
  const worm = level.places[5];
  assert.equal(worm.kind, 'wormGround');
  const [toad] = animalsIn(worm);
  assert.equal(toad.kind, 'goldenToad');
  assert.deepEqual([toad.x, toad.y, toad.asleep], [5, 5, true]);
  assert.deepEqual(toad.home, { room: 5, x: 5, y: 5 });
  assert.deepEqual(toad.carries, [{ key: 'key' }]);
  assert.deepEqual(worm.stocks, [{ kind: 'worms', on: 'grass', now: 4, holds: 4, every: 60, since: 0 }]);
  assert.ok(worm.t.every((t, i) => t !== 'grass' || worm.grassAt[i] === 'purple'));
  assert.equal(worm.grass, 'purple');
  const land = level.places[4];
  assert.equal(land.grass, 'glowing');
  assert.ok(Object.values(land.grassAt).includes(null) && Object.values(land.grassAt).includes('glowing'), 'glowing grass and plain');
  assert.ok(level.rooms.every((r) => r.lanterns.length >= 1), 'a lantern in every room');
  const kitchen = level.places[7];
  assert.equal(kitchen.style, 'tiled');
  assert.deepEqual(kitchen.fx[2 * S + 1].battery, { charges: 5 });
  assert.equal(at(kitchen, 1, 2), 'refrigerator');
  assert.equal(at(kitchen, 3, 3), 'table');
  // the tower's stairs behind the golden door
  const tower = level.places[2];
  assert.equal(at(tower, 6, 3), 'stairs');
  assert.equal(at(tower, 3, 6), 'golddoor');
  assert.equal(at(worm, 3, 0), 'golddoor');
  assert.equal(levelDistances(level, level.arrive, { locked: true })[2].every((n) => n < 0), true, 'the tower is shut until the door is open');
  // two bare holes, neither in the room you land in
  assert.deepEqual(level.rooms.filter((r) => r.hole).map((r) => r.id), [1, 8]);
});

// One step at a time from where you are to square (x, y) of place p of the level you are on,
// walking as you do (the golden door counted shut or open as it is): the moves, or null.
function route(g, p, x, y) {
  const level = g.level;
  const key = (r, cx, cy) => `${r},${cx},${cy}`;
  const prev = new Map([[key(g.room, g.x, g.y), null]]);
  const queue = [[g.room, g.x, g.y]];
  for (let q = 0; q < queue.length; q++) {
    const [r, cx, cy] = queue[q];
    if (r === p && cx === x && cy === y) {
      const moves = [];
      let k = key(r, cx, cy);
      while (prev.get(k)) {
        moves.unshift(prev.get(k).dir);
        k = prev.get(k).from;
      }
      return moves;
    }
    const room = level.places[r];
    for (const d of DIRS) {
      let [nr, nx, ny] = [r, cx + STEP[d][0], cy + STEP[d][1]];
      const t = at(room, nx, ny);
      const k = terrainKind(t);
      if (k.passage) {
        if (room.nb[d] === null) continue;
        nr = room.nb[d];
        [nx, ny] = [[3, 5], [1, 3], [3, 1], [5, 3]][DIRS.indexOf(d)];
      } else if (!k.walk || k.bump || animalsIn(room).some((a) => a.x === nx && a.y === ny)) continue;
      if (prev.has(key(nr, nx, ny))) continue;
      prev.set(key(nr, nx, ny), { from: key(r, cx, cy), dir: d });
      queue.push([nr, nx, ny]);
    }
  }
  return null;
}
function walk(g, p, x, y) {
  const moves = route(g, p, x, y);
  assert.ok(moves, `a way to ${PLACES[p]} (${x}, ${y})`);
  for (const dir of moves) act(g, { type: 'move', dir });
  assert.deepEqual([g.room, g.x, g.y], [p, x, y], `walked to ${PLACES[p]} (${x}, ${y})`);
}

test('level 1 plays from where you land to the stairs: the toad killed for its golden key, the golden door opened, down to level 2', () => {
  const g = newGame({ seed: 5 });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, 4, 3, 4], 'under the chamber\'s hole');
  // the golden door is locked without the key
  walk(g, 5, 3, 1);
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.room, 5, 'the door does not open');
  assert.equal(g.log.at(-1).text, TEXT.items.log.golddoorLocked);
  // to the toad asleep in its corner, and strike it until it dies
  const worm = currentRoom(g);
  const toad = animalsIn(worm)[0];
  walk(g, 5, 4, 4);
  g.hp = 99; // a test of the way, not of the fight
  for (let k = 0; k < 60 && animalsIn(worm).length; k++) {
    const a = animalsIn(worm)[0];
    if (Math.max(Math.abs(a.x - g.x), Math.abs(a.y - g.y)) > 1) break;
    act(g, { type: 'move', dir: a.x > g.x ? 'e' : a.x < g.x ? 'w' : a.y > g.y ? 's' : 'n' });
    if (g.event) act(g, { type: 'choose', index: 1 }); // asleep, its page: attack the toad
  }
  assert.equal(animalsIn(worm).length, 0, 'the toad is dead');
  const corpse = worm.corpses[0];
  assert.deepEqual(corpse.items, [{ key: 'key' }], 'its corpse holds the golden key');
  // take the key from its corpse
  walk(g, 5, corpse.x, corpse.y);
  act(g, { type: 'context' });
  act(g, { type: 'choose', index: 1 }); // take items
  act(g, { type: 'choose', index: 0 }); // the key
  assert.ok(g.items.some((it) => it.key === 'key'), 'you have the golden key');
  while (g.event || g.menu) act(g, g.event ? { type: 'back' } : { type: 'back' });
  // the golden door opens, and the tower is open
  walk(g, 5, 3, 1);
  act(g, { type: 'move', dir: 'n' });
  assert.equal(at(worm, 3, 0), 'opendoor');
  assert.equal(at(g.level.places[2], 3, 6), 'opendoor', 'open on the tower\'s side too');
  act(g, { type: 'move', dir: 'n' });
  assert.equal(g.room, 2, 'through it into the tower');
  // and the stairs down, walked into
  walk(g, 2, 5, 3);
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [2, 2, 5, 3], 'level 2, just inside the stairs up');
  assert.equal(currentRoom(g).kind, 'softGrass');
  // and back up them
  act(g, { type: 'move', dir: 'e' });
  assert.deepEqual([g.depth, g.room, g.x, g.y], [1, 2, 5, 3], 'back on level 1, just inside the stairs down');
  assert.ok(view(g));
});

test('every level walked down to 12, each arrival where the way above said, and back up by the stairs and a hanging rope', () => {
  const g = newGame({ seed: 9 });
  g.hp = 999;
  // every way down a level has, taken from beside it, lands where the plan says
  for (const w of WAYS.filter((way) => way.from >= 1 && BUILT_WAYS.includes(way.kind))) {
    const p = PLACES.indexOf(w.place);
    const level = g.levels[w.from];
    if (w.kind === 'stairs') {
      const s = level.stairs.find((st) => st.place === p && st.x === w.at[0] && st.y === w.at[1]);
      goToLevel(g, w.from, p, s.x - STEP[s.side][0], s.y - STEP[s.side][1]);
      act(g, { type: 'move', dir: s.side });
      const up = g.level.stairs.find((st) => st.way === 'up' && st.place === p && st.x === w.at[0] && st.y === w.at[1]);
      assert.ok(up, `way ${w.n}: stairs up below`);
      assert.deepEqual([g.depth, g.room, g.x, g.y], [w.from + 1, p, up.x - STEP[up.side][0], up.y - STEP[up.side][1]], `way ${w.n}: just inside the stairs up`);
      // back up them, to just inside the stairs down
      act(g, { type: 'move', dir: up.side });
      assert.deepEqual([g.depth, g.room, g.x, g.y], [w.from, p, s.x - STEP[s.side][0], s.y - STEP[s.side][1]], `way ${w.n}: back up the stairs`);
    } else {
      const room = level.places[p];
      goToLevel(g, w.from, p, room.hole.out.x, room.hole.out.y);
      act(g, { type: 'move', dir: [['w', -1, 0], ['e', 1, 0], ['n', 0, -1], ['s', 0, 1]].find(([, dx, dy]) => room.hole.out.x + dx === room.hole.x && room.hole.out.y + dy === room.hole.y)?.[0] ?? 'e' });
      assert.equal(g.event?.id, 'hole', `way ${w.n}: the hole's page`);
      const down = view(g).event.options.findIndex((o) => o.label === TEXT.hole.jump || o.label === TEXT.hole.climb);
      act(g, { type: 'choose', index: down });
      assert.deepEqual([g.depth, g.room, g.x, g.y], [w.from + 1, p, w.at[0], w.at[1]], `way ${w.n}: on the same place and square below`);
      if (room.hole.rope === 'down') {
        // a rope hanging: climb back up it, out beside the hole (with the breath for it: a test of
        // the way, not of stamina)
        assert.equal(currentRoom(g).t[g.y * S + g.x], 'rope', `way ${w.n}: the rope hangs here`);
        g.energy = 8;
        act(g, { type: 'ability', id: 'climb' });
        assert.deepEqual([g.depth, g.room, g.x, g.y], [w.from, p, room.hole.out.x, room.hole.out.y], `way ${w.n}: back up the rope`);
      }
    }
  }
  // and down the whole dungeon, a level at a time, by the first way of each
  goToLevel(g, 1, 4, 3, 4);
  for (let d = 1; d <= 11; d++) {
    const w = WAYS.find((way) => way.from === d && BUILT_WAYS.includes(way.kind));
    const p = PLACES.indexOf(w.place);
    if (w.kind === 'stairs') {
      const s = g.level.stairs.find((st) => st.place === p && st.x === w.at[0] && st.y === w.at[1]);
      goToLevel(g, d, p, s.x - STEP[s.side][0], s.y - STEP[s.side][1]);
      act(g, { type: 'move', dir: s.side });
    } else {
      const room = g.level.places[p];
      goToLevel(g, d, p, room.hole.out.x, room.hole.out.y);
      g.event = null;
      act(g, { type: 'move', dir: room.hole.out.x < room.hole.x ? 'e' : room.hole.out.x > room.hole.x ? 'w' : room.hole.out.y < room.hole.y ? 's' : 'n' });
      act(g, { type: 'choose', index: view(g).event.options.findIndex((o) => o.label === TEXT.hole.jump || o.label === TEXT.hole.climb) });
    }
    assert.equal(g.depth, d + 1, `down from level ${d}`);
    if (g.hp < 50) g.hp = 999;
  }
  assert.equal(g.depth, 12);
  assert.ok(view(g));
});
