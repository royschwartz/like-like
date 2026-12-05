// The water study (December 4: "Can you build a 2d real simulation of waves using physics",
// "then we bring it into the game, stylezed if necessary"; and, once it was in the game, "give
// me controls with the game screen on. I want to be able to adjust thinness and also step rate
// length eg we can set it at 20ms per step, and then speed . I also want a width adjustment and
// a zoom in ability so I can show a really longer version if i want too"). The game itself is
// in a frame at the top, the real page, risen from bed, and stays in sight: its own water
// (esoteric/sea.js, esoteric/water.js) is drawn there as ever, and this page sets its mood and
// its numbers from outside. Under it a slider for every number, and the whole tank bigger,
// painted here from the game's own water. What is set here is only on this page; the readout
// at the bottom says what differs from the game, to send back.

import { CONFIG } from '../../src/config.js';
import { TEXT } from '../../src/text.js';
import { WATER, STIR } from '../../esoteric/water.js?v=8';
import { paint } from './paint.js?v=8';

const $ = (id) => document.getElementById(id);
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const copy = (o) => JSON.parse(JSON.stringify(o));

// The game's own numbers (this page reads the game's files), and what they are set to here.
const game = { WATER: copy(WATER), STIR: copy(STIR), PICTURE: copy(CONFIG.water) };
const now = { WATER: copy(WATER), STIR: copy(STIR), PICTURE: copy(CONFIG.water) };
// how the whole tank is painted under the sliders: only here
const TANK = { dots: 1, px: 3, line: 3 };
const tankWas = copy(TANK);
// the game in the frame: its water's numbers, its picture's and its sea, once it is up
let inside = null;

// Each number: what the page calls it, and how far its slider goes, [least, most, step]; a
// fourth is what the slider's number is multiplied by to be the game's (thousandths of a second
// to seconds).
const RANGE = {
  // how thin
  rise: ['thin toward the top over, cells', 0, 10, 0.25],
  deep: ['how deep they all show, cells', 0.25, 20, 0.25],
  thin: ['thin toward the bottom over, cells', 0, 40, 0.5],
  side: ['thin toward each side over, cells', 0, 60, 1],
  bend: ['thin evenly, or most of them early', 0.3, 5, 0.1],
  smooth: ['smoothness of the water’s edge', 0.7, 3.5, 0.05],
  edge: ['how much water makes a pixel', 0.1, 0.7, 0.01],
  // the time
  every: ['a new picture every, ms', 10, 400, 5],
  speed: ['speed: the water’s time against ours', 0.05, 2, 0.05],
  step: ['the water’s own step, ms', 2, 20, 0.5, 0.001],
  rises: ['follows the mood up in, seconds', 0.1, 3, 0.1],
  settles: ['and down in, seconds', 0.5, 15, 0.5],
  // width and zoom
  across: ['width: pixels across', 16, 240, 2],
  wide: ['how much of the screen’s width, hundredths', 10, 60, 0.5],
  pixel: ['zoom: screen pixels to a pixel (0: to fit that width)', 0, 12, 1],
  down: ['height: pixels down', 12, 40, 1],
  top: ['cropped off the top, cells', 0, 20, 1],
  left: ['cropped off each side, cells', 0, 20, 1],
  // the water
  fill: ['how much water', 0.12, 0.8, 0.01],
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
  // the workings
  pressure: ['pressure: times over', 4, 60, 1],
  apart: ['pushed apart: times', 0, 3, 1],
  drift: ['a full cell lets out', 0, 1, 0.05],
  gravity: ['gravity', 2, 30, 0.1],
  jolt: ['a fright knocks it, how hard', 0, 4, 0.1],
  // the whole tank, bigger
  dots: ['particles: pixels to a cell', 1, 5, 1],
  px: ['water and line: pixels to a cell', 1, 4, 1],
  line: ['line along the top, pixels', 0, 4, 1],
};
// Where each slider is, and of which numbers: [group, name].
const GROUPS = {
  'set-thin': [['PICTURE', 'rise'], ['PICTURE', 'deep'], ['PICTURE', 'thin'], ['PICTURE', 'side'], ['PICTURE', 'bend'], ['PICTURE', 'smooth'], ['PICTURE', 'edge']],
  'set-time': [['PICTURE', 'every'], ['PICTURE', 'speed'], ['WATER', 'step'], ['PICTURE', 'rises'], ['PICTURE', 'settles']],
  'set-size': [['PICTURE', 'across'], ['PICTURE', 'wide'], ['PICTURE', 'pixel'], ['PICTURE', 'down'], ['PICTURE', 'top'], ['PICTURE', 'left']],
  'set-water': [['WATER', 'fill'], ['WATER', 'splash'], ['WATER', 'rub']],
  'set-works': [['WATER', 'pressure'], ['WATER', 'apart'], ['WATER', 'drift'], ['WATER', 'gravity'], ['PICTURE', 'jolt']],
};
// what a change asks of the game: its picture made again (the same water going on, unless the
// tank is another size now), or still water in a new tank; the rest is read as it goes
const AGAIN = new Set(['across', 'left', 'down', 'pixel', 'wide', 'every', 'rises', 'settles']);
const FRESH = new Set(['fill']);

