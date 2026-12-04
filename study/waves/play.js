// The waves study (December 4: "Create a separate study page please", "in the study I should
// be able to control the placidity/violence with a slider", "and give me other settings", "also
// in the study present it in the menu as if real (you can append the options to the bottom
// making it longer"). The game itself is in a frame at the top, the real page, risen from bed;
// its own waves (esoteric/waves.js) are drawn there as ever, and this page sets their mood and
// their numbers from outside. Under it, the same waves bigger and at five moods at once, drawn
// here by the same code. What is set here is only on this page; the readout at the bottom says
// it, to send back.

import { CONFIG } from '../../src/config.js';
import { TEXT } from '../../src/text.js';
import { SEA, show } from '../../esoteric/waves.js';

const $ = (id) => document.getElementById(id);
const game = { sea: JSON.parse(JSON.stringify(SEA)), waves: { ...CONFIG.waves } };
// the game in the frame: its waves' numbers and its picture's, once it is up
let inside = null;

// Each number of the water: what the page calls it, and how far its sliders go, [least, most, step].
const RANGE = {
  high: ['height', 0, 11, 0.1],
  beat: ['rocks once in, seconds', 0.5, 10, 0.1],
  kinds: ['kinds of wave in it', 1, 12, 0.5],
  rough: ['smoothness', 0, 2.5, 0.05],
  rock: ['rocking side to side', 0, 1.5, 0.05],
  uneven: ['each swells and dies down', 0, 1, 0.05],
  sharp: ['narrow crests, flat troughs', 0, 1, 0.05],
  boil: ['lumps heaving up', 0, 1.5, 0.05],
  line: ['line, where level', 0.5, 3, 0.05],
  lit: ['thicker facing the light', 0, 6, 0.1],
  full: ['how steep to be thickest', 0.05, 2, 0.01],
  shade: ['how steep a fall is cut out', 0.05, 3, 0.01],
  glints: ['strokes of light under it', 0, 5, 0.1],
  glintLong: ['a stroke of light, how long', 1, 14, 0.5],
  glintSlow: ['light comes and goes in, seconds', 0.5, 12, 0.1],
  level: ['level of the line', 0.2, 0.8, 0.01],
};
const PICTURE = {
  across: ['pixels across', 24, 96, 1],
  down: ['pixels down', 12, 40, 1],
  tall: ['height, in the type', 0.8, 2.6, 0.02],
  frames: ['frames to a picture', 1, 6, 1],
  rises: ['follows the mood up, seconds', 0.1, 3, 0.1],
  settles: ['and down, seconds', 0.5, 15, 0.5],
};
const FIVE = [0, 0.25, 0.5, 0.75, 1];

let mood = 0;
let own = false; // the game's waves follow the game's own mood, not the slider
let views = [];
const seed = Math.floor(Math.random() * 2 ** 32);

// The mood, to the game in the frame: set over its own, or left to it.
function tell() {
  const host = $('game').contentDocument?.getElementById('waves');
  if (!host) return;
  if (own) delete host.dataset.moodSet;
  else host.dataset.moodSet = String(mood);
}

// The views drawn on this page: the bigger one, and the five.
function start() {
  for (const v of views) v.stop();
  views = [];
  const big = show($('big'), { mood: () => mood, seed });
  if (big) views.push(big);
  const five = $('five');
  five.replaceChildren();
  for (const m of FIVE) {
    const box = document.createElement('div');
    const host = document.createElement('span');
    const name = document.createElement('span');
    name.textContent = m.toFixed(2);
    box.append(host, name);
    five.append(box);
    const view = show(host, { mood: () => m, seed: seed + Math.round(m * 100) });
    if (view) views.push(view);
  }
  // the bigger view: a whole number of times the game's size, as wide as the page allows
  const main = $('big').parentElement;
  const room = main.clientWidth - 2 * parseFloat(getComputedStyle(main).paddingLeft);
  const type = parseFloat(getComputedStyle(document.body).fontSize);
  const one = Math.max(1, Math.round((type * CONFIG.waves.tall * (window.devicePixelRatio || 1)) / CONFIG.waves.down)); // screen pixels to one of the picture's, in the game
  const wide = (CONFIG.waves.across * one) / (window.devicePixelRatio || 1);
  $('big').style.setProperty('--zoom', String(Math.max(1, Math.floor(room / wide))));
  big?.fit();
  say();
}

