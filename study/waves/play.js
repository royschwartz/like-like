// The waves study: the game's own waves (esoteric/waves.js), with the mood on a slider and
// every number of the sea on two, what it is calm and what it is fierce. What is set here is
// only on this page; the readout at the bottom says it, to send back.

import { CONFIG } from '../../src/config.js';
import { SEA, show } from '../../esoteric/waves.js';

const $ = (id) => document.getElementById(id);
const game = { sea: JSON.parse(JSON.stringify(SEA)), waves: { ...CONFIG.waves } };

// How far each slider goes: [least, most, step].
const RANGE = {
  high: [0, 9, 0.1],
  long: [8, 48, 0.5],
  fast: [0, 30, 0.2],
  sharp: [0, 1, 0.05],
  lean: [0, 0.8, 0.01],
  chop: [0, 0.6, 0.01],
  uneven: [0, 0.6, 0.01],
  line: [0.5, 3, 0.05],
  back: [0.5, 6, 0.1],
  lull: [0.5, 4, 0.1],
  slashEvery: [4, 40, 0.5],
  slashWide: [0.5, 3, 0.05],
  slashFast: [0, 16, 0.1],
  glints: [0, 8, 0.1],
  glintFor: [0.2, 3, 0.05],
  level: [0.2, 0.7, 0.01],
};
const PICTURE = {
  across: [32, 96, 1],
  down: [14, 40, 1],
  tall: [0.8, 2.5, 0.05],
  frames: [1, 6, 1],
  rises: [0.1, 3, 0.1],
  settles: [0.5, 15, 0.5],
};

let mood = 0;
let views = [];
const seed = Math.floor(Math.random() * 2 ** 32);

function start() {
  for (const v of views) v.stop();
  views = [];
  for (const id of ['small', 'big']) {
    const host = $(id);
    host.replaceChildren();
    const view = show(host, { mood: () => mood, seed });
    if (view) views.push(view);
  }
  // the bigger view: the same picture, a whole number of times bigger, as wide as the page
  const small = $('small').querySelector('canvas');
  const room = $('big').parentElement.clientWidth - 2 * parseFloat(getComputedStyle($('big').parentElement).paddingLeft);
  const zoom = Math.max(1, Math.floor(room / small.getBoundingClientRect().width));
  $('big').style.setProperty('--zoom', String(zoom));
  views[1]?.fit();
  say();
}

function setMood(v) {
  mood = Math.max(0, Math.min(1, v));
  $('mood').value = String(mood);
  $('mood-out').textContent = mood.toFixed(2);
  say();
}

const tidy = (v) => String(Math.round(v * 1000) / 1000);

function say() {
  const changed = [];
  for (const [name, now] of Object.entries(SEA)) {
    const was = game.sea[name];
    if (now[0] !== was[0] || now[1] !== was[1]) changed.push(`${name}: ${tidy(now[0])} calm, ${tidy(now[1])} fierce (the game: ${tidy(was[0])}, ${tidy(was[1])})`);
  }
  for (const [name, was] of Object.entries(game.waves)) {
    if (CONFIG.waves[name] !== was) changed.push(`${name}: ${tidy(CONFIG.waves[name])} (the game: ${tidy(was)})`);
  }
  const canvas = $('small').querySelector('canvas');
  const size = canvas ? `${CONFIG.waves.across} by ${CONFIG.waves.down} pixels, each ${canvas.width / CONFIG.waves.across} of the screen's` : '';
  $('now').textContent = `mood ${mood.toFixed(2)}. ${size}`;
  $('readout').textContent = changed.length ? `changed from the game:\n${changed.join('\n')}` : 'as the game has it';
}

function slider(range, value, on) {
  const input = document.createElement('input');
  input.type = 'range';
  [input.min, input.max, input.step] = range.map(String);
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

function build() {
  const sea = $('sea');
  sea.replaceChildren();
  for (const name of Object.keys(SEA)) {
    const row = document.createElement('div');
    row.className = 'pair';
    const label = document.createElement('span');
    label.textContent = name;
    row.append(label, ...slider(RANGE[name], SEA[name][0], (v) => (SEA[name][0] = v)), ...slider(RANGE[name], SEA[name][1], (v) => (SEA[name][1] = v)));
    sea.append(row);
  }
  const picture = $('picture');
  picture.replaceChildren();
  for (const name of Object.keys(PICTURE)) {
    const row = document.createElement('label');
    const label = document.createElement('span');
    label.textContent = name;
    row.append(label, ...slider(PICTURE[name], CONFIG.waves[name], (v) => {
      CONFIG.waves[name] = v;
      start();
    }));
    picture.append(row);
  }
}

$('mood').addEventListener('input', () => setMood(Number($('mood').value)));
for (const b of document.querySelectorAll('button[data-mood]')) b.addEventListener('click', () => setMood(Number(b.dataset.mood)));
// something scary: the mood jumps, then goes back down by itself over some seconds, as in the game
let settling = null;
$('scare').addEventListener('click', () => {
  clearInterval(settling);
  setMood(0.9);
  settling = setInterval(() => {
    setMood(mood * 0.9 < 0.02 ? 0 : mood * 0.9);
    if (mood === 0) clearInterval(settling);
  }, 700);
});
$('press').addEventListener('click', () => $('row').classList.toggle('pressed'));
$('reset').addEventListener('click', () => {
  for (const [name, was] of Object.entries(game.sea)) SEA[name] = [...was];
  Object.assign(CONFIG.waves, game.waves);
  build();
  start();
  say();
});

const ready = document.fonts?.ready ?? Promise.resolve();
ready.then(() => {
  build();
  start();
  const from = Number(new URLSearchParams(location.search).get('mood'));
  setMood(Number.isFinite(from) ? from : 0);
  addEventListener('resize', start);
});
