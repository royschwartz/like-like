// The water study (December 4: "Can you build a 2d real simulation of waves using physics",
// "let's focus on getting a 2 nice 2d animation going. color doesn't matter we can stylize it
// after"). This page runs the game's water (esoteric/water.js) and draws it: the tank at the
// top with the slider from placid to violent, and under them a slider for every number that is
// a guess. The water is in the game since later that day ("I LIKE THESE SETTINGS PUT THEM INTO
// THE GAME, 1 pixel for cell"), so the page opens on the game's own numbers and its own picture,
// one bit particles at one pixel to a cell; what the game crops off of the tank is grey. What
// is set here is only on this page; the readout at the bottom says what differs from the game,
// to send back.

import { CONFIG } from '../../src/config.js';
import { WATER, STIR, Water, newStir, stir, knock } from '../../esoteric/water.js?v=5';
import { paint } from './paint.js?v=5';

const $ = (id) => document.getElementById(id);
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

// How the water is drawn here: as the game draws it (CONFIG.water), where the game has a say.
const GAME = CONFIG.water;
const PICTURE = {
  px: 3, // the picture's pixels to one cell of the water
  smooth: GAME.smooth, // how far a particle is felt, in cells: more is a smoother edge and no drops
  edge: GAME.edge, // how much water must be about a pixel for it to be water
  line: 3, // the line along the top of the water, in pixels
  dots: 1, // for the views of particles: the picture's pixels to one cell (a particle is one pixel)
  deep: GAME.deep, // one bit particles: how far down from the top of the water they all show, in cells
  thin: GAME.thin, // and below that, over how many cells they thin out to none (0: they stop at once)
  bend: GAME.bend, // how they thin: 1 evenly; more, most gone early and a few lasting far down
};
const SPEED = { speed: GAME.speed }; // the water's time against ours
// the part of the tank the game shows, in cells
const crop = () => (WATER.across === GAME.left * 2 + GAME.across ? { left: GAME.left, top: GAME.top, across: GAME.across, down: GAME.down } : null); // (while the tank is the game's size)

// Each number: what the page calls it, and how far its slider goes, [least, most, step].
const RANGE = {
  // the water
  across: ['detail: cells across', 32, 128, 8],
  fill: ['how much water', 0.12, 0.8, 0.01],
  speed: ['speed', 0.2, 2, 0.05],
  splash: ['thick to lively', 0.5, 1, 0.01],
  rub: ['comes to rest: slowly to quickly', 0, 8, 0.1],
  // what stirs it
  rock: ['rocked side to side', 0, 0.3, 0.001],
  rockTime: ['in what time (1: the water’s own)', 0.3, 2.5, 0.01],
  wander: ['strays from that time', 0, 1, 0.01],
  second: ['a quicker rocking with it', 0, 2.5, 0.05],
  wind: ['wind, in gusts', 0, 1, 0.002],
  waves: ['the shortest waves it raises: humps', 2, 10, 0.5],
  heave: ['shaken up and down', 0, 1.5, 0.01],
  knocks: ['knocks a second', 0, 3, 0.05],
  knock: ['a knock, how hard', 0, 3, 0.05],
  lumps: ['lumps from below, a second', 0, 20, 0.5],
  lump: ['a lump, how hard', 0, 4, 0.05],
  // the picture
  px: ['water and line: pixels to a cell', 1, 4, 1],
  smooth: ['smoothness of the edge', 0.7, 3.5, 0.05],
  edge: ['how much water makes a pixel', 0.1, 0.7, 0.01],
  line: ['line along the top, pixels', 0, 4, 1],
  dots: ['particles: pixels to a cell', 1, 5, 1],
  deep: ['one bit particles: how deep they all show, cells', 0.25, 20, 0.25],
  thin: ['then thin out to none over, cells', 0, 40, 0.5],
  bend: ['thin evenly, or most of them early', 0.3, 5, 0.1],
  // the workings
  pressure: ['pressure: times over', 4, 60, 1],
  apart: ['pushed apart: times', 0, 3, 1],
  drift: ['a full cell lets out', 0, 1, 0.05],
  gravity: ['gravity', 2, 30, 0.1],
};
const GROUPS = {
  'set-water': [
    [WATER, 'across', true],
    [WATER, 'fill', true],
    [SPEED, 'speed', false],
    [WATER, 'splash', false],
    [WATER, 'rub', false],
  ],
  'set-picture': [
    [PICTURE, 'dots', false],
    [PICTURE, 'deep', false],
    [PICTURE, 'thin', false],
    [PICTURE, 'bend', false],
    [PICTURE, 'px', false],
    [PICTURE, 'smooth', false],
    [PICTURE, 'edge', false],
    [PICTURE, 'line', false],
  ],
  'set-works': [
    [WATER, 'pressure', false],
    [WATER, 'apart', false],
    [WATER, 'drift', false],
    [WATER, 'gravity', false],
  ],
};
const was = JSON.parse(JSON.stringify({ WATER, STIR, PICTURE, SPEED }));
const now = { WATER, STIR, PICTURE, SPEED };