function setMood(v, { byHand = true } = {}) {
  mood = Math.max(0, Math.min(1, v));
  if (byHand) own = false;
  $('own').classList.toggle('on', own);
  $('mood').value = String(mood);
  $('mood-out').textContent = mood.toFixed(2);
  tell();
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
  const canvas = $('game').contentDocument?.querySelector('#waves canvas');
  const size = canvas ? ` the picture ${CONFIG.waves.across} by ${CONFIG.waves.down} pixels, each ${canvas.width / CONFIG.waves.across} of the screen's.` : '';
  $('now').textContent = `${own ? 'the game’s own mood.' : `mood ${mood.toFixed(2)}.`}${size}`;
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

// A number of the water, here and in the game in the frame.
function setSea(name, which, v) {
  SEA[name][which] = v;
  if (inside?.SEA[name]) inside.SEA[name][which] = v;
}
// A number of the picture, here and there; both are drawn again from the start.
function setPicture(name, v) {
  CONFIG.waves[name] = v;
  if (inside) {
    inside.picture[name] = v;
    inside.again();
    tell();
  }
  start();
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
    row.append(label, ...slider(range, SEA[name][0], (v) => setSea(name, 0, v)), ...slider(range, SEA[name][1], (v) => setSea(name, 1, v)));
    sea.append(row);
  }
  const picture = $('picture');
  picture.replaceChildren();
  for (const name of Object.keys(PICTURE)) {
    if (CONFIG.waves[name] == null) continue;
    const row = document.createElement('label');
    const label = document.createElement('span');
    label.textContent = PICTURE[name][0];
    row.append(label, ...slider(PICTURE[name], CONFIG.waves[name], (v) => setPicture(name, v)));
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
// the game's waves by the game's own mood again: play it in the frame and see
$('own').addEventListener('click', () => {
  clearInterval(settling);
  own = !own;
  $('own').classList.toggle('on', own);
  tell();
  say();
});
$('reset').addEventListener('click', () => {
  for (const [name, was] of Object.entries(game.sea)) {
    setSea(name, 0, was[0]);
    setSea(name, 1, was[1]);
  }
  for (const [name, was] of Object.entries(game.waves)) {
    CONFIG.waves[name] = was;
    if (inside) inside.picture[name] = was;
  }
  inside?.again();
  tell();
  build();
  start();
});

// The game in the frame: once it is up, rise from bed (every press of the waking, with rise
// chosen where it is offered), and take its waves in hand.
async function enter() {
  const frame = $('game');
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  let w = null;
  for (let k = 0; k < 200; k++) {
    w = frame.contentWindow;
    if (w?.__likelike && w.__waves) break;
    await pause(100);
  }
  if (!w?.__likelike || !w.__waves) return;
  const { game: g, act, view, renderer } = w.__likelike;
  for (let k = 0; k < 40; k++) {
    const v = view(g);
    if (!v.event) break;
    const options = v.event.options || [];
    const rise = options.findIndex((o) => o.label === TEXT.waking.rise);
    const events = act(g, rise >= 0 ? { type: 'choose', index: rise } : options.length ? { type: 'choose', index: 0 } : { type: 'next' }) || [];
    renderer.draw(view(g), events);
    await pause(30);
  }
  inside = w.__waves;
  // what was set here before the game was up
  for (const [name, now] of Object.entries(SEA)) if (inside.SEA[name]) inside.SEA[name] = [...now];
  tell();
  say();
}

const ready = document.fonts?.ready ?? Promise.resolve();
ready.then(() => {
  build();
  start();
  const from = Number(new URLSearchParams(location.search).get('mood'));
  setMood(Number.isFinite(from) ? from : 0);
  addEventListener('resize', start);
  enter();
});
