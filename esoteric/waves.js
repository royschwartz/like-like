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
// none of his pixels are here. This makes waves of that kind, as he made his:
//
// 1. A plain line of waves, in white: every wave the same shape, a band of one thickness. It
//    rolls to the right. Calm, it is a low round swell; fiercer, its crests are higher, closer
//    together, pointed, and lean the way they go.
// 2. Cut with black. Each wave is cut the same few ways, by its own amounts: the pencil comes
//    up under the back of the crest and leaves it a thick stroke that thins to a point behind;
//    it takes most of the face in front, down to a thin strand, or all of it; it leaves a flat
//    stroke in some troughs and none in others. Then slashes, laid across the line at a slant,
//    drift back through it against the way it rolls, and cut whatever is passing: a thick
//    stroke into two strands, a thin one in two.
// 3. Under the line, pieces of other waves show for a moment and are gone, as light catches
//    them: short strokes, pointed at both ends, each cut out of a wave of its own.
//
// How it is for a mood, from 0 (calm) to 1 (fierce), is `seaFor`. It is worked out, one bit,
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
// an angle as the nearest way round to it, from -pi to pi
const wrap = (a) => a - TAU * Math.round(a / TAU);
// 1 at `at`, falling away smoothly to nothing `wide` to either side of it
const hump = (a, at, wide) => {
  const d = Math.abs(wrap(a - at)) / wide;
  return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d);
};

// The sea for a mood: each number of it as [calm, fierce, bend], what it is at mood 0, at mood
// 1, and how it goes between (1: evenly; more than 1: late, most of the change near fierce).
// Lengths are in the picture's pixels, for a picture 18 tall; times in seconds.
export const SEA = {
  high: [1.5, 3.9, 1.1], // a crest above the line's own level
  long: [22, 18.5, 1], // from one crest to the next
  fast: [2, 10.5, 1.3], // how far a crest rolls in a second
  sharp: [0.15, 0.85, 0.9], // 0 a round swell, 1 a pointed crest
  lean: [0.05, 0.38, 1], // how far a crest leans the way it goes
  chop: [0.05, 0.2, 1], // the smaller waves on the swell, as a part of `high`
  uneven: [0.12, 0.26, 1], // how much one crest is higher than the next
  line: [1.0, 1.1, 1], // the plain line's thickness, where the cut leaves it thin
  back: [2.0, 3.2, 1], // what the cut leaves on the back of a crest
  lull: [1.5, 2.1, 1], // and in a trough
  slashEvery: [14, 9, 1], // from one slash to the next
  slashWide: [0.9, 1.15, 1], // the pencil
  slashFast: [0.9, 4, 1], // how far a slash drifts back in a second
  glints: [1.2, 4, 1], // how many pieces of the waves under the line show at a time
  glintFor: [1.5, 0.55, 1], // how long one shows
  level: [0.44, 0.36, 1], // the line's own level, from the top, as a part of the picture's height
};
// the numbers that are lengths in the picture, and so grow with it
const LENGTHS = ['high', 'long', 'fast', 'line', 'back', 'lull', 'slashEvery', 'slashWide', 'slashFast'];
const TALL = 18; // the height they are given for

// The sea's numbers for a mood from 0 to 1, for a picture `down` pixels tall.
export function seaFor(mood, down = TALL) {
  const m = clamp(mood);
  const s = {};
  for (const [name, [calm, fierce, bend]] of Object.entries(SEA)) s[name] = mix(calm, fierce, m ** bend);
  for (const name of LENGTHS) s[name] *= down / TALL;
  s.level *= down;
  return s;
}

// A sea, for a seed: how far each of its movements has got. `advance` moves it on.
export function newSea(seed) {
  return { seed: seed >>> 0, roll: 0, chop: 0, swell: 0, slash: 0, t: 0 };
}

