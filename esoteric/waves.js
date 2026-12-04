import { CONFIG } from '../src/config.js';
import { devicePx, onRatioChange } from './pixels.js';

// The waves at the end of the stat row, where the changing sign was (December 4): "we want to
// replace the weird symbol near hp with something that might be better", "I think waves - there
// should just be a single line a waves, black and white", "I achieved this but doing a simple
// generic single line wave, and then cutting it with a black pencil. I always cut the white
// with the black in a way that suggests motion. below the waves may be some subwaves that are
// briefly captured in the light, like light reflecting. use the cutting method for these too",
// "I want you to create this in an animation", "the waves should get stronger and fiercer if
// your mood shifts, if something scary happens, they'll be dynamic throughout the game. going
// through very calm (but still moving)". His drawing of it is from-roy/2026-12-04-waves.png;
// none of his pixels are here. Then, of the first of these, a line of waves that only rolled
// along: "I want them to individually rise and fall more movement and change, they're kind of
// cool but should undulate, they should also be able to go from very calm to violent", "we can
// imagine ripples in a cup and the water starts moving and boiling but sometimes is clam and
// gentle like a placid lake". So this is water in a cup, seen from the side:
//
// 1. The water's line, in white. It is waves going one way and waves going the other, laid
//    over each other, so a wave rises where it stands, falls, and rises again, and drifts only
//    a little; each rises to its own height, and not to the same height twice. Small quick
//    waves ride on them. As the water boils, lumps of it heave up anywhere and drop back.
//    Placid, it is nearly flat, with slow ripples; boiling, it is tall, pointed and quick.
// 2. Cut with black, as he cut his: where the line climbs to a crest the pencil leaves a thick
//    stroke that thins to a point behind it; where it falls away in front, a thin strand, or
//    nothing; in a trough, here and there, a flat stroke. Then slashes, laid across the line at
//    a slant, drift through it and cut whatever is passing.
// 3. Under the line, pieces of other waves show for a moment and are gone, as light catches
//    them: short strokes, pointed at both ends.
//
// How it is for a mood, from 0 (placid) to 1 (boiling), is `SEA`. It is worked out, one bit,
// for a seed, a time and a mood, and never touches the game's own dice. No rules of the game
// are here: the mood is the game's (the stat row's data-mood). The rules of the drawing are
// Claude's, provisional; how it is shown is CONFIG.waves.