let mood = 0;
let own = false; // the game's water follows the game's own mood, not the slider
let view = 'dots';
let pic = null;
let image = null;
let pixels = null;
const canvas = $('water');
const g = canvas.getContext('2d');

// --- the game in the frame ---

// The mood, to the game in the frame: set over its own, or left to it.
function tell() {
  const host = $('game').contentDocument?.getElementById('waves');
  if (!host) return;
  if (own) delete host.dataset.moodSet;
  else host.dataset.moodSet = String(mood);
}

// Every number here, to the game in the frame.
function give() {
  if (!inside) return;
  for (const [name, value] of Object.entries(now.PICTURE)) inside.picture[name] = value;
  for (const [name, value] of Object.entries(now.WATER)) inside.WATER[name] = value;
  for (const [name, value] of Object.entries(now.STIR)) inside.STIR[name] = [...value];
}

// One number changed: to the game, and whatever else it asks.
function changed(group, name) {
  if (!inside) return;
  give();
  if (group === 'WATER') {
    if (FRESH.has(name)) inside.again({ fresh: true });
    else if (inside.sea) inside.sea.water.o[name] = now.WATER[name];
  } else if (group === 'PICTURE' && AGAIN.has(name)) inside.again();
  if (group === 'PICTURE' && AGAIN.has(name)) requestAnimationFrame(slice);
  pic = null;
}

// How much of the game's foot the window shows: from a little over its stat row down.
function slice() {
  const frame = $('game');
  const bar = frame.contentDocument?.getElementById('bar');
  if (!bar) return;
  const tall = frame.clientHeight - bar.getBoundingClientRect().top + 14;
  if (tall > 40) $('window').style.setProperty('--slice', `${Math.round(tall)}px`);
}

// The game in the frame: once it is up, rise from bed (every press of the waking, with rise
// chosen where it is offered), and take its water in hand.
async function enter() {
  const frame = $('game');
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  let w = null;
  for (let k = 0; k < 200; k++) {
    w = frame.contentWindow;
    if (w?.__likelike && w.__sea) break;
    await pause(100);
  }
  if (!w?.__likelike || !w.__sea) return;
  const { game: g0, act, view: look, renderer } = w.__likelike;
  for (let k = 0; k < 40; k++) {
    const v = look(g0);
    if (!v.event) break;
    const options = v.event.options || [];
    const rise = options.findIndex((o) => o.label === TEXT.waking.rise);
    const events = act(g0, rise >= 0 ? { type: 'choose', index: rise } : options.length ? { type: 'choose', index: 0 } : { type: 'next' }) || [];
    renderer.draw(look(g0), events);
    await pause(30);
  }
  inside = w.__sea;
  // what was set here before the game was up
  give();
  inside.again({ fresh: true });
  tell();
  slice();
  say();
}

// --- the whole tank, bigger ---

const grains = () => view === 'particles' || view === 'dots';
const pxNow = () => (grains() ? TANK.dots : TANK.px);
const crop = () => ({ left: now.PICTURE.left, top: now.PICTURE.top, across: now.PICTURE.across, down: now.PICTURE.down });

