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
// none of his pixels are here. Of the first of these, a line of waves that only rolled along:
// "I want them to individually rise and fall more movement and change, they're kind of cool but
// should undulate, they should also be able to go from very calm to violent", "we can imagine
// ripples in a cup and the water starts moving and boiling but sometimes is clam and gentle
// like a placid lake". Of the second, which was peaked waves laid over each other, cut at
// random and slashed, with pieces of waves under it: "The waves still look unnatural and there
// shouldn't be a wave underneath", "Maybe the light is in the water is weird shouldn't jump
// around so much, be thinner". So this is water in a cup, seen from the side, moving as water
// in a cup does:
//
// 1. The water's line, in white. The water rocks from side to side, and on that it stands in
//    two humps, in three, in four, each kind rising and falling where it stands in its own
//    time, the shorter the quicker, as real waves do; each swells and dies down by itself. So
//    a wave rises, falls and rises again in its place, never the same twice. Big waves have
//    narrower crests and flatter troughs. As the water boils, lumps of it heave up anywhere and
//    sink back. Placid, it is a nearly level line that barely rocks; violent, it is tall and
//    quick and takes most of the picture.
// 2. Cut with black, as he cut his, by the light: it comes from the upper left, so where the
//    water climbs toward the right it faces the light and the line is a thick stroke, thickest
//    where it is steepest and thinning to a point at either end; where it is level the line is
//    thin; where it falls steeply away it faces from the light and the pencil takes it out.
//    The cuts are where the water puts them, and move as it moves.
// 3. Under the line, the light in the water: a few thin level strokes, each in its own place,
//    which lengthen slowly out of nothing and shorten back to nothing.
//
// How it is for a mood, from 0 (placid) to 1 (violent), is `SEA`. It is worked out, one bit,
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
// A number from 0 to 1 that changes smoothly as `x` goes on, for a seed and a kind.
function wandering(seed, kind, x) {
  const i = Math.floor(x);
  const u = x - i;
  return mix(hash(seed, i, kind), hash(seed, i + 1, kind), u * u * (3 - 2 * u));
}

// The water for a mood: each number of it as [placid, violent, bend], what it is at mood 0, at
// mood 1, and how it goes between (1: evenly; more than 1: late, most of the change near
// violent; less: early). Lengths are in the picture's pixels, for a picture 26 tall; times in
// seconds.
export const SEA = {
  high: [1.3, 7.2, 1.3], // about how far the water rises above its own level
  beat: [5, 2.6, 0.8], // how long the water takes to rock to one side and back
  kinds: [3, 6, 1], // how many kinds of wave are in it: the rocking, then two humps, three, and on
  rough: [1.3, 1, 1], // how much smaller each shorter kind is than the one before (less: rougher water)
  rock: [0.4, 0.8, 1], // the rocking from side to side, beside the two humps' 1
  uneven: [0.5, 0.75, 1], // how much each kind swells and dies down by itself
  sharp: [0, 0.6, 1], // crests narrower and troughs flatter, as big waves are
  boil: [0, 1, 1.8], // the lumps that heave up and sink back, as a part of `high`
  line: [2, 2, 1], // the line's thickness where the water is level
  lit: [1, 2.6, 1], // how much thicker it is where the water faces the light
  full: [0.22, 1, 1], // how steeply it must climb to be that thick: pixels up for each across
  shade: [0.16, 1.3, 1], // how steeply it must fall away for the pencil to take it out
  glints: [2.2, 3.5, 1], // how many strokes of light show under the line, about
  glintLong: [7, 4.5, 1], // how long one gets
  glintSlow: [7, 3, 1], // how slowly one comes and goes: seconds
  level: [0.42, 0.5, 1], // the line's own level, from the top, as a part of the picture's height
};
// the numbers that are lengths in the picture, and so grow with it
const LENGTHS = ['high', 'line', 'lit', 'glintLong'];
const TALL = 26; // the height they are given for
const MOST = 12; // no more kinds of wave than this

