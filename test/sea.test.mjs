// The water at the end of the stat row (esoteric/sea.js; December 4): "Can you build a 2d real
// simulation of waves using physics", "then we bring it into the game, stylezed if necessary",
// "try to do it with 1 bit particles", "only the highest particles should be visible",
// "gradually less dense as we go towards the bottom", and, with the numbers he had set on the
// water study, "I LIKE THESE SETTINGS PUT THEM INTO THE GAME, 1 pixel for cell so you may have
// to change the dimensions crop stuff out you know". The water itself is tested in
// water.test.mjs; this is the picture the game shows of it.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { WATER, STIR } from '../esoteric/water.js';
import { newSea, advance, jolt, seaGrid } from '../esoteric/sea.js';

const { across, down, left, top, speed } = CONFIG.water;
const copy = (sea) => Uint8Array.from(seaGrid(sea));
const inked = (grid) => grid.reduce((sum, v) => sum + v, 0);
// the row of the highest particle in each column (the picture's height where there is none)
const tops = (grid) => {
  const out = [];
  for (let i = 0; i < across; i++) {
    let j = 0;
    while (j < down && !grid[j * across + i]) j++;
    out.push(j);
  }
  return out;
};
const differ = (a, b) => a.reduce((sum, v, c) => sum + (v !== b[c] ? 1 : 0), 0);

test('his numbers from the water study are the game’s', () => {
  assert.equal(WATER.across, 64);
  assert.equal(WATER.down, 32);
  assert.equal(WATER.fill, 0.36);
  assert.equal(WATER.splash, 0.6);
  assert.deepEqual(STIR.rockTime.slice(0, 2), [0.47, 0.59]);
  assert.equal(CONFIG.water.smooth, 0.7);
  assert.equal(CONFIG.water.edge, 0.7);
  assert.equal(CONFIG.water.deep, 2.25);
  assert.equal(CONFIG.water.thin, 9);
  assert.equal(CONFIG.water.bend, 2.3);
  assert.equal(speed, 0.2);
});

test('one pixel a cell: the picture is a part of the tank, its walls cropped off, all the water’s depth in it', () => {
  assert.ok(across <= WATER.across && down <= WATER.down);
  assert.equal(left * 2 + across, WATER.across, 'as much off the right as the left');
  assert.ok(top + down >= WATER.down, 'down to the tank’s floor, or past it');
  assert.ok(left > 0, 'the walls are out of sight');
  // and it is the tank's own cells: the same particles, moved over
  const sea = newSea(5);
  advance(sea, 30, 0.6);
  const grid = copy(sea);
  const mask = sea.pic.mask;
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) assert.equal(grid[j * across + i], j + top < WATER.down ? mask[(j + top) * WATER.across + i + left] : 0);
  }
});

test('the picture is one bit, the size asked for, and never nothing or everything', () => {
  for (const mood of [0, 0.3, 0.7, 1]) {
    const sea = newSea(3);
    for (let k = 0; k < 8; k++) {
      advance(sea, 6, mood);
      const grid = seaGrid(sea);
      assert.equal(grid.length, across * down);
      assert.ok(grid.every((v) => v === 0 || v === 1));
      const part = inked(grid) / grid.length;
      assert.ok(part > 0.08 && part < 0.6, `mood ${mood}: ${part} of it is ink`);
    }
  }
});

test('only the highest particles show, and fewer the deeper: dense at the top of the water, none at its foot', () => {
  const sea = newSea(9);
  advance(sea, 40, 0.05);
  const grid = copy(sea);
  const line = tops(grid);
  let high = 0;
  let low = 0;
  for (let i = 0; i < across; i++) {
    for (let j = line[i]; j < Math.min(down, line[i] + 3); j++) high += grid[j * across + i];
    for (let j = WATER.down - top - 3; j < WATER.down - top; j++) low += grid[j * across + i];
  }
  assert.ok(high / (across * 3) > 0.85, `the top three rows of the water are nearly all ink (${high / (across * 3)})`);
  assert.ok(low / (across * 3) < 0.12, `the last three rows are nearly none (${low / (across * 3)})`);
});

test('the same seed makes the same water and the same picture', () => {
  const a = newSea(21);
  const b = newSea(21);
  advance(a, 20, 0.5);
  advance(b, 20, 0.5);
  assert.deepEqual(copy(a), copy(b));
});

