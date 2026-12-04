import { CONFIG } from '../src/config.js';
import { devicePx, onRatioChange } from './pixels.js';

// The sign that stands for the memories, in the stat row, where his book was (December 4):
// "instead of memory I want a simple that is randomly morphing and changing. it should be
// much simpler than this but of similar style, rectangular (wider across as these are longer -
// so rotate 90 degrees)", "you should programatically determine this, but keep the same style",
// "symetterical vertical and horizontal". "This" is his sheet of ten signs,
// from-roy/2026-12-04-signs.png: one bit, each the same left and right and up and down, masses
// with round scoops out of them that leave horns, cut by thin curved channels, with holes and
// pointed bars through the middle. None of his pixels are here; this makes signs of that kind.
//
// A sign is worked out, never drawn: a block with round corners, a scoop out of its top and
// one out of its side (which leave its corners as horns), two thin channels that are arcs of
// rings about points above and beside it, a hole in the middle, and two pointed bars through
// the middle. Each of those has a few numbers (how wide, how deep, where), the sign's parts,
// and every part drifts by itself between values picked at random, so the sign is never still
// and never twice the same. It is worked out for one quarter and mirrored into the other
// three. The rules are Claude's, provisional; the numbers of how it is shown are CONFIG.morph.
// No rules of the game are here, and it never touches the game's own dice.

