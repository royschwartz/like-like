// One bit everywhere on the map (the polish round): the pictures the map is drawn with are ink or
// nothing at the screen's own pixels, inside a clear margin the css grows their boxes by, so the
// browser never greys the ink a box's edge cuts; the map's letters are pictures too, thresholded;
// deep water is one sheet of his pool, so squares of it meet with no seam and no bite; the ant heap
// is his dots piled into a mound. (The screen itself is checked by the scratchpad's count of the
// pixels on the map that are neither ground nor an ink, at his phone's 412 by 2.625 and a computer's
// 1440 by 2: see NOTES.md, "Polish: pixels".)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { maskBits, thresholdAlpha, letterBaseline, inkGrid, MARGIN, pixelMask } from '../esoteric/pixels.js';
import { inkMask, stamp } from '../esoteric/ink.js';
import { paintEsoteric } from '../esoteric/edition.js';
import { lookOf, paintLook, poolSheetGrid } from '../esoteric/looks.js';
import { terrainMask, PIPS } from '../esoteric/terrain.js';
import '../src/game.js'; // the legend is defined when the game is loaded

const here = (p) => new URL(p, import.meta.url);
const count = (grid) => grid.reduce((n, row) => n + row.filter(Boolean).length, 0);
const rowsOfBits = ({ side, bits }) => Array.from({ length: side }, (_, y) => [...bits.slice(y * side, (y + 1) * side)]);

test('a picture is ink or nothing, its drawing inside a clear margin', () => {
  const full = inkMask(32, 'M0 0h32v32h-32z');
  for (const n of [55, 116, 155, 159, 181]) {
    const pic = maskBits(full, n, MARGIN);
    assert.equal(pic.side, n + 2 * MARGIN);
    assert.ok(pic.bits.every((b) => b === 0 || b === 1), 'one bit');
    const rows = rowsOfBits(pic);
    rows.forEach((row, y) => row.forEach((b, x) => {
      const inside = x >= MARGIN && y >= MARGIN && x < MARGIN + n && y < MARGIN + n;
      assert.equal(b, inside ? 1 : 0, `${n}: (${x}, ${y})`);
    }));
  }
  // the margin is what the css grows the boxes by, a whole number of screen pixels
  assert.ok(Number.isInteger(MARGIN) && MARGIN >= 1);
  assert.equal(pixelMask.margin, MARGIN);
  assert.equal(typeof pixelMask.letter, 'function');
});

test('without a margin a picture is the one it was: every drawing on the map keeps its pixels', () => {
  // the cave's wall and dot, the top room's wall: the same rectangles of ink, moved by the margin
  const cells = Array.from({ length: 49 }, (_, i) => ({ t: i % 7 === 0 || i < 7 ? 'wall' : 'floor' }));
  for (const svg of [terrainMask('wall', 0, 3, cells, 7, 9), terrainMask('floor', 2, 2, cells, 7, 9), terrainMask('wall', 3, 0, cells, 7, 9, 'tiled')]) {
    for (const n of [116, 155]) {
      const bare = rowsOfBits(maskBits(svg, n, 0));
      const kept = rowsOfBits(maskBits(svg, n, MARGIN));
      const side = bare.length;
      for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) assert.equal(kept[y + MARGIN][x + MARGIN], bare[y][x]);
      assert.equal(count(kept), count(bare));
    }
  }
});

test('a letter is thresholded: ink where the font covers half a pixel or more, nothing elsewhere', () => {
  const rgba = new Uint8ClampedArray([255, 255, 255, 0, 255, 255, 255, 127, 255, 255, 255, 128, 255, 255, 255, 255, 9, 9, 9, 200]);
  assert.deepEqual([...thresholdAlpha(rgba)], [0, 0, 1, 1, 1]);
  // the letter stands as the css stands it: a line its own height in the middle of the square
  assert.equal(letterBaseline(100, 40, 10), 65);
  assert.equal(letterBaseline(100, 25, 25), 50);
});