test('very calm, the water still moves', () => {
  const sea = newSea(11);
  advance(sea, 60, 0);
  let changed = 0;
  let before = copy(sea);
  for (let k = 0; k < 10; k++) {
    advance(sea, 1, 0);
    const now = copy(sea);
    changed += differ(before, now);
    before = now;
  }
  assert.ok(changed / 10 > 15, `${changed / 10} pixels change in a second`);
});

test('placid, the water is nearly level; violent, it rises and falls over much of the picture', () => {
  const reach = (mood) => {
    const sea = newSea(11);
    advance(sea, 90, mood);
    let least = down;
    let most = 0;
    for (let k = 0; k < 40; k++) {
      advance(sea, 2, mood);
      for (const j of tops(seaGrid(sea))) {
        least = Math.min(least, j);
        most = Math.max(most, j);
      }
    }
    return most - least;
  };
  const placid = reach(0);
  const violent = reach(1);
  assert.ok(placid <= 4, `placid, its top keeps within ${placid} rows`);
  assert.ok(violent >= down * 0.5, `violent, over ${violent}`);
  // (a level line at rest is about the middle of the picture)
  const still = tops(copy(newSea(1)));
  assert.ok(still.every((j) => j > down * 0.38 && j < down * 0.56), `still water’s line is at row ${still[0]} of ${down}`);
});

test('the water’s time is a part of ours, in whole steps, and never more than asked at once', () => {
  const sea = newSea(2);
  const each = Math.round(speed / WATER.step);
  assert.equal(advance(sea, 1, 0), each, 'a second of ours');
  let steps = 0;
  for (let k = 0; k < 100; k++) steps += advance(sea, 0.07, 0);
  assert.ok(Math.abs(steps - 7 * each) <= 1, 'a picture at a time, it comes to the same');
  assert.equal(advance(sea, 10, 0, { most: 6 }), 6, 'a slow phone: the water goes slower');
  assert.equal(advance(sea, 0, 0, { most: 6 }), 0, 'and does not make it up after');
});

test('a fright knocks the tank at once', () => {
  const calm = newSea(4);
  const hit = newSea(4);
  jolt(hit, 0.5);
  advance(calm, 3, 0.5);
  advance(hit, 3, 0.5);
  assert.ok(hit.water.stirred() > calm.water.stirred() * 2, `${hit.water.stirred()} against ${calm.water.stirred()}`);
  const none = newSea(4);
  jolt(none, -0.3); // a mood that fell knocks nothing
  advance(none, 3, 0.5);
  assert.equal(none.water.stirred(), calm.water.stirred());
});

// "the waves I feel like rock too much, they should settle down faster"
test('a slosh dies down quickly: after a fright the water rocks over, back, and is level in seconds', () => {
  // how far the line leans: its top on the right third less the left, in pixels
  const lean = (grid) => {
    const line = tops(grid);
    const third = Math.floor(across / 3);
    let sum = 0;
    for (let i = 0; i < third; i++) sum += line[i] - line[across - 1 - i];
    return sum / third;
  };
  const sea = newSea(11);
  advance(sea, 40, 0.05);
  jolt(sea, 0.3);
  let most = 0;
  let late = 0;
  for (let s = 1; s <= 40; s++) {
    advance(sea, 1, 0.05);
    const now = Math.abs(lean(seaGrid(sea)));
    if (s <= 5) most = Math.max(most, now);
    if (s > 12) late = Math.max(late, now);
  }
  assert.ok(most > 2, `the fright shows: it leans ${most} pixels`);
  assert.ok(late < 1.2, `and twelve seconds on it never leans a pixel or so again (${late})`);
  assert.ok(WATER.rub > 0);
});

test('the game’s page shows the water, and the rule-made waves only when a study asks', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /<script type="module" src="esoteric\/sea\.js/);
  assert.doesNotMatch(page, /<script[^>]*src="esoteric\/waves\.js/);
  const sea = readFileSync(new URL('../esoteric/sea.js', import.meta.url), 'utf8');
  assert.match(sea, /ask === 'rule'\) import\('\.\/waves\.js/);
  const waves = readFileSync(new URL('../esoteric/waves.js', import.meta.url), 'utf8');
  assert.match(waves, /waves=rule/);
});