// The sea `dt` seconds on, in a mood. Each movement goes on from where it was, so a change of
// mood changes how fast it goes and never where it is.
export function advance(sea, dt, mood, down = TALL) {
  const s = seaFor(mood, down);
  return {
    seed: sea.seed,
    roll: sea.roll + (TAU * s.fast * dt) / s.long,
    chop: sea.chop + (TAU * s.fast * 1.45 * dt) / (s.long * 0.37),
    swell: sea.swell + (TAU * s.fast * 0.4 * dt) / (s.long * 2.7),
    slash: sea.slash + s.slashFast * dt,
    t: sea.t + dt,
  };
}

// The shape of one wave: its height from -1 to 1 for an angle, 1 at the crest (angle 0) and
// -1 in the trough. Round as a swell, or pointed at the crest and round in the trough; and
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

// The picture of a sea in a mood, `across` pixels by `down`, as rows of 1 (ink) and 0.
export function waveGrid(sea, mood, across, down) {
  const { seed } = sea;
  const s = seaFor(mood, down);
  const rows = Array.from({ length: down }, () => new Array(across).fill(0));
  const mid = across / 2;
  const unit = down / TALL;

  // --- 1. the plain line: its top edge at a place across, measured from the picture's top ---
  const angleAt = (x) => (TAU * (x - mid)) / s.long - sea.roll;
  const rise = (x) => {
    const uneven = 1 + s.uneven * Math.sin((TAU * (x - mid)) / (s.long * 2.7) - sea.swell);
    const chop = Math.sin((TAU * (x - mid)) / (s.long * 0.37) - sea.chop);
    return s.high * (uneven * shaped(angleAt(x), s.sharp, s.lean) + s.chop * chop);
  };
  const top = (x) => s.level - rise(x);

  // --- 2. what the cut leaves of it, for each wave by its own amounts ---
  // (a wave is known by a whole number that rolls along with it, so its cut does too)
  const left = (x) => {
    const angle = angleAt(x);
    const wave = Math.round(angle / TAU);
    const a = wrap(angle);
    const on = a - s.lean * Math.cos(a) + s.lean; // where on the wave's shape, as `shaped` has it
    // the back of the crest: thick under the crest, thinning to a point behind it
    const back = s.back * mix(0.6, 1, hash(seed, wave, 1)) * hump(on, mix(-0.85, -0.5, hash(seed, wave, 2)), mix(1.5, 2.2, hash(seed, wave, 3)));
    // the trough in front of it: a flat stroke, for most
    const trough = Math.round((angle - Math.PI) / TAU);
    const lull = hash(seed, trough, 6) < 0.7 ? s.lull * mix(0.6, 1, hash(seed, trough, 7)) * hump(angle, Math.PI + mix(-0.5, 0.5, hash(seed, trough, 8)), mix(0.7, 1.3, hash(seed, trough, 9))) : 0;
    let thick = Math.max(s.line, back, lull);
    // the pencil takes a piece out of the face in front, low down, for most waves; and for
    // some, one out of the back, behind the thick of it. The line thins to a point at each.
    const gone = (at, wide) => clamp((Math.abs(on - at) - wide) / 0.4);
    if (hash(seed, wave, 4) < 0.6) thick *= gone(mix(1.5, 2.5, hash(seed, wave, 5)), mix(0.25, 0.6, hash(seed, wave, 10)));
    if (hash(seed, wave, 11) < 0.3) thick *= gone(mix(-2.9, -2.2, hash(seed, wave, 12)), mix(0.15, 0.4, hash(seed, wave, 13)));
    return thick;
  };
  for (let i = 0; i < across; i++) {
    const thick = left(i + 0.5);
    if (thick < 0.5) continue;
    const a = top(i);
    const b = top(i + 1);
    // as thick as that up and down, and never broken where it is steep
    column(rows, i, Math.min(a, b), Math.max(Math.max(a, b), Math.min(a, b) + thick), down, 1);
  }

  // --- 3. the pieces of the waves under the line, each for a moment ---
  const places = Math.ceil(s.glints) + 1;
  for (let p = 0; p < places; p++) {
    // each place shows a piece for `glintFor` seconds, then nothing for a while, by its own time
    const every = s.glintFor * mix(0.75, 1.3, hash(seed, p, 20)) * Math.max(1.15, places / Math.max(0.3, s.glints));
    const turn = sea.t / every + hash(seed, p, 21);
    const n = Math.floor(turn);
    const age = ((turn - n) * every) / s.glintFor; // 0 to 1 while it shows
    if (age >= 1) continue;
    const deep = (p + (hash(seed, p * 64 + 11, n) < 0.3 ? 1 : 0)) % 2; // close under the line, or further down
    const long = (deep ? mix(4, 9, hash(seed, p * 64 + 12, n)) : mix(3, 6, hash(seed, p * 64 + 12, n))) * unit * mix(0.85, 1.2, mood);
    // it rolls a little while it shows, the way the line rolls
    // (each place has its own part of the picture's width, so two never show on top of each other)
    const x0 = ((p + 0.85 * hash(seed, p * 64 + 13, n)) / places) * across - long / 2 + s.fast * 0.6 * age * s.glintFor;
    const lies = s.level + s.high * 0.8 + (deep ? mix(5.6, 7.6, hash(seed, p * 64 + 14, n)) : mix(2.6, 4.2, hash(seed, p * 64 + 14, n))) * unit;
    const high = (deep ? 0.4 : 0.25) * s.high + 0.3 * unit;
    const length = s.long * (deep ? 0.95 : 0.62);
    const start = hash(seed, p * 64 + 15, n) * TAU;
    const under = (x) => lies - high * shaped((TAU * (x - mid)) / length - sea.roll * (deep ? 0.8 : 1.3) - start, s.sharp, s.lean);
    const most = (deep ? 1.9 : 1.3) * mix(0.8, 1.15, mood) * unit;
    for (let i = Math.max(0, Math.floor(x0)); i < Math.min(across, Math.ceil(x0 + long)); i++) {
      // pointed at both ends, as a stroke the pencil has cut along both sides
      const along = (i + 0.5 - x0) / long;
      const thick = most * (1 - (2 * along - 1) ** 2);
      if (thick < 0.5) continue;
      const a = under(i);
      const b = under(i + 1);
      if (Math.max(a, b) + thick > down) continue;
      column(rows, i, Math.min(a, b), Math.max(Math.max(a, b), Math.min(a, b) + thick), down, 1);
    }
  }

  // --- 4. the slashes, laid across at a slant, drifting back ---
  const first = Math.floor((-12 + sea.slash) / s.slashEvery) - 1;
  const last = Math.ceil((across + 12 + sea.slash) / s.slashEvery) + 1;
  for (let k = first; k <= last; k++) {
    if (hash(seed, k, 30) < 0.3) continue; // now and then none
    const at = (k + mix(-0.3, 0.3, hash(seed, k, 31))) * s.slashEvery - sea.slash; // where it crosses the line
    const half = mix(2, 4, hash(seed, k, 32)) * unit; // how far it reaches to either side
    // falling the way the line rolls, or now and then rising
    const slant = (hash(seed, k, 33) < 0.8 ? 1 : -1) * mix(0.3, 0.75, hash(seed, k, 34));
    // through the line, a little under its top edge
    const y0 = top(at) + mix(0.4, 1.7, hash(seed, k, 35)) * unit;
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
// frames, in the colour of the row's type (so it turns with the row when pressed). The mood is
// what the game last put on the host (data-mood, 0 to 1); the sea on the screen goes toward
// it, quickly when it rises and slowly when it falls.
export function show(host, { mood: moodOf = null, seed = Math.floor(Math.random() * 2 ** 32) } = {}) {
  const { across, down, tall, frames, rises, settles } = CONFIG.waves;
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
  const timer = setInterval(draw, frame * frames);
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