let seed = Math.floor(Math.random() * 2 ** 32);
let water = null;
let stirring = null;
let pic = null;
let mood = 0;
// "try to do it with 1 bit particles", "only the highest particles should be visible": the
// view the page opens on, until another is picked (which this browser then remembers)
let view = 'dots';
const grains = () => view === 'particles' || view === 'dots';
const pxNow = () => (grains() ? PICTURE.dots : PICTURE.px);
let tilt = null; // the pull on the water from the phone's own tilt, when it is asked for
let image = null;
let pixels = null;
const canvas = $('water');
const g = canvas.getContext('2d');

function build() {
  WATER.down = Math.round(WATER.across / 2);
  water = new Water(WATER, seed);
  stirring = newStir(seed);
  pic = null;
  fit();
}

// The picture in whole screen pixels to each of its own, as wide as the page allows.
function fit() {
  const across = WATER.across * pxNow();
  const down = WATER.down * pxNow();
  const ratio = window.devicePixelRatio || 1;
  const room = $('tank').clientWidth - 2;
  const k = Math.max(1, Math.floor((room * ratio) / across));
  canvas.width = across;
  canvas.height = down;
  canvas.style.width = `${(across * k) / ratio}px`;
  canvas.style.height = `${(down * k) / ratio}px`;
  image = g.createImageData(across, down);
  pixels = new Uint32Array(image.data.buffer);
}

function draw() {
  const px = pxNow();
  const across = WATER.across * px;
  const down = WATER.down * px;
  if (canvas.width !== across || canvas.height !== down) fit();
  // (all the particles, coloured, need no smooth picture of the water; the others do)
  if (view === 'particles') pic = pic && pic.across === across && pic.down === down ? pic : { across, down };
  else pic = water.picture(px, PICTURE.smooth, pic && pic.ink ? pic : null);
  paint(pixels, water, pic, { view, ...PICTURE, px, crop: view === 'dots' ? crop() : null });
  g.putImageData(image, 0, 0);
}

// --- time ---

let last = null;
let owed = 0;
let cost = 0; // milliseconds a step, about
let shown = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = last == null ? 0 : Math.min(0.1, (t - last) / 1000);
  last = t;
  owed += dt * SPEED.speed;
  const step = WATER.step;
  let steps = Math.floor(owed / step);
  owed -= steps * step;
  // if it cannot keep up, the water goes slower; it never falls further behind
  const most = Math.max(1, Math.min(4, Math.floor(12 / Math.max(0.5, cost))));
  if (steps > most) {
    steps = most;
    owed = 0;
  }
  const t0 = performance.now();
  for (let k = 0; k < steps; k++) {
    const pull = stir(stirring, mood, water);
    if (tilt) water.step(pull.ax + tilt.x, pull.ay + tilt.y + WATER.gravity);
    else water.step(pull.ax, pull.ay);
  }
  if (steps > 0) cost += ((performance.now() - t0) / steps - cost) * 0.05;
  draw();
  if (t - shown > 500) {
    shown = t;
    say();
  }
}