function drawTank() {
  const water = inside?.sea?.water;
  if (!water) return;
  const px = pxNow();
  const across = water.o.across * px;
  const down = water.o.down * px;
  if (canvas.width !== across || canvas.height !== down || !pixels) {
    const ratio = window.devicePixelRatio || 1;
    const room = $('tank').clientWidth - 2;
    const k = Math.max(1, Math.floor((room * ratio) / across));
    canvas.width = across;
    canvas.height = down;
    canvas.style.width = `${(across * k) / ratio}px`;
    canvas.style.height = `${(down * k) / ratio}px`;
    image = g.createImageData(across, down);
    pixels = new Uint32Array(image.data.buffer);
    pic = null;
  }
  // (all the particles, coloured, need no smooth picture of the water; the others do)
  if (view === 'particles') pic = pic && pic.across === across && pic.down === down ? pic : { across, down };
  else pic = water.picture(px, now.PICTURE.smooth, pic && pic.ink ? pic : null);
  const { edge, deep, thin, bend, rise, side } = now.PICTURE;
  paint(pixels, water, pic, { view, edge, deep, thin, bend, rise, side, line: TANK.line, px, crop: view === 'dots' ? crop() : null });
  g.putImageData(image, 0, 0);
}

// --- the page ---

const tidy = (v) => String(Math.round(v * 1000) / 1000);
const shown = (name, value) => value / (RANGE[name]?.[4] ?? 1); // as its slider says it

function say() {
  const water = inside?.sea?.water;
  const p = now.PICTURE;
  const size = water ? ` the picture ${p.across} by ${p.down} pixels, each ${inside.view?.pixel ?? '?'} of the screen’s; the tank ${water.o.across} by ${water.o.down} cells, ${water.n} particles, ${(inside.view?.cost ?? 0).toFixed(1)} ms a step.` : '';
  // how the time goes: a picture is made when the water has stepped, and no oftener than `every`
  const stepMs = now.WATER.step * 1000;
  const stepEvery = stepMs / p.speed; // of ours
  const pace =
    p.every >= stepEvery
      ? ` a picture every ${tidy(p.every)} ms, in which the water goes on ${tidy(p.every * p.speed)} ms of its own, in steps of ${tidy(stepMs)}.`
      : ` the water takes a step of ${tidy(stepMs)} ms every ${tidy(stepEvery)} ms of ours, and a picture is made then (the game looks every ${tidy(p.every)} ms).`;
  $('now').textContent = `${own ? 'the game’s own mood.' : `mood ${mood.toFixed(2)}.`}${size}${pace}`;
  const lines = [];
  for (const group of ['PICTURE', 'WATER', 'STIR']) {
    for (const [name, value] of Object.entries(now[group])) {
      const was = game[group][name];
      const label = `${RANGE[name]?.[0] ?? name} (${name})`;
      if (Array.isArray(value)) {
        if (value[0] !== was[0] || value[1] !== was[1]) lines.push(`${label}: ${tidy(value[0])} placid, ${tidy(value[1])} violent (the game: ${tidy(was[0])}, ${tidy(was[1])})`);
      } else if (value !== was) lines.push(`${label}: ${tidy(shown(name, value))} (the game: ${tidy(shown(name, was))})`);
    }
  }
  $('readout').textContent = lines.length ? `changed from the game:\n${lines.join('\n')}` : 'as in the game';
}

