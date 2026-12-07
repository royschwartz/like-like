// What the systems now put in the view, drawn (esoteric/looks.js, edition.js): the new walls, the
// grounds and waters by their terrain key, what lies over a square (water, fire, gas), things that
// fill several squares, and a coloured light.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paintEsoteric } from '../esoteric/edition.js';
import { lookOf, LOOK_KEYS, variantWallGrid, overLayer } from '../esoteric/looks.js';
import { inkGrid } from '../esoteric/pixels.js';
import { LEGEND } from '../src/core/hooks.js';
import '../src/game.js'; // the legend is defined when the game is loaded

const count = (grid) => grid.reduce((n, row) => n + row.filter(Boolean).length, 0);

// A room of seven: its ring `ring` but the gaps at the sides' middles, its inside `inside`.
function room(ring, inside = 'floor', state = 'visible') {
  return Array.from({ length: 49 }, (_, i) => {
    const [x, y] = [i % 7, Math.floor(i / 7)];
    const edge = x === 0 || y === 0 || x === 6 || y === 6;
    const gap = (x === 3 && (y === 0 || y === 6)) || (y === 3 && (x === 0 || x === 6));
    return { t: edge ? (gap ? 'door' : ring) : inside, state };
  });
}
const envOf = (cells, extra = {}) => ({ size: 7, key: 37, cells, turn: 0, ...extra });

test('the three new walls draw every square of their ring, the same each time', () => {
  for (const kind of ['windingWall', 'thornyWall', 'crystalWall']) {
    const cells = room(kind);
    const env = envOf(cells);
    for (let i = 0; i < 49; i++) {
      if (cells[i].t !== kind) continue;
      const [x, y] = [i % 7, Math.floor(i / 7)];
      const p = paintEsoteric(cells[i], x, y, env);
      assert.ok(p.mask, `${kind} (${x}, ${y})`);
      assert.ok(count(inkGrid(p.mask)) > 6, `${kind} (${x}, ${y}) has ink`);
      assert.equal(paintEsoteric(cells[i], x, y, env).mask, p.mask);
    }
  }
});

test('a run of the new walls reaches the middle of both sides it joins', () => {
  for (const kind of ['windingWall', 'thornyWall', 'crystalWall']) {
    const cells = room(kind);
    // (1, 0): a run across, joined east and west; (0, 1): a run down
    const across = variantWallGrid(kind, 1, 0, cells, 7, 37);
    const down = variantWallGrid(kind, 0, 1, cells, 7, 37);
    const near = (cols) => cols.some((on, k) => on && k >= 8 && k <= 24);
    // within three pixels of the side: his lines are broken here and there, as he drew them
    const col = (k) => across.map((row) => row[k]);
    assert.ok([0, 1, 2].some((k) => near(col(k))), `${kind} meets the west side`);
    assert.ok([29, 30, 31].some((k) => near(col(k))), `${kind} meets the east side`);
    assert.ok([0, 1, 2].some((k) => near(down[k])), `${kind} meets the top`);
    assert.ok([29, 30, 31].some((k) => near(down[k])), `${kind} meets the foot`);
  }
});

test('the new walls are part of the ring: a cave wall beside one runs on into it, stairs face the room', () => {
  const cells = room('wall');
  cells[1] = { t: 'windingWall', state: 'visible' }; // (1, 0), beside the cave wall at (2, 0)
  const env = envOf(cells);
  const plain = room('wall');
  assert.equal(paintEsoteric(cells[2], 2, 0, env).mask, paintEsoteric(plain[2], 2, 0, envOf(plain)).mask);
  const sandy = room('wall', 'sand');
  sandy[2] = { t: 'stairs', state: 'visible' };
  assert.ok(paintEsoteric(sandy[2], 2, 0, envOf(sandy)).mask);
});

