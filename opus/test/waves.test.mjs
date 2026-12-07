import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { newSea, advance, waveGrid, surface, lights, seaFor } from '../esoteric/waves.js';

// The waves at the end of the stat row (December 4): "there should just be a single line a
// waves, black and white", cut "with the black in a way that suggests motion", "the waves should
// get stronger and fiercer if your mood shifts", "going through very calm (but still moving)".
// Then: "I want them to individually rise and fall more movement and change", "should undulate",
// "go from very calm to violent", "ripples in a cup and the water starts moving and boiling but
// sometimes is clam and gentle like a placid lake". Then: "The waves still look unnatural and
// there shouldn't be a wave underneath", "Maybe the light is in the water is weird shouldn't
// jump around so much, be thinner".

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
// the rows the water's line can be in: down to a little under its lowest
const lineRows = (mood) => {
  const s = seaFor(mood, down);
  return Math.min(down, Math.ceil(s.level + s.high * 1.2 + 2));
};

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
        assert.ok(n >= across / 2, `seed ${seed}, mood ${mood}, ${seconds}s: ${n} pixels of ink`);
        assert.ok(n <= (across * down) / 3, `seed ${seed}, mood ${mood}, ${seconds}s: ${n} pixels of ink`);
      }
    }
  }
});

test('the same sea, time and mood make the same picture', () => {
  assert.ok(same(picture(7, 0.4, 12), picture(7, 0.4, 12)));
  assert.ok(!same(picture(7, 0.4, 12), picture(8, 0.4, 12)));
});

test('very calm, the water still moves', () => {
  for (const seed of SEEDS) {
    let sea = seaAt(seed, 0, 3);
    let changes = 0;
    let last = waveGrid(sea, 0, across, down);
    const pictures = Math.round(10 / STEP); // ten seconds
    for (let n = 0; n < pictures; n++) {
      sea = advance(sea, STEP, 0, down);
      const now = waveGrid(sea, 0, across, down);
      if (!same(now, last)) changes++;
      last = now;
    }
    // something changes more than once a second
    assert.ok(changes >= 12, `seed ${seed}: ${changes} of ${pictures} pictures changed`);
  }
});

