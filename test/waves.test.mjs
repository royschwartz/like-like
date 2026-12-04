import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { newSea, advance, waveGrid, surface, seaFor, SEA } from '../esoteric/waves.js';

// The waves at the end of the stat row (December 4): "there should just be a single line a
// waves, black and white", cut "with the black in a way that suggests motion", "below the waves
// may be some subwaves that are briefly captured in the light", "the waves should get stronger
// and fiercer if your mood shifts", "going through very calm (but still moving)". Then: "I want
// them to individually rise and fall more movement and change", "should undulate", "go from very
// calm to violent", "ripples in a cup and the water starts moving and boiling but sometimes is
// clam and gentle like a placid lake".

const { across, down, frames } = CONFIG.waves;
const STEP = (70 * frames) / 1000; // seconds from one picture to the next
const SEEDS = [1, 7, 23, 99, 1234, 98765];

// the sea for a seed after some seconds in one mood, a picture's time at a time
function seaAt(seed, mood, seconds) {
  let sea = newSea(seed);
  for (let t = 0; t < seconds - 1e-9; t += STEP) sea = advance(sea, STEP, mood, down);
  return sea;
}
const picture = (seed, mood, seconds) => waveGrid(seaAt(seed, mood, seconds), mood, across, down);
const inked = (grid) => grid.flat().reduce((n, v) => n + v, 0);
const same = (a, b) => a.every((row, j) => row.every((v, i) => v === b[j][i]));
// the row of the highest ink, and of the lowest, in the part of the picture the line is in
const topInk = (grid) => grid.findIndex((row) => row.includes(1));

test('the waves are one bit, the size asked for, and never nothing or everything', () => {
  for (const seed of SEEDS) {
    for (const mood of [0, 0.3, 0.6, 1]) {
      for (const seconds of [0, 1, 7.3, 40]) {
        const grid = picture(seed, mood, seconds);
        assert.equal(grid.length, down);
        for (const row of grid) {
          assert.equal(row.length, across);
          for (const v of row) assert.ok(v === 0 || v === 1);
        }
        const n = inked(grid);
        assert.ok(n >= across / 4, `seed ${seed}, mood ${mood}, ${seconds}s: ${n} pixels of ink`);
        assert.ok(n <= (across * down) / 3, `seed ${seed}, mood ${mood}, ${seconds}s: ${n} pixels of ink`);
      }
    }
  }
});

test('the same sea, time and mood make the same picture', () => {
  assert.ok(same(picture(7, 0.4, 12), picture(7, 0.4, 12)));
  assert.ok(!same(picture(7, 0.4, 12), picture(8, 0.4, 12)));
});

test('very calm, the waves still move', () => {
  for (const seed of SEEDS) {
    let sea = seaAt(seed, 0, 3);
    let changes = 0;
    let last = waveGrid(sea, 0, across, down);
    for (let n = 0; n < 40; n++) {
      sea = advance(sea, STEP, 0, down);
      const now = waveGrid(sea, 0, across, down);
      if (!same(now, last)) changes++;
      last = now;
    }
    // most pictures differ from the one before, over about five seconds
    assert.ok(changes >= 20, `seed ${seed}: ${changes} of 40 pictures changed`);
  }
});

test('the fiercer the mood, the higher, faster and thicker the waves', () => {
  for (const seed of SEEDS) {
    const high = (mood) => {
      let sum = 0;
      for (let t = 2; t < 12; t += 0.7) sum += topInk(picture(seed, mood, t));
      return sum;
    };
    const calm = high(0);
    const uneasy = high(0.5);
    const fierce = high(1);
    assert.ok(uneasy < calm && fierce < uneasy, `seed ${seed}: the highest ink at rows ${calm}, ${uneasy}, ${fierce} (summed)`);
    const ink = (mood) => {
      let sum = 0;
      for (let t = 2; t < 12; t += 0.7) sum += inked(picture(seed, mood, t));
      return sum;
    };
    assert.ok(ink(1) > ink(0) * 1.5, `seed ${seed}: no more ink when fierce`);
  }
  assert.ok(seaFor(1).fast > seaFor(0.5).fast && seaFor(0.5).fast > seaFor(0).fast);
  assert.ok(seaFor(0).fast > 0, 'calm, it still rolls');
});

test('the line is cut: gaps in it, thick strokes and thin', () => {
  for (const mood of [0, 0.5, 1]) {
    let columns = 0;
    let empty = 0;
    let thick = 0;
    let thin = 0;
    for (const seed of SEEDS) {
      for (let t = 2; t < 20; t += 1.3) {
        const sea = seaAt(seed, mood, t);
        const grid = waveGrid(sea, mood, across, down);
        // the line is in the rows down to a little under its troughs; the rest is the glints'
        const s = seaFor(mood, down);
        const under = Math.min(down, Math.ceil(s.level + s.high * 1.3 + 3));
        for (let i = 0; i < across; i++) {
          let n = 0;
          for (let j = 0; j < under; j++) n += grid[j][i];
          columns++;
          if (n === 0) empty++;
          else if (n === 1) thin++;
          else if (n >= 3) thick++;
        }
      }
    }
    assert.ok(empty / columns > 0.05, `mood ${mood}: gaps in ${((100 * empty) / columns).toFixed(1)}% of it`);
    assert.ok(empty / columns < 0.45, `mood ${mood}: gaps in ${((100 * empty) / columns).toFixed(1)}% of it`);
    assert.ok(thin / columns > 0.1, `mood ${mood}: thin in ${((100 * thin) / columns).toFixed(1)}% of it`);
    if (mood > 0) assert.ok(thick / columns > 0.05, `mood ${mood}: thick in ${((100 * thick) / columns).toFixed(1)}% of it`);
  }
});

