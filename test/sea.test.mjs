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
import { newSea, advance, jolt, seaGrid, tankFor } from '../esoteric/sea.js';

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
// the picture with nothing thinned at the top or the sides, where the water's own line is plain
const PLAIN = { ...CONFIG.water, rise: 0, side: 0 };
const differ = (a, b) => a.reduce((sum, v, c) => sum + (v !== b[c] ? 1 : 0), 0);

test('his numbers from the water study are the game’s', () => {
  // his tank was 64 across, a metre; since December 5 it is longer, 95, its cells as big
  assert.equal(WATER.across, 95);
  assert.equal(WATER.wide / WATER.across, 1 / 64);
  assert.equal(WATER.down, 32);
  assert.equal(WATER.fill, 0.36);
  assert.equal(WATER.splash, 0.6);
  assert.deepEqual(STIR.rockTime.slice(0, 2), [0.47, 0.59]);
  assert.equal(CONFIG.water.smooth, 0.7);
  assert.equal(CONFIG.water.edge, 0.7);
  // "I actually like this, it's very soft"
  assert.equal(CONFIG.water.rise, 3);
  assert.equal(CONFIG.water.deep, 0.25);
  assert.equal(CONFIG.water.thin, 5);
  assert.equal(CONFIG.water.side, 49); // his 31 of 52, for a picture 83 across
  assert.equal(CONFIG.water.bend, 2.3);
  // "let's set it to 200 ms actually": a picture every 200, which is two steps of the water
  assert.equal(CONFIG.water.every, 200);
  assert.equal(WATER.step, 0.02);
  assert.equal(Math.round(((CONFIG.water.every / 1000) * speed) / WATER.step), 2);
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
      assert.ok(part > 0.004 && part < 0.6, `mood ${mood}: ${part} of it is ink`);
    }
  }
});

// "the pixels at the sides should taper like they do at the bottom and also the pixels at the
// top, taper everywhere"
test('only the highest particles show, and they taper everywhere: toward the top, the foot and either side', () => {
  assert.ok(CONFIG.water.rise > 0 && CONFIG.water.side > 0 && CONFIG.water.thin > 0, 'the game’s water tapers every way');
  // (how it tapers is looked at on numbers of its own, with a solid middle to compare with: the
  // game's own are his, and so soft that nowhere is every particle shown)
  const BOLD = { ...CONFIG.water, rise: 2, deep: 2.25, thin: 9, side: 8, bend: 2.3 };
  const { side } = BOLD;
  // many pictures of calm water, laid over each other: how often each pixel is ink
  const often = new Float64Array(across * down);
  const sea = newSea(9);
  advance(sea, 40, 0.05);
  const shots = 30;
  for (let k = 0; k < shots; k++) {
    advance(sea, 3, 0.05);
    const grid = seaGrid(sea, BOLD);
    for (let c = 0; c < grid.length; c++) often[c] += grid[c] / shots;
  }
  const row = (j, from = Math.ceil(side), to = across - Math.ceil(side)) => {
    let sum = 0;
    for (let i = from; i < to; i++) sum += often[j * across + i];
    return sum / (to - from);
  };
  // the row with most ink in it, away from the sides
  let best = 0;
  for (let j = 1; j < down; j++) if (row(j) > row(best)) best = j;
  assert.ok(row(best) > 0.8, `in its middle nearly every pixel is ink (${row(best)})`);
  let first = 0;
  while (row(first) < 0.02) first++;
  assert.ok(first < best && row(first) < row(best) * 0.6, `the top row of it is thinner (${row(first)} at row ${first}, ${row(best)} at row ${best})`);
  const foot = WATER.down - top - 1;
  assert.ok(row(foot) < 0.08 && row(foot - 1) < 0.12, `at its foot nearly none (${row(foot)})`);
  for (let j = best + 2; j <= foot; j++) assert.ok(row(j) <= row(j - 1) + 0.03, `thinner the deeper, row ${j}`);
  // across the densest row: thin at either edge of the picture, thickening inward
  const at = (i) => (often[best * across + i] + often[(best + 1) * across + i]) / 2;
  const mid = row(best);
  for (const i of [0, across - 1]) assert.ok(at(i) < mid * 0.25, `nearly none at the very edge (${at(i)} at ${i})`);
  for (const i of [2, across - 3]) assert.ok(at(i) < mid * 0.75, `and thin near it (${at(i)} at ${i})`);
  // with no tapering asked for, the top and the sides are whole again
  const plain = { ...BOLD, rise: 0, side: 0 };
  const grid = seaGrid(sea, plain);
  let edge = 0;
  for (let j = 0; j < down; j++) edge += grid[j * across] + grid[j * across + across - 1];
  assert.ok(edge >= 4, 'no taper, and the sides have their particles');
});

test('a wider picture is a longer tank of the same water, a cell the same size', () => {
  const tank = tankFor();
  assert.equal(tank.across, WATER.across, 'the game’s own tank is the water’s');
  assert.equal(tank.wide, WATER.wide);
  const long = { ...CONFIG.water, across: 200 };
  const far = tankFor(long);
  assert.equal(far.across, 200 + 2 * left);
  assert.ok(Math.abs(far.wide / far.across - WATER.wide / WATER.across) < 1e-12, 'a cell is as big');
  assert.equal(far.down, WATER.down);
  const sea = newSea(6, long);
  assert.ok(sea.water.n > newSea(6).water.n * (far.across / tank.across) * 0.9, 'and holds as much more water');
  advance(sea, 20, 0.6);
  const grid = seaGrid(sea, long);
  assert.equal(grid.length, 200 * down);
  const part = inked(grid) / grid.length;
  assert.ok(part > 0.004 && part < 0.6, `${part} of it is ink`);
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
  // ("it should be much more placid": a particle or so shifts in a second, no more)
  assert.ok(changed / 10 >= 0.4, `${changed / 10} pixels change in a second`);
  assert.ok(changed / 10 < 8, `and no more than a few (${changed / 10})`);
});

test('placid, the water is nearly level; violent, it rises and falls over much of the picture', () => {
  const reach = (mood) => {
    const sea = newSea(11);
    advance(sea, 90, mood);
    let least = down;
    let most = 0;
    for (let k = 0; k < 40; k++) {
      advance(sea, 2, mood);
      for (const j of tops(seaGrid(sea, PLAIN))) {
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
  const still = tops(seaGrid(newSea(1), PLAIN));
  assert.ok(still.every((j) => j > down * 0.38 && j < down * 0.56), `still water’s line is at row ${still[0]} of ${down}`);
});

test('the water’s time is a part of ours, in whole steps, and never more than asked at once', () => {
  const sea = newSea(2);
  const each = Math.floor(speed / WATER.step + 1e-9);
  assert.equal(advance(sea, 1, 0), each, 'a second of ours');
  let steps = 0;
  for (let k = 0; k < 100; k++) steps += advance(sea, 0.07, 0);
  assert.ok(Math.abs(steps - (7 * speed) / WATER.step) <= 1, 'a picture at a time, it comes to the same');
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
    const now = Math.abs(lean(seaGrid(sea, PLAIN)));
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
