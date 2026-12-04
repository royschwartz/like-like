// The waves study (December 4: "Create a separate study page please", "in the study I should
// be able to control the placidity/violence with a slider", "and give me other settings"): the
// game's own waves (esoteric/waves.js), with the mood on a slider, placid to violent, and
// every number of the water on two, what it is placid and what it is violent. What is set here is
// only on this page; the readout at the bottom says it, to send back.

import { CONFIG } from '../../src/config.js';
import { SEA, show } from '../../esoteric/waves.js';

const $ = (id) => document.getElementById(id);
const game = { sea: JSON.parse(JSON.stringify(SEA)), waves: { ...CONFIG.waves } };

// Each number of the water: what the page calls it, and how far its sliders go, [least, most, step].
const RANGE = {
  high: ['height', 0, 10, 0.1],
  long: ['wave length', 8, 48, 0.5],
  beat: ['rise and fall, seconds', 0.3, 8, 0.05],
  against: ['rises where it stands', 0, 1, 0.05],
  uneven: ['each its own height', 0, 1, 0.05],
  sharp: ['pointed crests', 0, 1, 0.05],
  lean: ['lean', 0, 0.6, 0.01],
  chop: ['small quick waves', 0, 0.8, 0.01],
  boil: ['lumps heaving up', 0, 1.5, 0.05],
  line: ['thin of the line', 0.5, 3, 0.05],
  back: ['thick of a stroke', 0.5, 7, 0.1],
  lull: ['stroke in a trough', 0.5, 4, 0.1],
  gaps: ['cut away in front', 0, 1, 0.01],
  slashEvery: ['between slashes', 4, 40, 0.5],
  slashWide: ['slash, how wide', 0.5, 3, 0.05],
  slashFast: ['slash, how fast', 0, 16, 0.1],
  glints: ['pieces under the line', 0, 8, 0.1],
  glintFor: ['a piece lasts, seconds', 0.2, 3, 0.05],
  level: ['level of the line', 0.2, 0.8, 0.01],
};
const PICTURE = {
  across: ['pixels across', 24, 96, 1],
  down: ['pixels down', 12, 40, 1],
  tall: ['height, in the type', 0.8, 2.6, 0.02],
  frames: ['frames to a picture', 1, 6, 1],
  quick: ['every frame from mood', 0, 1, 0.05],
  rises: ['follows the mood up, seconds', 0.1, 3, 0.1],
  settles: ['and down, seconds', 0.5, 15, 0.5],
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
    if (now[0] !== was[0] || now[1] !== was[1]) changed.push(`${RANGE[name]?.[0] ?? name} (${name}): ${tidy(now[0])} placid, ${tidy(now[1])} violent (the game: ${tidy(was[0])}, ${tidy(was[1])})`);
  }
  for (const [name, was] of Object.entries(game.waves)) {
    if (CONFIG.waves[name] !== was) changed.push(`${PICTURE[name]?.[0] ?? name} (${name}): ${tidy(CONFIG.waves[name])} (the game: ${tidy(was)})`);
  }
  const canvas = $('small').querySelector('canvas');
  const size = canvas ? `${CONFIG.waves.across} by ${CONFIG.waves.down} pixels, each ${canvas.width / CONFIG.waves.across} of the screen's` : '';
  $('now').textContent = `mood ${mood.toFixed(2)}. ${size}`;
  $('readout').textContent = changed.length ? `changed from the game:\n${changed.join('\n')}` : 'as the game has it';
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

function build() {
  const sea = $('sea');
  sea.replaceChildren();
  for (const name of Object.keys(SEA)) {
    const range = RANGE[name] ?? [name, 0, Math.max(1, SEA[name][1] * 2), 0.01];
    const row = document.createElement('div');
    row.className = 'pair';
    const label = document.createElement('span');
    label.textContent = range[0];
    row.append(label, ...slider(range, SEA[name][0], (v) => (SEA[name][0] = v)), ...slider(range, SEA[name][1], (v) => (SEA[name][1] = v)));
    sea.append(row);
  }
  const picture = $('picture');
  picture.replaceChildren();
  for (const name of Object.keys(PICTURE)) {
    const row = document.createElement('label');
    const label = document.createElement('span');
    label.textContent = PICTURE[name][0];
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