function setMood(v, { byHand = true } = {}) {
  mood = clamp(v);
  if (byHand) own = false;
  $('own').classList.toggle('on', own);
  $('mood').value = String(mood);
  $('mood-out').textContent = mood.toFixed(2);
  tell();
  say();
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

function row(name, value, on) {
  const box = document.createElement('label');
  const label = document.createElement('span');
  label.textContent = RANGE[name][0];
  box.append(label, ...slider(RANGE[name], value, on));
  return box;
}

function sliders() {
  for (const [id, rows] of Object.entries(GROUPS)) {
    const box = $(id);
    box.replaceChildren();
    for (const [group, name] of rows) {
      const scale = RANGE[name][4] ?? 1;
      box.append(
        row(name, now[group][name] / scale, (v) => {
          now[group][name] = v * scale;
          changed(group, name);
        })
      );
    }
  }
  const stirs = $('set-stir');
  stirs.replaceChildren();
  for (const name of Object.keys(now.STIR)) {
    const box = document.createElement('div');
    box.className = 'pair';
    const label = document.createElement('span');
    label.textContent = RANGE[name][0];
    const set = (i) => (v) => {
      now.STIR[name][i] = v;
      changed('STIR', name);
    };
    box.append(label, ...slider(RANGE[name], now.STIR[name][0], set(0)), ...slider(RANGE[name], now.STIR[name][1], set(1)));
    stirs.append(box);
  }
  const tank = $('set-tank');
  tank.replaceChildren();
  for (const name of Object.keys(TANK)) {
    tank.append(
      row(name, TANK[name], (v) => {
        TANK[name] = v;
        pic = null;
      })
    );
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
// something scary: the mood jumps (which knocks the tank, as in the game), then goes back down
// by itself
let settling = null;
$('scare').addEventListener('click', () => {
  clearInterval(settling);
  setMood(0.9);
  settling = setInterval(() => {
    setMood(mood * 0.9 < 0.02 ? 0 : mood * 0.9);
    if (mood === 0) clearInterval(settling);
  }, 700);
});
$('knock').addEventListener('click', () => inside?.knock(1.1));
$('still').addEventListener('click', () => {
  inside?.again({ fresh: true });
  pic = null;
});
// the game's own mood again: play it in the frame, and watch
$('own').addEventListener('click', () => {
  clearInterval(settling);
  own = !own;
  $('own').classList.toggle('on', own);
  tell();
  say();
});
$('whole').addEventListener('click', () => {
  const on = $('top').classList.toggle('whole');
  $('whole').classList.toggle('on', on);
});
for (const b of document.querySelectorAll('button[data-view]')) {
  b.addEventListener('click', () => {
    view = b.dataset.view;
    for (const o of document.querySelectorAll('button[data-view]')) o.classList.toggle('on', o === b);
    pixels = null;
  });
}
$('reset').addEventListener('click', () => {
  for (const group of Object.keys(game)) now[group] = copy(game[group]);
  Object.assign(TANK, tankWas);
  sliders();
  give();
  inside?.again({ fresh: true });
  pixels = null;
  requestAnimationFrame(slice);
  say();
});

// A finger or the mouse across the tank pushes the water.
let held = null;
const place = (e) => {
  const water = inside?.sea?.water;
  if (!water) return null;
  const box = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - box.left) / box.width) * water.o.wide,
    y: (1 - (e.clientY - box.top) / box.height) * water.o.wide * (water.o.down / water.o.across),
    t: e.timeStamp,
  };
};
$('tank').addEventListener('pointerdown', (e) => {
  held = place(e);
  $('tank').setPointerCapture(e.pointerId);
});
$('tank').addEventListener('pointermove', (e) => {
  const at = held && place(e);
  if (!at) return;
  const dt = Math.max(0.008, (at.t - held.t) / 1000);
  const vx = clamp((at.x - held.x) / dt, -4, 4);
  const vy = clamp((at.y - held.y) / dt, -4, 4);
  inside.sea.water.push(at.x, at.y, WATER.wide * 0.09, vx * 0.5, vy * 0.5);
  held = at;
});
for (const kind of ['pointerup', 'pointercancel']) $('tank').addEventListener(kind, () => (held = null));

const ready = document.fonts?.ready ?? Promise.resolve();
ready.then(() => {
  const ask = new URLSearchParams(location.search);
  if (ask.get('view') && document.querySelector(`button[data-view="${ask.get('view')}"]`)) view = ask.get('view');
  for (const o of document.querySelectorAll('button[data-view]')) o.classList.toggle('on', o.dataset.view === view);
  if (ask.get('whole')) $('whole').click();
  sliders();
  setMood(Number(ask.get('mood')) || 0);
  addEventListener('resize', () => {
    pixels = null;
    slice();
  });
  // the tank under the sliders, and the line that says how it is going
  setInterval(drawTank, 70);
  setInterval(() => {
    say();
    slice(); // (the game in the frame may have been laid out again)
  }, 500);
  enter();
  // for looking at it from outside
  window.__water = {
    get inside() {
      return inside;
    },
    now,
    game,
    setMood,
    changed,
    // the game's water `secs` of its own time on, all at once, and drawn (where the page is
    // given few frames)
    run: (secs) => {
      inside?.run(secs, mood);
      drawTank();
      say();
    },
  };
});
