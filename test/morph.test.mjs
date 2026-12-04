import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { morphGrid, partsAt, PARTS } from '../esoteric/morph.js';

// The sign that stands for the memories (December 4): "symetterical vertical and horizontal",
// "rectangular (wider across", "randomly morphing and changing".

const { across, down, every, frames } = CONFIG.morph;
const SEEDS = [1, 7, 4242, 987654321];
const signs = (seed, n, step) => Array.from({ length: n }, (_, i) => morphGrid(partsAt(seed, i * step, every), across, down));
const flat = (grid) => grid.map((row) => row.join('')).join('\n');

test('the sign is wider than it is tall', () => {
  assert.ok(across > down);
  const grid = morphGrid(partsAt(1, 0, every), across, down);
  assert.equal(grid.length, down);
  for (const row of grid) assert.equal(row.length, across);
});

test('every sign is the same left and right, and up and down, and one bit', () => {
  for (const seed of SEEDS) {
    for (const grid of signs(seed, 200, 0.37)) {
      for (let j = 0; j < down; j++) {
        for (let i = 0; i < across; i++) {
          assert.ok(grid[j][i] === 0 || grid[j][i] === 1);
          assert.equal(grid[j][i], grid[j][across - 1 - i]);
          assert.equal(grid[j][i], grid[down - 1 - j][i]);
        }
      }
    }
  }
});

test('there is always a sign: never nothing, never the whole box, never a speck', () => {
  for (const seed of SEEDS) {
    for (const grid of signs(seed, 400, 0.37)) {
      const ink = grid.flat().reduce((a, b) => a + b, 0) / (across * down);
      assert.ok(ink > 0.08 && ink < 0.85, `ink ${ink}`);
      for (let j = 0; j < down; j++) {
        for (let i = 0; i < across; i++) {
          if (!grid[j][i]) continue;
          const beside = (grid[j][i - 1] || 0) + (grid[j][i + 1] || 0) + ((grid[j - 1] || [])[i] || 0) + ((grid[j + 1] || [])[i] || 0);
          assert.ok(beside > 0, 'a pixel of ink alone');
        }
      }
    }
  }
});

test('it keeps changing, a little at a time', () => {
  const step = (frames * 70) / 1000;
  for (const seed of SEEDS) {
    const film = signs(seed, 300, step);
    let changes = 0;
    for (let i = 1; i < film.length; i++) {
      let differ = 0;
      for (let j = 0; j < down; j++) for (let x = 0; x < across; x++) if (film[i][j][x] !== film[i - 1][j][x]) differ++;
      if (differ) changes++;
      assert.ok(differ < across * down * 0.25, `a jump of ${differ} pixels`);
    }
    assert.ok(changes > film.length * 0.5, `only ${changes} of ${film.length} frames changed`);
    assert.equal(new Set(film.map(flat)).size > 100, true);
  }
});

test('the same seed and time give the same sign; another seed, another', () => {
  assert.equal(partsAt(3, 12.5, every).length, PARTS);
  assert.equal(flat(morphGrid(partsAt(3, 12.5, every), across, down)), flat(morphGrid(partsAt(3, 12.5, every), across, down)));
  assert.notEqual(flat(morphGrid(partsAt(3, 12.5, every), across, down)), flat(morphGrid(partsAt(4, 12.5, every), across, down)));
});
