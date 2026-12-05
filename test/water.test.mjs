// The water (esoteric/water.js): a real fluid in a tank, seen from the side
// (December 4: "Can you build a 2d real simulation of waves using physics"). It is in the
// game since later that day (sea.js); these hold what that leans on.

import test from 'node:test';
import assert from 'node:assert/strict';
import { Water, STIR, stirFor, newStir, stir, knock } from '../esoteric/water.js';

// a small tank, so the tests are quick
const SMALL = { across: 40, down: 20 };
const rms = (w) => Math.sqrt(w.stirred());
const middle = (w) => {
  let sum = 0;
  for (let p = 0; p < w.n; p++) sum += w.pos[2 * p + 1] - w.h;
  return sum / w.n;
};
const inside = (w) => {
  const lo = w.h;
  const hiX = (w.nx - 1) * w.h;
  const hiY = (w.ny - 1) * w.h;
  for (let p = 0; p < w.n; p++) {
    const x = w.pos[2 * p];
    const y = w.pos[2 * p + 1];
    if (!(x >= lo && x <= hiX && y >= lo && y <= hiY)) return false;
    if (!Number.isFinite(w.vel[2 * p]) || !Number.isFinite(w.vel[2 * p + 1])) return false;
  }
  return true;
};
const run = (w, secs, mood = null, st = null) => {
  let most = 0;
  let sum = 0;
  const steps = Math.round(secs / w.o.step);
  for (let k = 0; k < steps; k++) {
    const pull = mood == null ? { ax: 0, ay: 0 } : stir(st, mood, w);
    if (mood == null) w.blow.fill(0);
    w.step(pull.ax, pull.ay);
    const e = w.stirred();
    most = Math.max(most, e);
    sum += e;
  }
  return { most: Math.sqrt(most), mean: Math.sqrt(sum / steps) };
};

test('still water, left alone, stays still', () => {
  const w = new Water(SMALL, 3);
  const was = middle(w);
  run(w, 4);
  assert.ok(rms(w) < 0.01, `it moves: ${rms(w)}`);
  assert.ok(Math.abs(middle(w) - was) < 0.5 * w.h, 'it has risen or sunk');
  assert.ok(inside(w));
});

test('knocked, it sloshes, and settles by itself', () => {
  const w = new Water(SMALL, 3);
  const st = newStir(3);
  knock(st, 1, 1);
  // (the knock is in the stir; a mood below placid's adds nothing else to speak of)
  const hit = run(w, 1.5, 0, st);
  assert.ok(hit.most > 0.25, `the knock did not move it: ${hit.most}`);
  run(w, 40);
  assert.ok(rms(w) < 0.06, `it has not settled: ${rms(w)}`);
  assert.ok(inside(w));
});

test('it keeps its water through a storm', () => {
  const w = new Water(SMALL, 5);
  const st = newStir(5);
  const was = middle(w);
  run(w, 20, 1, st);
  assert.ok(inside(w), 'water left the tank, or a number went wrong');
  run(w, 30);
  // (settled, the particles lie a little looser than they were packed)
  assert.ok(Math.abs(middle(w) - was) / was < 0.12, `its level has changed: ${was} to ${middle(w)}`);
});

test('the more violent the mood, the more the water moves; placid, it still moves a little', () => {
  const moved = [0, 0.5, 1].map((mood) => {
    const w = new Water(SMALL, 9);
    const st = newStir(9);
    run(w, 6, mood, st);
    return run(w, 20, mood, st).mean;
  });
  // ("it should be much more placid": it barely moves, and it does move)
  assert.ok(moved[0] > 0.001, `placid water is dead still: ${moved[0]}`);
  assert.ok(moved[0] < 0.02, `placid water is not placid: ${moved[0]}`);
  assert.ok(moved[1] > moved[0] * 2 && moved[2] > moved[1] * 1.2, `not rising with the mood: ${moved}`);
});

test('the same seed, the same water', () => {
  const go = () => {
    const w = new Water(SMALL, 11);
    const st = newStir(11);
    run(w, 5, 0.7, st);
    return Array.from(w.pos.subarray(0, 40));
  };
  assert.deepEqual(go(), go());
});

test('every number of the stirring has a placid, a violent and a bend', () => {
  for (const [name, v] of Object.entries(STIR)) {
    assert.equal(v.length, 3, name);
    assert.ok(v.every(Number.isFinite), name);
  }
  assert.ok(Math.abs(stirFor(0).rock - STIR.rock[0]) < 1e-9);
  assert.ok(Math.abs(stirFor(1).rock - STIR.rock[1]) < 1e-9);
});

test('the picture of still water is water below its level and air above, up to the walls', () => {
  const w = new Water(SMALL, 3);
  run(w, 1);
  const px = 2;
  const pic = w.picture(px, 2.2);
  assert.equal(pic.across, SMALL.across * px);
  assert.equal(pic.down, SMALL.down * px);
  const level = (w.level / w.h) * px; // pixels of water, from the floor
  for (const a of [0, 1, Math.floor(pic.across / 2), pic.across - 2, pic.across - 1]) {
    let top = pic.down;
    for (let b = 0; b < pic.down; b++) {
      if (pic.ink[b * pic.across + a] > 0.45) {
        top = b;
        break;
      }
    }
    const high = pic.down - top;
    assert.ok(Math.abs(high - level) <= 2.5, `column ${a}: the water is ${high} pixels high, not ${level}`);
    // and no holes under it
    for (let b = top; b < pic.down; b++) assert.ok(pic.ink[b * pic.across + a] > 0.45, `a hole at ${a}, ${b}`);
  }
});

test('it sloshes in real water’s time', () => {
  // real water in a tank rocks from wall to wall at a rate known from its depth and the
  // tank's width (w² = g k tanh(k d), k = π / width); pushed and left alone, this does too
  // (free of the tank's rub, which the theory leaves out, and in fine steps: at the game's own
  // coarser step it sloshes a little slower)
  const w = new Water({ across: 60, down: 30, wide: 1, rub: 0, step: 1 / 120 }, 7);
  const dt = w.o.step;
  for (let k = 0; k < 6; k++) w.step(0.25 / (6 * dt), 0);
  const xs = [];
  const steps = Math.round(10 / dt);
  for (let k = 0; k < steps; k++) {
    w.step(0, 0);
    let sum = 0;
    for (let p = 0; p < w.n; p++) sum += w.pos[2 * p];
    xs.push(sum / w.n);
  }
  const mean = xs.reduce((a, b) => a + b, 0) / steps;
  let best = 0;
  let found = 0;
  for (let T = 0.8; T <= 3; T += 0.01) {
    let re = 0;
    let im = 0;
    for (let k = 0; k < steps; k++) {
      const turn = (2 * Math.PI * k * dt) / T;
      re += (xs[k] - mean) * Math.cos(turn);
      im += (xs[k] - mean) * Math.sin(turn);
    }
    if (re * re + im * im > best) {
      best = re * re + im * im;
      found = T;
    }
  }
  const real = (2 * Math.PI) / w.sloshRate(1);
  assert.ok(Math.abs(found / real - 1) < 0.08, `it sloshes once in ${found} s; real water would in ${real} s`);
});