// --- the page ---

const tidy = (v) => String(Math.round(v * 1000) / 1000);

function say() {
  if (!water) return;
  $('now').textContent = `mood ${mood.toFixed(2)}. ${water.n} particles in ${WATER.across} by ${WATER.down} cells, ${cost.toFixed(1)} ms a step. it sloshes once in ${((2 * Math.PI) / water.sloshRate(1) / SPEED.speed).toFixed(2)} s.`;
  const changed = [];
  for (const [group, set] of Object.entries(now)) {
    for (const [name, value] of Object.entries(set)) {
      const before = was[group][name];
      if (name === 'down') continue;
      if (Array.isArray(value)) {
        if (value[0] !== before[0] || value[1] !== before[1]) changed.push(`${RANGE[name]?.[0] ?? name} (${name}): ${tidy(value[0])} placid, ${tidy(value[1])} violent (was ${tidy(before[0])}, ${tidy(before[1])})`);
      } else if (value !== before) changed.push(`${RANGE[name]?.[0] ?? name} (${name}): ${tidy(value)} (was ${tidy(before)})`);
    }
  }
  $('readout').textContent = changed.length ? `changed from the game:\n${changed.join('\n')}` : 'as in the game';
}

function setMood(v) {
  mood = clamp(v);
  $('mood').value = String(mood);
  $('mood-out').textContent = mood.toFixed(2);
}

function slider([, least, most, by], value, on) {
  const input = document.createElement('input');
  input.type = 'range';
  [input.min, input.max, input.step] = [least, most, by].map(String);
  input.value = String(value);
  const out = document.createElement('output');
  out.textContent = tidy(value);
  input.addEventListener('input', () => {
    out.textContent = tidy(Number(input.value));
    on(Number(input.value));
    say();
  });
  return [input, out];
}

function sliders() {
  for (const [id, rows] of Object.entries(GROUPS)) {
    const box = $(id);
    box.replaceChildren();
    for (const [set, name, again] of rows) {
      const row = document.createElement('label');
      const label = document.createElement('span');
      label.textContent = RANGE[name][0];
      row.append(
        label,
        ...slider(RANGE[name], set[name], (v) => {
          set[name] = v;
          if (again) build();
          else if (set === WATER) water.o[name] = v;
          else if (set === PICTURE) fit();
        })
      );
      box.append(row);
    }
  }
  const box = $('set-stir');
  box.replaceChildren();
  for (const name of Object.keys(STIR)) {
    const row = document.createElement('div');
    row.className = 'pair';
    const label = document.createElement('span');
    label.textContent = RANGE[name][0];
    row.append(label, ...slider(RANGE[name], STIR[name][0], (v) => (STIR[name][0] = v)), ...slider(RANGE[name], STIR[name][1], (v) => (STIR[name][1] = v)));
    box.append(row);
  }
}