test('every ground, water, wall and fixture of the level pictures is drawn by a built painting or a look', () => {
  const BUILT = new Set(['wall', 'floor', 'grass', 'door', 'golddoor', 'opendoor', 'stairs', 'upstairs', 'hole', 'bed', 'chest', 'closet']);
  // left to their system's glyph: the abyss, the slope and the fountain's spouts have no drawing of his
  const GLYPH = new Set(['abyss', 'slope', 'spout']);
  const keys = new Set();
  for (const spec of Object.values(LEGEND)) for (const m of [spec.ring, spec.ground]) if (m?.t) keys.add(m.t);
  for (const t of keys) assert.ok(BUILT.has(t) || lookOf(t) || GLYPH.has(t), t);
  for (const t of LOOK_KEYS) {
    const cells = room('wall', t);
    const p = paintEsoteric(cells[24], 3, 3, envOf(cells));
    assert.ok(p.mask || p.ch, t);
  }
});

test('a ground drawn remembered is dimmer than seen; a coloured light colours dirt-dotted ground', () => {
  const cells = room('wall', 'sand');
  const seen = paintEsoteric(cells[24], 3, 3, envOf(cells));
  const remembered = paintEsoteric({ ...cells[24], state: 'remembered' }, 3, 3, envOf(cells));
  assert.equal(seen.fg, 'var(--col-light-yellow)');
  assert.match(remembered.fg, /color-mix/);
  assert.equal(paintEsoteric({ ...cells[24], tint: 'red' }, 3, 3, envOf(cells)).fg, 'var(--col-red)');
  const floor = room('wall');
  assert.equal(paintEsoteric({ ...floor[24], tint: 'violet' }, 3, 3, envOf(floor)).fg, 'var(--col-violet)');
});

test('deep water fills its square, shallow is a puddle; something in water stands over it', () => {
  const pool = room('wall', 'deepWater');
  const deep = paintEsoteric(pool[24], 3, 3, envOf(pool));
  assert.ok(count(inkGrid(deep.mask)) > 32 * 32 * 0.85);
  assert.ok(deep.fill);
  assert.equal(deep.fg, 'var(--col-deep-blue)');
  const wet = room('wall', 'shallowWater');
  const shallow = paintEsoteric(wet[24], 3, 3, envOf(wet));
  assert.ok(count(inkGrid(shallow.mask)) < count(inkGrid(deep.mask)) * 0.7);
  const fish = { ...pool[24], thing: { kind: 'animal', key: 'fish', glyph: { char: 'f', color: 'deep-green' } } };
  const p = paintEsoteric(fish, 3, 3, envOf(pool));
  assert.equal(p.ch, 'f');
  assert.equal(p.layers.length, 1);
  assert.ok(p.below, 'the water is under the fish');
  assert.equal(p.layers[0].ink, 'var(--col-deep-blue)');
});

test('what lies over a square is drawn in order, over the ground, under what stands there', () => {
  const cells = room('wall');
  const over = [{ char: '~', drawing: 'water', cut: 'shallow', color: 'light-blue' }, { char: '^', drawing: 'fire', color: 'red' }, { char: '°', drawing: 'gas', color: 'dim-white' }];
  const p = paintEsoteric({ ...cells[24], over }, 3, 3, envOf(cells));
  assert.equal(p.layers.length, 3);
  assert.deepEqual(p.layers.map((l) => l.ink), ['var(--col-light-blue)', 'var(--col-red)', 'var(--col-dim-white)']);
  assert.ok(!p.below);
  const under = paintEsoteric({ ...cells[24], over, thing: { kind: 'player', glyph: { char: '@', drawing: 'player', ink: 'chalk' } } }, 3, 3, envOf(cells));
  assert.ok(under.below);
  assert.ok(under.mask);
  // an over glyph with no drawing is its character
  assert.equal(paintEsoteric({ ...cells[24], over: [{ char: '*', color: 'red' }] }, 3, 3, envOf(cells)).layers[0].char, '*');
  // nothing over an unknown square
  assert.equal(paintEsoteric({ ...cells[24], state: 'unknown', over }, 3, 3, envOf(cells)).layers, undefined);
});