// The water's numbers for a mood from 0 to 1, for a picture `down` pixels tall.
export function seaFor(mood, down = TALL) {
  const m = clamp(mood);
  const s = {};
  for (const [name, [placid, violent, bend]] of Object.entries(SEA)) s[name] = mix(placid, violent, m ** bend);
  for (const name of LENGTHS) s[name] *= down / TALL;
  s.level *= down;
  return s;
}

// Water, for a seed: how far its movements have got. `advance` moves it on.
export function newSea(seed) {
  return { seed: seed >>> 0, beats: 0, light: 0, t: 0 };
}

// The water `dt` seconds on, in a mood. Each movement goes on from where it was, so a change of
// mood changes how fast it goes and never where it is.
export function advance(sea, dt, mood, down = TALL) {
  const s = seaFor(mood, down);
  return {
    seed: sea.seed,
    beats: sea.beats + dt / s.beat, // the water keeps time in rockings
    light: sea.light + dt / s.glintSlow, // and the light under it in its own
    t: sea.t + dt,
  };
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
  const unit = down / TALL;
  // Each kind of wave the cup holds: kind n stands in n half-waves from wall to wall, and goes
  // up and down the quicker the shorter it is (as the square root of n, as water does). How
  // big each is now: its share, by its own swelling, by where it is in its rise and fall.
  const kinds = [];
  let total = 0;
  for (let n = 1; n <= Math.min(MOST, Math.ceil(s.kinds)); n++) {
    // (the last comes in little by little as the number of kinds goes up)
    const share = (n === 1 ? s.rock : (n / 2) ** -s.rough) * clamp(s.kinds - n + 1);
    const own = 1 + s.uneven * (2 * wandering(seed, 50 + n, sea.beats * 0.3 * Math.sqrt(n) + n * 7.3) - 1);
    const turn = TAU * (Math.sqrt(n) * sea.beats + hash(seed, n, 51));
    kinds.push({ along: (n * Math.PI) / across, now: share * own * Math.cos(turn) });
    total += share * share;
  }
  const size = 1 / (1.1 * Math.sqrt(total || 1)); // so that all of them together reach about 1
  // the lumps of a boil that are up now: each place of five heaves one up, lets it sink, and waits
  const lumps = [];
  if (s.boil > 0.02) {
    for (let p = 0; p < 5; p++) {
      const every = mix(1.8, 3.2, hash(seed, p, 40)) / mix(0.5, 1, s.boil); // in the time of the quickest kind
      const turn = (sea.beats * 2.2) / every + hash(seed, p, 41);
      const n = Math.floor(turn);
      const age = ((turn - n) * every) / mix(1, 1.6, hash(seed, p * 64 + 42, n)); // 0 to 1 while it is up
      if (age >= 1) continue;
      lumps.push({
        at: mix(0.06, 0.94, hash(seed, p * 64 + 43, n)) * across,
        wide: mix(3.4, 6.2, hash(seed, p * 64 + 44, n)) * unit,
        high: s.high * s.boil * mix(0.4, 0.8, hash(seed, p * 64 + 45, n)) * Math.sin(Math.PI * age) ** 2,
      });
    }
  }
  return (x) => {
    let h = 0;
    for (const k of kinds) h += k.now * Math.cos(k.along * x);
    h *= size;
    h += s.sharp * 0.45 * (h * h - 0.25); // a big wave's crest is narrower and its trough flatter
    h *= s.high;
    for (const l of lumps) h += l.high * Math.exp(-(((x - l.at) / l.wide) ** 2));
    return h;
  };
}