$('mood').addEventListener('input', () => {
  clearInterval(settling);
  setMood(Number($('mood').value));
});
for (const b of document.querySelectorAll('button[data-mood]')) {
  b.addEventListener('click', () => {
    clearInterval(settling);
    setMood(Number(b.dataset.mood));
  });
}
// something scary: the tank is knocked and the mood jumps, then goes back down by itself
let settling = null;
$('scare').addEventListener('click', () => {
  clearInterval(settling);
  knock(stirring, 1.1);
  setMood(0.9);
  settling = setInterval(() => {
    setMood(mood * 0.9 < 0.02 ? 0 : mood * 0.9);
    if (mood === 0) clearInterval(settling);
  }, 700);
});
$('knock').addEventListener('click', () => knock(stirring, 1.1));
$('still').addEventListener('click', () => {
  seed = Math.floor(Math.random() * 2 ** 32);
  build();
});
for (const b of document.querySelectorAll('button[data-view]')) {
  b.addEventListener('click', () => {
    view = b.dataset.view;
    for (const o of document.querySelectorAll('button[data-view]')) o.classList.toggle('on', o === b);
    try {
      localStorage.setItem('water-view', view);
    } catch {}
    fit();
  });
}
$('reset').addEventListener('click', () => {
  for (const [group, set] of Object.entries(was)) {
    for (const [name, value] of Object.entries(set)) now[group][name] = Array.isArray(value) ? [...value] : value;
  }
  sliders();
  build();
  say();
});

// The phone's own tilt as the pull on the water: hold it upright and tip it.
function tilted(e) {
  if (e.beta == null || e.gamma == null) return;
  const beta = (e.beta * Math.PI) / 180;
  const gamma = (e.gamma * Math.PI) / 180;
  tilt = { x: WATER.gravity * Math.cos(beta) * Math.sin(gamma), y: -WATER.gravity * Math.sin(beta) };
}
$('tilt').addEventListener('click', async () => {
  if (tilt) {
    removeEventListener('deviceorientation', tilted);
    tilt = null;
    $('tilt').classList.remove('on');
    return;
  }
  try {
    const ask = window.DeviceOrientationEvent?.requestPermission;
    if (typeof ask === 'function' && (await ask.call(window.DeviceOrientationEvent)) !== 'granted') return;
  } catch {
    return;
  }
  addEventListener('deviceorientation', tilted);
  $('tilt').classList.add('on');
});

// A finger or the mouse across the water pushes it.
let held = null;
const place = (e) => {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - box.left) / box.width) * WATER.wide,
    y: (1 - (e.clientY - box.top) / box.height) * WATER.wide * (WATER.down / WATER.across),
    t: e.timeStamp,
  };
};
$('tank').addEventListener('pointerdown', (e) => {
  held = place(e);
  $('tank').setPointerCapture(e.pointerId);
});
$('tank').addEventListener('pointermove', (e) => {
  if (!held) return;
  const at = place(e);
  const dt = Math.max(0.008, (at.t - held.t) / 1000);
  const vx = clamp((at.x - held.x) / dt, -4, 4);
  const vy = clamp((at.y - held.y) / dt, -4, 4);
  water.push(at.x, at.y, WATER.wide * 0.09, vx * 0.5, vy * 0.5);
  held = at;
});
for (const kind of ['pointerup', 'pointercancel']) $('tank').addEventListener(kind, () => (held = null));

const ready = document.fonts?.ready ?? Promise.resolve();
ready.then(() => {
  const ask = new URLSearchParams(location.search);
  try {
    view = localStorage.getItem('water-view') || view;
  } catch {}
  if (ask.get('view')) view = ask.get('view');
  if (!document.querySelector(`button[data-view="${view}"]`)) view = 'dots';
  for (const o of document.querySelectorAll('button[data-view]')) o.classList.toggle('on', o.dataset.view === view);
  sliders();
  build();
  setMood(Number(ask.get('mood')) || 0);
  say();
  addEventListener('resize', fit);
  requestAnimationFrame(frame);
  // for looking at it from outside
  window.__water = {
    get water() {
      return water;
    },
    STIR,
    WATER,
    PICTURE,
    setMood,
    knock: (v = 1.1) => knock(stirring, v),
    // the water `secs` on, all at once, and drawn (where the page is given few frames)
    run: (secs) => {
      for (let k = 0; k < Math.round(secs / WATER.step); k++) {
        const pull = stir(stirring, mood, water);
        water.step(pull.ax, pull.ay);
      }
      draw();
      say();
    },
  };
});