// A number from 0 to 1 for a seed and two whole numbers, always the same one.
export function hash(seed, i, k) {
  let h = (seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const TAU = Math.PI * 2;
const mix = (a, b, v) => a + (b - a) * v;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
// 0 up to `a`, 1 from `b`, smoothly between
const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// A number from 0 to 1 for a place on a sheet, changing smoothly across it and down it.
function drifting(seed, kind, x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const su = u * u * (3 - 2 * u);
  const sv = v * v * (3 - 2 * v);
  const at = (a, b) => hash(seed, a * 131 + kind, b);
  return mix(mix(at(i, j), at(i + 1, j), su), mix(at(i, j + 1), at(i + 1, j + 1), su), sv);
}

// The water for a mood: each number of it as [placid, boiling, bend], what it is at mood 0, at
// mood 1, and how it goes between (1: evenly; more than 1: late, most of the change near
// boiling; less: early). Lengths are in the picture's pixels, for a picture 26 tall; times in
// seconds.
export const SEA = {
  high: [1.4, 6, 1.2], // about how far a wave rises above the line's own level
  long: [26, 19, 1], // from one wave to the next
  beat: [5, 0.9, 0.6], // how long a wave takes to rise and fall
  against: [0.8, 0.95, 1], // the waves going the other way, as a part of the first: by them a wave rises and falls where it stands
  uneven: [0.5, 0.8, 1], // how much one wave is higher than the next, and than itself a moment on
  sharp: [0, 0.85, 1], // 0 a round ripple, 1 a pointed crest
  lean: [0, 0.2, 1], // how far a crest leans the way it drifts
  chop: [0.1, 0.3, 1.2], // the small quick waves on them, as a part of `high`
  boil: [0, 0.9, 1.6], // the lumps that heave up and drop back, as a part of `high`
  line: [1.0, 1.2, 1], // the plain line's thickness, where the cut leaves it thin
  back: [2.2, 4.6, 1], // what the cut leaves where the line climbs to a crest
  lull: [1.4, 2.4, 1], // and in a trough
  gaps: [0.3, 0.38, 1], // how much of the line the pencil takes where it falls away in front
  slashEvery: [22, 12, 1], // from one slash to the next
  slashWide: [1, 1.4, 1], // the pencil
  slashFast: [1, 6, 1], // how far a slash drifts in a second
  glints: [0.8, 4, 1], // how many pieces of the waves under the line show at a time
  glintFor: [1.6, 0.5, 1], // how long one shows
  level: [0.47, 0.5, 1], // the line's own level, from the top, as a part of the picture's height
};
// the numbers that are lengths in the picture, and so grow with it
const LENGTHS = ['high', 'long', 'line', 'back', 'lull', 'slashEvery', 'slashWide', 'slashFast'];
const TALL = 26; // the height they are given for

// The water's numbers for a mood from 0 to 1, for a picture `down` pixels tall.
export function seaFor(mood, down = TALL) {
  const m = clamp(mood);
  const s = {};
  for (const [name, [placid, boiling, bend]] of Object.entries(SEA)) s[name] = mix(placid, boiling, m ** bend);
  for (const name of LENGTHS) s[name] *= down / TALL;
  s.level *= down;
  s.fast = s.long / s.beat; // how far a wave of one train goes in a second
  return s;
}

// Water, for a seed: how far each of its movements has got. `advance` moves it on.
export function newSea(seed) {
  return { seed: seed >>> 0, one: 0, other: 0, chop: 0, chop2: 0, swell: 0, drift: 0, slash: 0, lumps: 0, glints: 0, t: 0 };
}

// The water `dt` seconds on, in a mood. Each movement goes on from where it was, so a change of
// mood changes how fast it goes and never where it is.
export function advance(sea, dt, mood, down = TALL) {
  const s = seaFor(mood, down);
  return {
    seed: sea.seed,
    one: sea.one + (TAU * dt) / s.beat, // the waves going right
    other: sea.other + (TAU * dt) / (s.beat * 1.31), // and left
    chop: sea.chop + (TAU * dt) / (s.beat * 0.43),
    chop2: sea.chop2 + (TAU * dt) / (s.beat * 0.61),
    swell: sea.swell + dt / (s.beat * 1.7), // how high each wave rises changes this fast
    drift: sea.drift + s.fast * 0.12 * dt, // and the whole drifts right, slowly
    slash: sea.slash + s.slashFast * dt,
    lumps: sea.lumps + dt / s.beat, // the lumps of a boil keep time in beats
    glints: sea.glints + dt / s.glintFor, // the pieces under the line, in the time one shows
    t: sea.t + dt,
  };
}

// The shape of one wave: its height from -1 to 1 for an angle, 1 at the crest (angle 0) and
// -1 in the trough. Round as a ripple, or pointed at the crest and round in the trough; and
// leaning, so the face in front (angles just past 0) is steeper than the back.
function shaped(angle, sharp, lean) {
  const a = angle - lean * Math.cos(angle) + lean;
  const smooth = Math.cos(a);
  if (!(sharp > 0)) return smooth;
  const peak = 1 - 2 * Math.abs(Math.sin(a / 2));
  return mix(smooth, peak, sharp);
}

// Fill a column of `rows` from `top` to `bottom` (measured from the top of the picture, in
// pixels): every pixel whose middle is between them, and one at least.
function column(rows, i, top, bottom, down, on) {
  let from = Math.ceil(top - 0.5);
  let to = Math.ceil(bottom - 0.5) - 1;
  if (to < from) from = to = Math.floor((top + bottom) / 2);
  for (let j = Math.max(0, from); j <= Math.min(down - 1, to); j++) rows[j][i] = on;
}

// How high the water stands above its own level at each place across, for a sea in a mood:
// a function of the place, in pixels (it may be between two, or a little off either side).
export function surface(sea, mood, across, down) {
  const { seed } = sea;
  const s = seaFor(mood, down);
  const mid = across / 2;
  const unit = down / TALL;
  // the lumps of a boil that are up now: each place of six heaves one up, drops it, and waits
  const lumps = [];
  if (s.boil > 0.02) {
    for (let p = 0; p < 6; p++) {
      const every = mix(1.1, 2.3, hash(seed, p, 40)) / mix(0.5, 1, s.boil); // beats from one to the next
      const turn = sea.lumps / every + hash(seed, p, 41);
      const n = Math.floor(turn);
      const age = ((turn - n) * every) / mix(0.55, 0.95, hash(seed, p * 64 + 42, n)); // 0 to 1 while it is up
      if (age >= 1) continue;
      lumps.push({
        at: hash(seed, p * 64 + 43, n) * across,
        wide: mix(3.2, 6, hash(seed, p * 64 + 44, n)) * unit,
        high: s.high * s.boil * mix(0.6, 1.25, hash(seed, p * 64 + 45, n)) * Math.sin(Math.PI * age) ** 1.3,
      });
    }
  }
  return (x) => {
    const along = (TAU * (x - mid)) / s.long;
    // each wave to its own height, which goes on changing
    const own = 1 + s.uneven * (2 * drifting(seed, 1, (x - sea.drift) / (s.long * 0.8), sea.swell) - 1);
    const one = shaped(along - sea.one, s.sharp, s.lean);
    const other = shaped(along / 1.23 + sea.other, s.sharp, -s.lean * 0.5);
    const chop = 0.6 * Math.sin(along / 0.37 - sea.chop) + 0.4 * Math.sin(along / 0.53 + sea.chop2);
    let h = s.high * ((own * (one + s.against * other)) / (1 + s.against) + s.chop * chop);
    for (const l of lumps) h += l.high * Math.exp(-(((x - l.at) / l.wide) ** 2));
    return h;
  };
}

// The picture of a sea in a mood, `across` pixels by `down`, as rows of 1 (ink) and 0.
export function waveGrid(sea, mood, across, down) {
  const { seed } = sea;
  const s = seaFor(mood, down);
  const rows = Array.from({ length: down }, () => new Array(across).fill(0));
  const mid = across / 2;
  const unit = down / TALL;

  // --- 1. the water's line: its top edge at a place across, measured from the picture's top ---
  const rise = surface(sea, mood, across, down);
  const top = (x) => s.level - rise(x);
  // how steep a wave of this sea is, about: slopes are measured against it
  const steep = (s.high * TAU) / s.long;

  // --- 2. what the cut leaves of it ---
  for (let i = 0; i < across; i++) {
    const a = rise(i);
    const b = rise(i + 1);
    const slope = (b - a) / steep; // climbing to the right, or falling (below 0)
    const stands = (a + b) / (2 * s.high); // how high it stands here, about -1 to 1
    // where the line climbs to a crest: thick near the top, thinning to a point lower down;
    // a little past the crest too, so the crest is a cap and not a hair
    const climbing = Math.max(slope, (rise(i - 0.6 * unit) - rise(i - 1.6 * unit)) / steep);
    const each = mix(0.6, 1, drifting(seed, 2, (i - sea.drift) / (7 * unit), sea.swell * 0.7));
    const back = s.back * each * step(0.03, 0.4, climbing) * mix(0.5, 1, clamp(0.5 + 0.5 * stands));
    // in a trough, here and there: a flat stroke
    const flat = 1 - step(0.08, 0.4, Math.abs(slope));
    const lull = s.lull * flat * step(0.2, 0.75, -stands) * step(0.38, 0.5, drifting(seed, 3, (i - sea.drift) / (9 * unit), sea.swell * 0.5));
    let thick = Math.max(s.line, back, lull);
    // where it falls away in front, the pencil takes pieces of it; the line thins to a point at each
    const falling = step(0.12, 0.45, -slope);
    const pencil = drifting(seed, 4, (i + sea.slash * 0.6) / (5 * unit), sea.swell * 1.3);
    thick *= 1 - falling * step(1 - s.gaps - 0.1, 1 - s.gaps + 0.06, pencil);
    // and, less often, where it starts to climb out of a trough
    const leaving = step(0.1, 0.4, slope) * step(0.3, 0.8, -stands);
    thick *= 1 - leaving * step(0.72, 0.84, drifting(seed, 5, (i - sea.drift) / (6 * unit), sea.swell));
    if (thick < 0.5) continue;
    const ya = s.level - a;
    const yb = s.level - b;
    // never broken where it is steep, and a thick stroke thick there too
    column(rows, i, Math.min(ya, yb), Math.max(Math.max(ya, yb) + thick - 1, Math.min(ya, yb) + thick), down, 1);
  }

  // --- 3. the pieces of the waves under the line, each for a moment ---
  const places = Math.ceil(s.glints) + 1;
  for (let p = 0; p < places; p++) {
    // each place shows a piece, then nothing for a while, by its own time
    const every = mix(0.75, 1.3, hash(seed, p, 20)) * Math.max(1.15, places / Math.max(0.3, s.glints)); // in the time one shows
    const turn = sea.glints / every + hash(seed, p, 21);
    const n = Math.floor(turn);
    const age = (turn - n) * every; // 0 to 1 while it shows
    if (age >= 1) continue;
    const deep = (p + (hash(seed, p * 64 + 11, n) < 0.3 ? 1 : 0)) % 2; // close under the line, or further down
    const long = (deep ? mix(5, 11, hash(seed, p * 64 + 12, n)) : mix(3.5, 8, hash(seed, p * 64 + 12, n))) * unit * mix(0.85, 1.15, mood);
    // (each place has its own part of the picture's width, so two never show on top of each other)
    const x0 = ((p + 0.85 * hash(seed, p * 64 + 13, n)) / places) * across - long / 2;
    // under the lowest the line goes near it, so it never touches the line
    const floor = Math.max(top(x0), top(x0 + long / 2), top(x0 + long)) + s.line;
    const lies = Math.max(floor, s.level + s.high * 0.7) + (deep ? mix(6, 9, hash(seed, p * 64 + 14, n)) : mix(2.6, 4.6, hash(seed, p * 64 + 14, n))) * unit;
    const high = (deep ? 0.3 : 0.2) * s.high + 0.5 * unit;
    const length = s.long * (deep ? 0.95 : 0.62);
    const start = hash(seed, p * 64 + 15, n) * TAU;
    const under = (x) => lies - high * shaped((TAU * (x - mid)) / length - sea.one * (deep ? 0.8 : 1.3) - start, s.sharp, s.lean);
    const most = (deep ? 2.1 : 1.5) * mix(0.8, 1.15, mood) * unit;
    for (let i = Math.max(0, Math.floor(x0)); i < Math.min(across, Math.ceil(x0 + long)); i++) {
      // pointed at both ends, as a stroke the pencil has cut along both sides
      const along = (i + 0.5 - x0) / long;
      const thick = most * (1 - (2 * along - 1) ** 2);
      if (thick < 0.5) continue;
      const a = under(i);
      const b = under(i + 1);
      if (Math.max(a, b) + thick > down) continue;
      column(rows, i, Math.min(a, b), Math.max(a, b) + thick, down, 1);
    }
  }

  // --- 4. the slashes, laid across at a slant, drifting ---
  const first = Math.floor((-12 + sea.slash) / s.slashEvery) - 1;
  const last = Math.ceil((across + 12 + sea.slash) / s.slashEvery) + 1;
  for (let k = first; k <= last; k++) {
    if (hash(seed, k, 30) < 0.3) continue; // now and then none
    const at = (k + mix(-0.3, 0.3, hash(seed, k, 31))) * s.slashEvery - sea.slash; // where it crosses the line
    const half = mix(2.4, 4.8, hash(seed, k, 32)) * unit; // how far it reaches to either side
    // falling to the right, or now and then rising
    const slant = (hash(seed, k, 33) < 0.8 ? 1 : -1) * mix(0.3, 0.75, hash(seed, k, 34));
    // through the line, a little under its top edge
    const y0 = top(at) + mix(0.5, 2.2, hash(seed, k, 35)) * unit;
    for (let i = Math.max(0, Math.floor(at - half)); i < Math.min(across, Math.ceil(at + half)); i++) {
      const a = y0 + slant * (i - at);
      const b = y0 + slant * (i + 1 - at);
      // thinner toward its ends, as a pencil's stroke is
      const wide = s.slashWide * (1 - 0.55 * (Math.abs(i + 0.5 - at) / half) ** 2);
      const from = Math.ceil(Math.min(a, b) - wide / 2 - 0.5);
      const to = Math.ceil(Math.max(a, b) + wide / 2 - 0.5) - 1;
      for (let j = Math.max(0, from); j <= Math.min(down - 1, to); j++) rows[j][i] = 0;
    }
  }

  return clean(rows, across, down);
}

// A pixel of ink with none on any side or corner is a speck: it goes.
function clean(rows, across, down) {
  const at = (i, j) => (rows[j] && rows[j][i]) || 0;
  return rows.map((row, j) =>
    row.map((on, i) => {
      if (!on) return 0;
      for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) if ((a !== i || b !== j) && at(a, b)) return 1;
      return 0;
    })
  );
}

// --- the screen ---

// The waves in the stat row: a picture of whole screen pixels, one bit, made again every few
// frames (every frame when the water boils), in the colour of the row's type (so it turns with the row when pressed). The mood is
// what the game last put on the host (data-mood, 0 to 1); the sea on the screen goes toward
// it, quickly when it rises and slowly when it falls.
export function show(host, { mood: moodOf = null, seed = Math.floor(Math.random() * 2 ** 32) } = {}) {
  const { across, down, tall, frames, quick = 2, rises, settles } = CONFIG.waves;
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  if (!g) return null;
  canvas.setAttribute('aria-hidden', 'true');
  host.dataset.waves = '';
  host.append(canvas);

  let sea = newSea(seed);
  let mood = 0;
  let last = null;
  let k = 1; // screen pixels to one of the picture's
  let shown = '';
  const wanted = () => clamp(moodOf ? moodOf() : parseFloat(host.dataset.mood) || 0);

  const draw = () => {
    if (document.hidden || !host.offsetParent) {
      last = null;
      return;
    }
    if (canvas.parentNode !== host) host.append(canvas);
    const now = performance.now() / 1000;
    const dt = last == null ? 0 : Math.min(0.5, now - last);
    last = now;
    const to = wanted();
    mood += (to - mood) * (1 - Math.exp(-dt / (to > mood ? rises : settles)));
    if (Math.abs(to - mood) < 0.002) mood = to;
    sea = advance(sea, dt, mood, down);
    const grid = waveGrid(sea, mood, across, down);
    const colour = getComputedStyle(host).color;
    const key = colour + k + grid.map((row) => row.join('')).join('');
    if (key === shown) return;
    shown = key;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = colour;
    for (let j = 0; j < down; j++) {
      for (let i = 0; i < across; i++) {
        if (!grid[j][i]) continue;
        let end = i;
        while (end + 1 < across && grid[j][end + 1]) end++;
        g.fillRect(i * k, j * k, (end - i + 1) * k, k);
        i = end;
      }
    }
  };

  // as tall as `tall` of the row's type, in whole screen pixels to each of the picture's
  const fit = () => {
    const ratio = window.devicePixelRatio || 1;
    const em = parseFloat(getComputedStyle(host).fontSize) || 16;
    k = Math.max(1, Math.round(devicePx(em * tall) / down));
    canvas.width = across * k;
    canvas.height = down * k;
    canvas.style.width = `${(across * k) / ratio}px`;
    canvas.style.height = `${(down * k) / ratio}px`;
    // how wide it is, for the column under it (controls.css)
    const width = `${(across * k) / ratio}px`;
    const screen = document.getElementById('screen');
    if (screen && screen.style.getPropertyValue('--morph-w') !== width) screen.style.setProperty('--morph-w', width);
    shown = '';
    draw();
  };
  fit();

  // a whole number of the game's frames between one picture and the next (style.css, --f)
  const frame = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--f')) || 70;
  // (boiling, a picture every frame: from the mood `quick` up)
  let ticks = 0;
  const timer = setInterval(() => {
    if (mood >= quick || ++ticks % frames === 0) draw();
  }, frame);
  addEventListener('resize', fit);
  const unwatch = onRatioChange(fit);
  document.addEventListener('visibilitychange', draw);
  const watching = [];
  if (typeof MutationObserver === 'function') {
    // pressed, the row turns to its other colour at once
    watching.push(new MutationObserver(draw));
    watching[0].observe(host.closest('button') || host, { attributes: true, attributeFilter: ['class'] });
    // the text size setting changes the stat row's type (brightness.js sets it on the screen)
    const screen = document.getElementById('screen');
    if (screen) {
      watching.push(new MutationObserver(fit));
      watching[1].observe(screen, { attributes: true, attributeFilter: ['style'] });
    }
  }
  // (the waves study starts it again when a number of the picture changes)
  const stop = () => {
    clearInterval(timer);
    removeEventListener('resize', fit);
    document.removeEventListener('visibilitychange', draw);
    if (typeof unwatch === 'function') unwatch();
    for (const w of watching) w.disconnect();
    canvas.remove();
  };
  return { canvas, stop, fit };
}

if (typeof document !== 'undefined') {
  const host = document.getElementById('waves');
  if (host && !host.dataset.study) show(host);
}
