// Every lantern in the dungeon hangs on its own wall, from the room's side (December 7: "the
// lanterns are sticking out of the walls"): it touches the wall's ink, never crosses it, and
// no ink of its wall lies between it and the room. A built room's upright wall keeps the top
// room's setting: the lantern in a gap left in the line.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/game.js';
import { buildDungeon } from '../src/levels/load.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { inkGrid } from '../esoteric/pixels.js';

const SIZE = 7;
const turnLeft = (g) => g[0].map((_, c) => g.map((row) => row[g[0].length - 1 - c]));
const turnRight = (g) => g[0].map((_, c) => g.map((row) => row[c]).reverse());
const turnHalf = (g) => g.slice().reverse().map((row) => row.slice().reverse());
// the wall's side turned to the top
const TO_TOP = { n: (g) => g, w: turnRight, e: turnLeft, s: turnHalf };
const sideOf = (x, y) => (x === 0 && y > 0 && y < SIZE - 1 ? 'w' : x === SIZE - 1 && y > 0 && y < SIZE - 1 ? 'e' : y === SIZE - 1 ? 's' : 'n');

function lanterns() {
  const out = [];
  for (const level of buildDungeon()) {
    (level.places ?? level.rooms).forEach((room) => {
      if (!room) return;
      for (const { x, y } of room.lanterns ?? []) out.push({ depth: level.depth, room, x, y });
    });
  }
  return out;
}

test('there are lanterns on every side of rooms, caves and built', () => {
  const sides = new Set(lanterns().map(({ room, x, y }) => `${room.style ?? 'cave'} ${sideOf(x, y)}`));
  for (const s of ['cave n', 'cave w', 'cave e', 'cave s', 'tiled s', 'tiled w', 'tiled e']) assert.ok(sides.has(s), s);
});

test('every lantern touches its own wall from the room side and never crosses it', () => {
  for (const { depth, room, x, y } of lanterns()) {
    const cells = room.t.map((t, i) => ({ t, state: 'visible', lantern: room.lanterns.some((l) => l.y * SIZE + l.x === i) }));
    const paint = paintEsoteric(cells[y * SIZE + x], x, y, { size: SIZE, key: room.key, style: room.style ?? null, cells });
    const where = `level ${depth} ${room.kind} (${x},${y}) ${room.style ?? 'cave'}`;
    assert.ok(paint.mask && paint.glints, `${where}: a wall and a lantern`);
    const side = sideOf(x, y);
    const lamp = TO_TOP[side](inkGrid(paint.glints));
    // a cave's lantern may be on a square twice its wall's, the wall's in its middle
    const own = inkGrid(paint.mask);
    const pad = (lamp.length - own.length) / 2;
    assert.ok(pad >= 0 && Number.isInteger(pad), `${where}: on its wall's square, or one round it`);
    assert.equal(!!paint.glintsWide, pad > 0 && !paint.wide || !!paint.wide, `${where}: drawn as wide as it is`);
    const wall = TO_TOP[side](lamp.map((row, r) => row.map((_, c) => !!own[r - pad]?.[c - pad])));
    let crosses = 0;
    let touches = false;
    let beyond = 0;
    for (let r = 0; r < lamp.length; r++) {
      for (let c = 0; c < lamp.length; c++) {
        if (!lamp[r][c]) continue;
        if (wall[r][c]) crosses++;
        if (wall[r - 1]?.[c] || wall[r + 1]?.[c] || wall[r][c - 1] || wall[r][c + 1]) touches = true;
        for (let k = r + 1; k < wall.length; k++) if (wall[k][c]) beyond++;
      }
    }
    assert.equal(crosses, 0, `${where}: crosses its wall`);
    // set in the line of a built upright wall, as he set the top room's (December 3), it sits in
    // the gap left in the line, its face level with the room's side of it
    const setIn = room.style === 'tiled' && (side === 'w' || side === 'e');
    if (!setIn) assert.ok(touches, `${where}: doesn't touch its wall`);
    assert.equal(beyond, 0, `${where}: its wall is between it and the room`);
  }
});