test('the css grows every box of a drawing on the map by the margin, in whole screen pixels', () => {
  const css = readFileSync(here('../esoteric/edition.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const grown = 'var(--mg, 0) * var(--px, 1px)';
  // every block whose selectors include `selector`, its declarations as one string
  const rules = (selector) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, sel]) => sel.split(',').map((x) => x.trim()).includes(selector))
    .map(([, , body]) => body)
    .join('\n');
  const has = (selector, text) => assert.ok(rules(selector).includes(text), `${selector}: ${text}`);
  for (const sel of ['.map .c[data-drawing]::before', '.map .c[data-glints]::after']) {
    has(sel, `inset: calc(-1 * ${grown});`);
    has(sel, 'image-rendering: pixelated');
  }
  has('.map .c[data-wide]::before', `inset: calc(-50% - ${grown});`);
  has('.map .c[data-glints-wide]::after', `inset: calc(-50% - ${grown});`);
  has('.map .c > .ly', `inset: calc(-1 * ${grown});`);
  has('.map .c > .ly', 'image-rendering: pixelated');
  has('.map .c[data-span]::before', `left: calc(var(--span-x, 0) * -100% - ${grown});`);
  has('.map .c[data-span]::before', `top: calc(var(--span-y, 0) * -100% - ${grown});`);
  has('.map .c[data-span]::before', `width: calc(var(--span, 1) * 100% + 2 * ${grown});`);
  has('.map .c[data-span]::before', `height: calc(var(--span, 1) * 100% + 2 * ${grown});`);
  // a square lets its grown boxes run over its edge (a clip there would grey what it cut)
  has('.map[data-px] .c', 'overflow: visible');
  // the old run-on of a filled square is only for a map drawn without pictures
  assert.ok(rules('.map:not([data-px]) .c[data-fill]::before').includes('inset'));
  assert.equal(rules('.map .c[data-fill]::before'), '');
});

test('the renderer draws the map with the margin and draws its letters as pictures', () => {
  const js = readFileSync(here('../src/render.js'), 'utf8');
  assert.ok(js.includes("map.style.setProperty('--mg', String(mapMargin));"));
  assert.ok(js.includes('mapPicture(paint.mask, cellPx * side)'));
  assert.ok(js.includes("mapPicture(paint.glints, cellPx * (paint.glintsWide ?? 1))"));
  assert.ok(js.includes('pixels.letter(ch, letterFont, cellPx, mapMargin, bold)'));
  assert.ok(js.includes("pixels: (svg) => mapPicture(svg)"), 'the stairs draw with the same pictures');
});

// A room all deep water but its ring.
function pool(inside = 'deepWater') {
  return Array.from({ length: 49 }, (_, i) => {
    const [x, y] = [i % 7, Math.floor(i / 7)];
    return { t: x === 0 || y === 0 || x === 6 || y === 6 ? 'wall' : inside, state: 'visible' };
  });
}