// A number from 0 to 1 for a seed and two whole numbers, always the same one.
export function hash(seed, i, k) {
  let h = (seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// How many parts a sign has.
export const PARTS = 21;

// The sign's parts at `t` seconds, each from 0 to 1. A part goes smoothly from one value
// picked at random to the next, taking about `every` seconds over it; each part keeps its own
// time, a little faster or slower than the rest and out of step with them, so the whole sign
// never arrives anywhere at once.
export function partsAt(seed, t, every) {
  const parts = new Array(PARTS);
  for (let i = 0; i < PARTS; i++) {
    const s = t / (every * (0.7 + 0.6 * hash(seed, i, -2))) + hash(seed, i, -1) * 1000;
    const k = Math.floor(s);
    const f = s - k;
    const ease = f * f * (3 - 2 * f);
    parts[i] = hash(seed, i, k) * (1 - ease) + hash(seed, i, k + 1) * ease;
  }
  return parts;
}

const mix = (a, b, v) => a + (b - a) * v;
// nothing until `from`, then growing to 1: a part of the sign that is not always there
const some = (v, from) => Math.max(0, (v - from) / (1 - from));

// The sign for `parts`, `across` pixels by `down`, as rows of 1 (ink) and 0. Measured in half
// the sign's height: it runs from -1 to 1 up and down, and -wide to wide across.
export function morphGrid(parts, across, down) {
  const p = parts;
  const wide = across / down;
  const px = 2 / down; // one pixel

  // the mass: a block with round corners, most of the box
  const rx = mix(0.82, 1, p[0]) * wide;
  const ry = mix(0.82, 1, p[1]);
  const n = mix(2, 3.2, p[2]); // 2 is an oval; more is squarer
  // The scoops, each a round bite: one about the top, one about the side. Where on the
  // outline (0 the side, 1 the top), how big round, how deep in. One deeper than its own
  // size is a bay with a narrow mouth, and what it leaves are hooks. Neither is big enough
  // round to take the corners with it, so the sign keeps to its box.
  const topDeep = ry * mix(0.2, 0.74, p[5]);
  const sideDeep = rx * mix(0.12, 0.52, p[8]);
  const scoops = [
    [mix(0.78, 1, p[3]), mix(0.3, 0.9, p[4]), topDeep],
    [mix(0, 0.22, p[6]), mix(0.25, 0.62, p[7]), sideDeep],
  ].map(([where, r, deep]) => {
    const turn = (where * Math.PI) / 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const out = Math.pow(Math.pow(c / rx, n) + Math.pow(s / ry, n), -1 / n); // to the outline
    const [ex, ey] = [c * out, s * out];
    const len = Math.hypot(ex / rx / rx, ey / ry / ry) || 1;
    const [nx, ny] = [ex / rx / rx / len, ey / ry / ry / len]; // straight out of it
    const back = r - Math.min(deep, 1.35 * r);
    return [ex + nx * back, ey + ny * back, r * r];
  });
  // The channels: each an arc of a ring, one about a point above the sign and one about a
  // point beside it, a pixel wide at least. An arc comes in from the edge and goes out by it.
  const aboveW = Math.max(1.3 * px, mix(0.09, 0.2, p[9]));
  const aboveY = mix(1.3, 3.2, p[10]);
  const aboveR = aboveY - mix(0.2, 1.5, p[11]);
  const besideW = Math.max(1.3 * px, mix(0.09, 0.2, p[12]));
  const besideX = wide * mix(1.3, 2.6, p[13]);
  const besideR = besideX - wide * mix(0.25, 1.7, p[14]);
  // the hole in the middle, never so big that it takes the whole waist the scoops leave
  const hole = Math.min(0.62 * some(p[15], 0.35), 0.7 * (ry - topDeep));
  const holeX = Math.min(hole * mix(0.8, 2.2, p[16]), 0.7 * (rx - sideDeep));
  // the bars through the middle, pointed, each growing out from the middle
  const lieT = Math.max(1.6 * px, 0.3 * p[17]);
  const lieL = wide * some(p[18], 0.4);
  const standT = Math.max(1.6 * px, 0.3 * p[19]);
  const standL = some(p[20], 0.5);

  // one quarter: x and y from the middle, never below zero
  const ink = (x, y) => {
    let on = Math.pow(x / rx, n) + Math.pow(y / ry, n) <= 1;
    if (on) for (const [sx, sy, rr] of scoops) if ((x - sx) ** 2 + (y - sy) ** 2 < rr) { on = false; break; }
    if (on && Math.abs(Math.hypot(x, y - aboveY) - aboveR) < aboveW / 2) on = false;
    if (on && Math.abs(Math.hypot(x - besideX, y) - besideR) < besideW / 2) on = false;
    if (on && hole > 0 && (x / holeX) ** 2 + (y / hole) ** 2 < 1) on = false;
    if (!on && lieL > 0 && x < lieL && y < lieT * (1 - (x / lieL) ** 2)) on = true;
    if (!on && standL > 0 && y < standL && x < standT * (1 - (y / standL) ** 2)) on = true;
    return on;
  };

  const rows = [];
  for (let j = 0; j < down; j++) {
    const y = Math.abs(j + 0.5 - down / 2) / (down / 2);
    const row = new Array(across);
    for (let i = 0; i < across; i++) row[i] = ink(Math.abs(i + 0.5 - across / 2) / (down / 2), y) ? 1 : 0;
    rows.push(row);
  }
  // A pixel of ink with none beside it, above or below, is a speck, not part of a sign. (The
  // same on every side, so the sign stays the same both ways.)
  const at = (i, j) => (rows[j] && rows[j][i]) || 0;
  return rows.map((row, j) => row.map((on, i) => (on && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) ? 1 : 0)));
}

// --- the screen ---

// The sign in the memories' button: a picture of whole screen pixels, one bit, made again every
// few frames, in the colour of the button's type (so it turns with the button when pressed).
function show(host) {
  const { across, down, tall, frames, every } = CONFIG.morph;
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  if (!g) return;
  canvas.setAttribute('aria-hidden', 'true');
  host.dataset.morph = '';
  host.append(canvas);

  const seed = Math.floor(Math.random() * 2 ** 32) >>> 0;
  let k = 1; // screen pixels to one of the sign's
  let shown = '';

  const draw = () => {
    if (document.hidden || !host.offsetParent) return;
    if (canvas.parentNode !== host) host.append(canvas);
    const grid = morphGrid(partsAt(seed, performance.now() / 1000, every), across, down);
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

  // as tall as `tall` of the row's type, in whole screen pixels to each of the sign's
  const fit = () => {
    const ratio = window.devicePixelRatio || 1;
    const em = parseFloat(getComputedStyle(host).fontSize) || 16;
    k = Math.max(1, Math.round(devicePx(em * tall) / down));
    canvas.width = across * k;
    canvas.height = down * k;
    canvas.style.width = `${(across * k) / ratio}px`;
    canvas.style.height = `${(down * k) / ratio}px`;
    // how wide it is, for the star under it, which is set under its middle (controls.css)
    const width = `${(across * k) / ratio}px`;
    const screen = document.getElementById('screen');
    if (screen && screen.style.getPropertyValue('--morph-w') !== width) screen.style.setProperty('--morph-w', width);
    shown = '';
    draw();
  };
  fit();

  // a whole number of the game's frames between one shape and the next (style.css, --f)
  const frame = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--f')) || 70;
  setInterval(draw, frame * frames);
  addEventListener('resize', fit);
  onRatioChange(fit);
  document.addEventListener('visibilitychange', draw);
  if (typeof MutationObserver === 'function') {
    // pressed, the button turns to its other colour at once
    new MutationObserver(draw).observe(host, { attributes: true, attributeFilter: ['class'] });
    // the text size setting changes the stat row's type (brightness.js sets it on the screen)
    const screen = document.getElementById('screen');
    if (screen) new MutationObserver(fit).observe(screen, { attributes: true, attributeFilter: ['style'] });
  }
}

if (typeof document !== 'undefined') {
  const host = document.getElementById('btn-memories');
  if (host) show(host);
}
