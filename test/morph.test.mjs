import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { morphGrid, signAt, PART, PARTS, FROM } from '../esoteric/morph.js';

// The sign that stands for the memories (December 4): "symetterical vertical and horizontal",
// "rectangular (wider across", "randomly morphing and changing"; then "the animation moves way
// too fast and is too centers on this kind of shape, should be more like mandalas circular ,
// more variety in shape needed".

const { across, down, every, frames } = CONFIG.morph;
const SEEDS = [1, 7, 4242, 987654321];
const sign = (seed, t) => morphGrid(signAt(seed, t, every), across, down);
const signs = (seed, n, step) => Array.from({ length: n }, (_, i) => sign(seed, i * step));
const flat = (grid) => grid.map((row) => row.join('')).join('\n');
const differ = (a, b) => {
  let n = 0;
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) if (a[j][i] !== b[j][i]) n++;
  return n;
};
// how many pixels across the ink is, at its widest
const breadth = (grid) => {
  let from = across, to = -1;
  for (const row of grid) row.forEach((on, i) => { if (on) { from = Math.min(from, i); to = Math.max(to, i); } });
  return to - from + 1;
};

test('the box of the sign is wider than it is tall', () => {
  assert.ok(across > down);
  const grid = sign(1, 0);
  assert.equal(grid.length, down);
  for (const row of grid) assert.equal(row.length, across);
});

test('every sign is the same left and right, and up and down, and one bit', () => {
  for (const seed of SEEDS) {
    for (const grid of signs(seed, 200, 2.7)) {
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
    for (const grid of signs(seed, 400, 2.7)) {
      const ink = grid.flat().reduce((a, b) => a + b, 0) / (across * down);
      assert.ok(ink > 0.05 && ink < 0.85, `ink ${ink}`);
      for (let j = 0; j < down; j++) {
        for (let i = 0; i < across; i++) {
          if (!grid[j][i]) continue;
          let beside = 0;
          for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) beside += (grid[b] || [])[a] || 0;
          assert.ok(beside > 1, 'a pixel of ink alone');
        }
      }
    }
  }
});

test('it is round: about its middle, and at its roundest a circle as tall as the box', () => {
  for (const seed of SEEDS) {
    const film = signs(seed, 300, 2.7);
    const breadths = film.map(breadth);
    // never taller than wide, and often a circle, never drawn out sideways
    assert.ok(breadths.every((w) => w >= down * 0.6), 'a sign narrower than it is tall');
    assert.ok(breadths.filter((w) => w <= down + 1).length > film.length * 0.2, 'seldom a circle');
    // the ink's middle is the box's middle
    for (const grid of film) {
      let sx = 0, sy = 0, n = 0;
      grid.forEach((row, j) => row.forEach((on, i) => { if (on) { sx += i; sy += j; n++; } }));
      assert.ok(Math.abs(sx / n - (across - 1) / 2) < 1e-9 && Math.abs(sy / n - (down - 1) / 2) < 1e-9);
    }
  }
});

test('it changes slowly, a little at a time', () => {
  const step = (frames * 70) / 1000;
  for (const seed of SEEDS) {
    const film = signs(seed, 1500, step);
    let changed = 0, pixels = 0;
    for (let i = 1; i < film.length; i++) {
      const d = differ(film[i], film[i - 1]);
      if (d) changed++;
      pixels += d;
      assert.ok(d < across * down * 0.1, `a jump of ${d} pixels`);
    }
    // it moved "way too fast" at about 130 pixels a second
    const second = pixels / (film.length * step);
    assert.ok(second < 40, `${second} pixels a second`);
    assert.ok(changed > film.length * 0.1, `only ${changed} of ${film.length} frames changed`);
  }
});

test('there are many kinds of sign', () => {
  for (const seed of SEEDS) {
    // ten minutes of it, a look every two seconds
    const film = signs(seed, 300, 2);
    assert.ok(new Set(film.map(flat)).size > 250);
    assert.ok(new Set(film.map(breadth)).size > 6, 'always as wide');
    // no two looks a minute apart are nearly the same sign
    let near = 0;
    for (let i = 30; i < film.length; i++) if (differ(film[i], film[i - 30]) < 24) near++;
    assert.ok(near < film.length * 0.1, `${near} looks like the one a minute before`);
  }
  // how many lobes a rim has is picked again and again: over time, most of the picks' range
  const picks = new Set();
  for (let t = 0; t < 3000; t += 5) picks.add(Math.floor(signAt(7, t, every).picks[PART.rimDeep] * 10));
  assert.ok(picks.size >= 7, `only ${picks.size} tenths of the picks' range`);
});

test('what is counted in whole numbers is picked again only while it is not there to see', () => {
  const step = 0.05;
  for (const seed of SEEDS) {
    let last = signAt(seed, 0, every);
    for (let t = step; t < 900; t += step) {
      const now = signAt(seed, t, every);
      for (const i of Object.keys(FROM).map(Number)) {
        if (now.picks[i] === last.picks[i]) continue;
        // the part was at nothing on one side of the change, or as good as
        const least = Math.min(now.parts[i], last.parts[i]);
        assert.ok(least < FROM[i] + 0.002, `part ${i} picked again at ${least}, there from ${FROM[i]}`);
      }
      last = now;
    }
  }
});

test('the same seed and time give the same sign; another seed, another', () => {
  assert.equal(signAt(3, 12.5, every).parts.length, PARTS);
  assert.equal(signAt(3, 12.5, every).picks.length, PARTS);
  assert.equal(flat(sign(3, 12.5)), flat(sign(3, 12.5)));
  assert.notEqual(flat(sign(3, 12.5)), flat(sign(4, 12.5)));
});