test('deep water is one sheet: squares of a pool run on into one another, with no bite at a side', () => {
  for (const [t, turn] of [['deepWater', 0], ['runningWater', 0], ['runningWater', 5], ['foulWater', 0]]) {
    for (const key of [0, 37, 1234567]) {
      const cells = pool(t);
      const env = { size: 7, key, cells, turn };
      const grids = {};
      for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) grids[`${x},${y}`] = inkGrid(paintEsoteric(cells[y * 7 + x], x, y, env).mask);
      // the squares side by side are one picture: what lies across each line is the sheet's own
      // next pixel, as the sheet laid in one piece over both shows it
      const sheet = (x, y) => paintLook(lookOf(t), cells[y * 7 + x], x, y, env).mask;
      for (let y = 1; y < 6; y++) for (let x = 1; x < 5; x++) {
        assert.equal(sheet(x, y), paintLook(lookOf(t), cells[y * 7 + x], x, y, env).mask, 'the same each time');
        const [a, b] = [grids[`${x},${y}`], grids[`${x + 1},${y}`]];
        // a gap along a side longer than two of the shown pixels would be a bite
        for (const side of [a.map((r) => r[31]), b.map((r) => r[0]), a[0], a[31]]) {
          let run = 0;
          for (const on of side) {
            run = on ? 0 : run + 1;
            assert.ok(run <= 2, `${t} key ${key} turn ${turn} (${x}, ${y}): a bite along a side`);
          }
        }
      }
      // mostly water, his specks here and there
      for (const g of Object.values(grids)) assert.ok(count(g) > 32 * 32 * 0.97);
    }
  }
  // the sheet is continuous: any window of it shows the same pixel for the same place, so two
  // squares side by side are one stretch of it, the line between them crossing nothing
  for (const [u, v] of [[10, 7], [0, 0], [45, 60], [-13, 5]]) {
    const a = poolSheetGrid(u, v);
    const along = poolSheetGrid(u + 1, v);
    const down = poolSheetGrid(u, v + 1);
    const next = poolSheetGrid(u + 32, v);
    for (let r = 0; r < 32; r++) for (let c = 1; c < 32; c++) assert.equal(a[r][c], along[r][c - 1]);
    for (let r = 1; r < 32; r++) for (let c = 0; c < 32; c++) assert.equal(a[r][c], down[r - 1][c]);
    for (let r = 0; r < 32; r++) assert.equal(along[r][31], next[r][0]);
  }
  // and flipped at its edges (his pixels flipped, put in order): never a seam of its own
  const s = poolSheetGrid(0, 0);
  const t = poolSheetGrid(31, 0);
  for (let r = 0; r < 32; r++) assert.equal(s[r][30], t[r][0], 'the sheet turns back on itself at its edge');
});

test('running water moves on with the turn', () => {
  const cells = pool('runningWater');
  const at = (turn) => paintEsoteric(cells[24], 3, 3, { size: 7, key: 37, cells, turn }).mask;
  assert.notEqual(at(0), at(1));
  assert.equal(at(3), at(3));
});

test('the ant heap is his dots piled into one mound, far more than a dot', () => {
  const look = lookOf('antHeap');
  assert.ok(look?.heaped);
  const cells = Array.from({ length: 49 }, () => ({ t: 'antHeap', state: 'visible' }));
  const dot = count(inkGrid(terrainMask('floor', 3, 3, cells, 7, 0)));
  for (const [x, y, key] of [[1, 1, 0], [3, 4, 9], [5, 2, 77], [2, 5, 123456]]) {
    const out = paintLook(look, cells[y * 7 + x], x, y, { size: 7, key, cells });
    assert.equal(out.glints, undefined);
    const g = inkGrid(out.mask);
    assert.ok(count(g) > dot * 8, 'a heap, not a dot');
    // one piece: every dot touches another (joined dots)
    const seen = g.map((row) => row.map(() => false));
    const start = g.flatMap((row, r) => row.map((on, c) => (on ? [r, c] : null))).find(Boolean);
    const stack = [start];
    let reached = 0;
    while (stack.length) {
      const [r, c] = stack.pop();
      if (r < 0 || c < 0 || r >= 32 || c >= 32 || seen[r][c] || !g[r][c]) continue;
      seen[r][c] = true;
      reached++;
      for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) if (dr || dc) stack.push([r + dr, c + dc]);
    }
    assert.equal(reached, count(g), 'joined');
    // wider at its foot than at its top: a mound
    const rows = g.map((row) => row.filter(Boolean).length).filter((n) => n > 0);
    assert.ok(rows.at(-1) > rows[0] * 3);
    // the same each time
    assert.equal(paintLook(look, cells[y * 7 + x], x, y, { size: 7, key, cells }).mask, out.mask);
  }
});

test('the cave floor still draws his four dots where they stood', () => {
  const cells = Array.from({ length: 49 }, () => ({ t: 'floor' }));
  const masks = new Set();
  for (let i = 0; i < 49; i++) masks.add(terrainMask('floor', i % 7, Math.floor(i / 7), cells, 7, 5));
  assert.equal(masks.size, 4);
  const want = PIPS.map(([left, top, rows]) => inkMask(32, stamp(left, top, rows)));
  for (const m of masks) assert.ok(want.includes(m));
});