test('fire moves with the turn and gas drifts, by turning and flipping his drawings; thick gas has more wisps', () => {
  const env = (turn) => ({ size: 7, key: 5, cells: [], turn });
  const fires = new Set([0, 1, 2, 3].map((turn) => overLayer({ char: '^', drawing: 29 }, 2, 2, env(turn)).mask));
  assert.ok(fires.size > 1 && fires.size <= 2, `fire flickers between two pictures: ${fires.size}`);
  const thin = count(inkGrid(overLayer({ char: '°', drawing: 'gas' }, 2, 2, env(0)).mask));
  const thick = count(inkGrid(overLayer({ char: '°', drawing: 'gas', cut: 'thick' }, 2, 2, env(0)).mask));
  assert.ok(thick > thin);
});

test('a thing of several squares is drawn once, from its anchor, across them', () => {
  const cells = room('wall');
  const lord = { kind: 'lord', key: 'eagle', id: 'L8', glyph: { char: '&', drawing: 'lord-8', color: 'red', span: [2, 2] } };
  for (const [x, y] of [[3, 2], [4, 2], [3, 3], [4, 3]]) cells[y * 7 + x] = { ...cells[y * 7 + x], thing: lord };
  const env = envOf(cells);
  const at = (x, y) => paintEsoteric(cells[y * 7 + x], x, y, env);
  const anchor = at(3, 2);
  assert.deepEqual(anchor.span, [2, 2]);
  assert.deepEqual(anchor.spanAt, [0, 0]);
  assert.equal(inkGrid(anchor.mask).length, 64);
  for (const [x, y] of [[4, 2], [3, 3], [4, 3]]) {
    assert.equal(at(x, y).mask, undefined);
    assert.equal(at(x, y).ch, '');
  }
  // its anchor out of sight: drawn from the first of its squares that is, set back to the anchor
  // the view gives (without it, the top-left of what is seen is taken for the anchor)
  const seenLow = cells.map((c) => (c.thing === lord ? { ...c, thing: { ...lord, anchor: [3, 2] } } : c));
  seenLow[2 * 7 + 3] = { t: 'floor', state: 'unknown' };
  seenLow[2 * 7 + 4] = { t: 'floor', state: 'unknown' };
  const from = paintEsoteric(seenLow[3 * 7 + 3], 3, 3, envOf(seenLow));
  assert.deepEqual(from.spanAt, [0, 1]);
  assert.equal(paintEsoteric(seenLow[3 * 7 + 4], 4, 3, envOf(seenLow)).mask, undefined);
  // the view's own anchor wins
  const told = { ...lord, anchor: [3, 2] };
  const c2 = room('wall');
  for (const [x, y] of [[3, 2], [4, 2], [3, 3], [4, 3]]) c2[y * 7 + x] = { ...c2[y * 7 + x], thing: told };
  assert.deepEqual(paintEsoteric(c2[3 * 7 + 4], 4, 3, envOf(c2)).span ? 'drawn' : 'not', 'not');
});

test('a fixture by square is drawn with his drawing: refrigerator, squeezer, healing machine, table, crystal by its size', () => {
  const cells = room('wall');
  for (const t of ['refrigerator', 'squeezer', 'healingMachine', 'table', 'computer', 'hatch', 'crystal']) {
    const p = paintEsoteric({ t, state: 'visible' }, 3, 3, envOf(cells));
    assert.ok(p.mask, t);
  }
  const small = paintEsoteric({ t: 'crystal', state: 'visible', glyph: { char: '*', cut: 'small' } }, 3, 3, envOf(cells)).mask;
  const great = paintEsoteric({ t: 'crystal', state: 'visible', glyph: { char: '*', cut: 'great' } }, 3, 3, envOf(cells)).mask;
  assert.ok(count(inkGrid(great)) > count(inkGrid(small)));
});