// The strokes of light under the line now: each as { at, row, long }, its middle across, the
// row it lies in, and how long it is (0: not there).
export function lights(sea, mood, across, down) {
  const { seed } = sea;
  const s = seaFor(mood, down);
  const unit = down / TALL;
  const PLACES = 5;
  // under the lowest the water goes, down to the foot of the picture
  const from = Math.min(down - 3, s.level + s.high * 1.2 + 2.5 * unit);
  const room = down - 1 - from;
  const out = [];
  for (let p = 0; p < PLACES; p++) {
    // each has its own place and its own slow time; it is there while its time is high
    const time = wandering(seed, 60 + p, sea.light * mix(0.8, 1.25, hash(seed, p, 61)) + p * 11.7);
    const least = 0.84 - s.glints / PLACES;
    const there = step(least, least + 0.32, time); // (out of nothing little by little, and back)
    out.push({
      at: ((p + 0.2 + 0.6 * hash(seed, p, 62)) / PLACES) * across + 1.2 * unit * Math.sin(sea.light * 1.3 + p * 2.1),
      row: Math.round(from + room * [0.1, 0.65, 0.35, 0.95, 0.5][p]),
      long: s.glintLong * mix(0.7, 1.2, hash(seed, p, 63)) * there,
    });
  }
  return out;
}

// The picture of a sea in a mood, `across` pixels by `down`, as rows of 1 (ink) and 0.
export function waveGrid(sea, mood, across, down) {
  const s = seaFor(mood, down);
  const rows = Array.from({ length: down }, () => new Array(across).fill(0));
  const unit = down / TALL;

  // --- 1. the water's line, and 2. what the cut leaves of it ---
  const rise = surface(sea, mood, across, down);
  for (let i = 0; i < across; i++) {
    const a = rise(i);
    const b = rise(i + 1);
    const climbs = b - a; // up toward the right: facing the light; below 0, facing from it
    // (the thick of a stroke runs on a little over the crest, so a crest is a cap, not a hair)
    const lit = Math.max(climbs, rise(i - 0.4 * unit) - rise(i - 1.4 * unit));
    let thick = s.line + s.lit * step(0.03, s.full, lit);
    thick *= 1 - step(s.shade * 0.7, s.shade, -climbs);
    if (thick < 0.5) continue;
    const ya = s.level - a;
    const yb = s.level - b;
    // never broken where it is steep, and a thick stroke thick there too
    column(rows, i, Math.min(ya, yb), Math.max(Math.max(ya, yb) + thick - 1, Math.min(ya, yb) + thick), down, 1);
  }

  // --- 3. the light in the water: thin, level, each in its own place ---
  for (const l of lights(sea, mood, across, down)) {
    if (l.long < 1.5) continue;
    for (let i = Math.max(0, Math.round(l.at - l.long / 2)); i < Math.min(across, Math.round(l.at + l.long / 2)); i++) {
      // (never against the line itself)
      if (l.row - (s.level - rise(i + 0.5)) < s.line + 1.5) continue;
      rows[l.row][i] = 1;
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

// The waves in the stat row: a picture of whole screen pixels, one bit, made again every
// frame or few, in the colour of the row's type (so it turns with the row when pressed). The mood is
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
  // (a study may set a mood over the game's: data-mood-set)
  const wanted = () => clamp(moodOf ? moodOf() : parseFloat(host.dataset.moodSet ?? host.dataset.mood) || 0);

  let stopped = false; // (a study stops one view and starts another)
  const draw = () => {
    if (stopped) return;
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
    if (stopped) return;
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
    stopped = true;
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
  // Since later on December 4 the game shows real water there (sea.js: "I LIKE THESE SETTINGS
  // PUT THEM INTO THE GAME"), and these waves are kept and not shown. The waves study, which
  // shows the game's page in a frame, asks for it with ?waves=rule: sea.js then loads this
  // file, and the waves are drawn here as they were.
  const rule = typeof location !== 'undefined' && /[?&]waves=rule(&|$)/.test(location.search);
  if (host && !host.dataset.study && rule) {
    let view = show(host);
    // For the waves study, which sets these waves from outside: the water's numbers, the
    // picture's, and a way to draw it again from the start.
    window.__waves = {
      SEA,
      picture: CONFIG.waves,
      again: () => {
        view?.stop();
        view = show(host);
      },
    };
  }
}