test('placid, the water is nearly level; violent, it takes most of the picture, and is quicker', () => {
  // from the highest the water stands to the lowest, at any one moment, at most over some seconds
  const reach = (mood) => {
    let most = 0;
    for (const seed of SEEDS) {
      let sea = seaAt(seed, mood, 1);
      for (let n = 0; n < 160; n++) {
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
  const moving = reach(0.5);
  const violent = reach(1);
  assert.ok(placid <= down * 0.2, `placid, it reaches ${placid.toFixed(1)} of ${down} pixels`);
  assert.ok(moving > placid && violent > moving, `${placid.toFixed(1)}, ${moving.toFixed(1)}, ${violent.toFixed(1)}`);
  assert.ok(violent >= down * 0.5, `violent, it reaches ${violent.toFixed(1)} of ${down} pixels`);
  assert.ok(seaFor(1).beat < seaFor(0).beat / 1.8, 'violent, it rocks nearly twice as quickly');
  assert.ok(seaFor(1).kinds > seaFor(0).kinds, 'and has more, shorter, quicker waves in it');
});

test('each wave rises and falls where it stands, and not to the same height twice', () => {
  for (const seed of SEEDS) {
    for (const mood of [0.3, 0.7, 1]) {
      const s = seaFor(mood, down);
      let sea = seaAt(seed, mood, 2);
      const here = []; // the water's height at one place, over six rockings
      const highest = []; // and the highest it stands anywhere in the picture
      for (let n = 0; n < Math.ceil((6 * s.beat) / STEP); n++) {
        sea = advance(sea, STEP, mood, down);
        const rise = surface(sea, mood, across, down);
        here.push(rise(across * 0.3));
        let top = -Infinity;
        for (let x = 0; x <= across; x++) top = Math.max(top, rise(x));
        highest.push(top);
      }
      // the place goes up and down by a good part of the water's height, turning round again and again
      const range = Math.max(...here) - Math.min(...here);
      assert.ok(range > s.high * 0.6, `seed ${seed}, mood ${mood}: one place moved ${range.toFixed(2)} of ${s.high.toFixed(2)}`);
      let turns = 0;
      for (let i = 2; i < here.length; i++) if ((here[i] - here[i - 1]) * (here[i - 1] - here[i - 2]) < 0) turns++;
      assert.ok(turns >= 4, `seed ${seed}, mood ${mood}: it turned ${turns} times`);
      // the highest crest is not one height carried along: it changes
      const change = Math.max(...highest) - Math.min(...highest);
      assert.ok(change > s.high * 0.2, `seed ${seed}, mood ${mood}: the highest crest changed by ${change.toFixed(2)}`);
    }
  }
});

test('the water moves smoothly: from one picture to the next it never jumps', () => {
  for (const seed of SEEDS) {
    for (const mood of [0, 0.5, 1]) {
      const s = seaFor(mood, down);
      let sea = seaAt(seed, mood, 2);
      let before = surface(sea, mood, across, down);
      const moved = []; // how far the place that moved most went, picture by picture
      for (let n = 0; n < 200; n++) {
        sea = advance(sea, STEP, mood, down);
        const now = surface(sea, mood, across, down);
        let most = 0;
        for (let x = 0; x <= across; x += 2) most = Math.max(most, Math.abs(now(x) - before(x)));
        moved.push(most);
        before = now;
      }
      moved.sort((a, b) => a - b);
      // nearly always under six tenths of the water's height in one picture, and never its whole height
      const usual = moved[Math.floor(moved.length * 0.95)];
      assert.ok(usual <= Math.max(0.6, s.high * 0.6), `seed ${seed}, mood ${mood}: places move ${usual.toFixed(2)} in a picture`);
      assert.ok(moved.at(-1) <= Math.max(1, s.high * 0.8), `seed ${seed}, mood ${mood}: a place moved ${moved.at(-1).toFixed(2)} in one picture`);
    }
  }
});

test('the line is whole when placid and cut where it falls steeply; thick where it climbs', () => {
  const tally = (mood) => {
    let columns = 0;
    let empty = 0;
    let thick = 0;
    for (const seed of SEEDS) {
      for (let t = 2; t < 20; t += 1.3) {
        const grid = picture(seed, mood, t);
        const under = lineRows(mood);
        for (let i = 0; i < across; i++) {
          let n = 0;
          for (let j = 0; j < under; j++) n += grid[j][i];
          columns++;
          if (n === 0) empty++;
          else if (n >= 3) thick++;
        }
      }
    }
    return { gaps: empty / columns, thick: thick / columns };
  };
  const placid = tally(0);
  const moving = tally(0.5);
  const violent = tally(1);
  assert.ok(placid.gaps < 0.08, `placid: gaps in ${(100 * placid.gaps).toFixed(1)}% of it`);
  assert.ok(violent.gaps < 0.3, `violent: gaps in ${(100 * violent.gaps).toFixed(1)}% of it`);
  assert.ok(moving.thick > 0.03 && violent.thick > moving.thick, `thick in ${(100 * moving.thick).toFixed(1)}% moving, ${(100 * violent.thick).toFixed(1)}% violent`);
  // a thick stroke is where the water climbs toward the right, facing the light
  for (const seed of SEEDS) {
    const sea = seaAt(seed, 0.8, 5);
    const grid = waveGrid(sea, 0.8, across, down);
    const rise = surface(sea, 0.8, across, down);
    const under = lineRows(0.8);
    let climbing = 0;
    let falling = 0;
    for (let i = 2; i < across - 2; i++) {
      let n = 0;
      for (let j = 0; j < under; j++) n += grid[j][i];
      if (n < 4) continue;
      // (a stroke runs on a little over its crest)
      if (rise(i + 1) - rise(i) > 0 || rise(i) - rise(i - 2) > 0) climbing++;
      else falling++;
    }
    assert.ok(falling <= climbing * 0.15, `seed ${seed}: ${climbing} thick columns climbing, ${falling} falling`);
  }
});

test('the light under the line: thin, level, in its own places, coming and going slowly', () => {
  for (const mood of [0, 0.5, 1]) {
    for (const seed of SEEDS) {
      let sea = seaAt(seed, mood, 2);
      const places = lights(sea, mood, across, down).map((l) => ({ at: l.at, row: l.row }));
      let shown = 0;
      let last = lights(sea, mood, across, down).map((l) => l.long);
      const pictures = Math.round(20 / STEP);
      for (let n = 0; n < pictures; n++) {
        sea = advance(sea, STEP, mood, down);
        const now = lights(sea, mood, across, down);
        now.forEach((l, p) => {
          // it stays in its row, and sways no more than a few pixels about its place
          assert.equal(l.row, places[p].row);
          assert.ok(Math.abs(l.at - places[p].at) <= 4, `seed ${seed}, mood ${mood}: a stroke of light moved ${Math.abs(l.at - places[p].at).toFixed(1)}`);
          // it lengthens and shortens little by little: never there or gone at once
          assert.ok(Math.abs(l.long - last[p]) <= 1.2, `seed ${seed}, mood ${mood}: a stroke of light changed by ${Math.abs(l.long - last[p]).toFixed(2)} in one picture`);
          // under the water, in the picture
          assert.ok(l.row > seaFor(mood, down).level && l.row < down);
        });
        last = now.map((l) => l.long);
        if (now.some((l) => l.long >= 1.5)) shown++;
      }
      assert.ok(shown > pictures * 0.3, `seed ${seed}, mood ${mood}: light in ${shown} of ${pictures} pictures`);
      // in the picture each is one pixel thick: no ink over or under a stroke of light
      const grid = waveGrid(sea, mood, across, down);
      for (const l of lights(sea, mood, across, down)) {
        if (l.long < 1.5) continue;
        const i = Math.round(l.at);
        if (i < 0 || i >= across || !grid[l.row][i]) continue;
        assert.ok(!grid[l.row - 1]?.[i] && !grid[l.row + 1]?.[i], `seed ${seed}, mood ${mood}: light thicker than a pixel`);
      }
    }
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