test('pieces of other waves show under the line, and only for a moment', () => {
  for (const mood of [0, 0.5, 1]) {
    const s = seaFor(mood, down);
    const from = Math.min(down - 1, Math.ceil(s.level + s.high * 1.3 + 3));
    let shown = 0;
    let pictures = 0;
    let longest = 0;
    for (const seed of SEEDS) {
      let sea = seaAt(seed, mood, 2);
      // how long a pixel under the line stays ink at most
      const since = Array.from({ length: down }, () => new Array(across).fill(0));
      for (let n = 0; n < 200; n++) {
        sea = advance(sea, STEP, mood, down);
        const grid = waveGrid(sea, mood, across, down);
        let any = false;
        for (let j = from; j < down; j++) {
          for (let i = 0; i < across; i++) {
            since[j][i] = grid[j][i] ? since[j][i] + 1 : 0;
            if (grid[j][i]) any = true;
            longest = Math.max(longest, since[j][i]);
          }
        }
        pictures++;
        if (any) shown++;
      }
    }
    assert.ok(shown / pictures > 0.25, `mood ${mood}: something under the line in ${((100 * shown) / pictures).toFixed(0)}% of pictures`);
    assert.ok(longest * STEP <= SEA.glintFor[0] + 0.5, `mood ${mood}: a pixel under the line stayed ${(longest * STEP).toFixed(2)}s`);
  }
});

test('a change of mood changes how the sea goes on, never where it is', () => {
  const sea = seaAt(5, 0.2, 9);
  for (const mood of [0, 1]) {
    const still = advance(sea, 0, mood, down);
    assert.deepEqual(still, sea);
  }
  // and the picture a moment after a scare is close to the one before it: no jump
  const before = waveGrid(sea, 0.2, across, down);
  const after = waveGrid(advance(sea, STEP, 0.25, down), 0.25, across, down);
  let differ = 0;
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) if (before[j][i] !== after[j][i]) differ++;
  assert.ok(differ < inked(before), `${differ} pixels changed of ${inked(before)} of ink`);
});

test('no specks: no pixel of ink with none beside it', () => {
  for (const seed of SEEDS) {
    for (const mood of [0, 0.5, 1]) {
      const grid = picture(seed, mood, 6.2);
      for (let j = 0; j < down; j++) {
        for (let i = 0; i < across; i++) {
          if (!grid[j][i]) continue;
          let beside = 0;
          for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) if ((a !== i || b !== j) && grid[b]?.[a]) beside++;
          assert.ok(beside > 0, `seed ${seed}, mood ${mood}: a speck at ${i}, ${j}`);
        }
      }
    }
  }
});

test('each wave rises and falls where it stands, and not to the same height twice', () => {
  for (const seed of SEEDS) {
    for (const mood of [0.3, 0.7, 1]) {
      const s = seaFor(mood, down);
      let sea = seaAt(seed, mood, 2);
      const here = []; // the water's height at one place, over four rises and falls
      const highest = []; // and the highest it stands anywhere in the picture
      for (let n = 0; n < Math.ceil((4 * s.beat) / STEP); n++) {
        sea = advance(sea, STEP, mood, down);
        const rise = surface(sea, mood, across, down);
        here.push(rise(across / 2));
        let top = -Infinity;
        for (let x = 0; x <= across; x++) top = Math.max(top, rise(x));
        highest.push(top);
      }
      // the place goes up and down by most of a wave's height, turning round again and again
      const range = Math.max(...here) - Math.min(...here);
      assert.ok(range > s.high * 0.8, `seed ${seed}, mood ${mood}: one place moved ${range.toFixed(2)} of ${s.high.toFixed(2)}`);
      let turns = 0;
      for (let i = 2; i < here.length; i++) if ((here[i] - here[i - 1]) * (here[i - 1] - here[i - 2]) < 0) turns++;
      assert.ok(turns >= 3, `seed ${seed}, mood ${mood}: it turned ${turns} times`);
      // the highest crest is not one height carried along: it changes
      const change = Math.max(...highest) - Math.min(...highest);
      assert.ok(change > s.high * 0.2, `seed ${seed}, mood ${mood}: the highest crest changed by ${change.toFixed(2)}`);
    }
  }
});

test('placid, the water is nearly flat; violent, it takes most of the picture, and quicker', () => {
  // from the highest the water stands to the lowest, at any one moment, at most over some seconds
  const reach = (mood) => {
    let most = 0;
    for (const seed of SEEDS) {
      let sea = seaAt(seed, mood, 1);
      for (let n = 0; n < 80; n++) {
        sea = advance(sea, STEP, mood, down);
        const rise = surface(sea, mood, across, down);
        let top = -Infinity;
        let low = Infinity;
        for (let x = 0; x <= across; x++) {
          top = Math.max(top, rise(x));
          low = Math.min(low, rise(x));
        }
        most = Math.max(most, top - low);
      }
    }
    return most;
  };
  const placid = reach(0);
  const violent = reach(1);
  assert.ok(placid <= down * 0.2, `placid, it reaches ${placid.toFixed(1)} of ${down} pixels`);
  assert.ok(violent >= down * 0.55, `violent, it reaches ${violent.toFixed(1)} of ${down} pixels`);
  assert.ok(seaFor(1).beat < seaFor(0).beat / 4, 'violent, a wave rises and falls at least four times as quickly');
});
