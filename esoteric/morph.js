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
// Later that day, of the first of these, a block with a scoop out of each side: "the animation
// moves way too fast and is too centers on this kind of shape, should be more like mandalas
// circular , more variety in shape needed". So a sign is round now, built about a middle as a
// mandala is, and slow.
//
// A sign is worked out, never drawn. Its rim is a circle, or a flower of two to twelve lobes:
// round petals, or round bites that leave horns, or straight sides (a square, a diamond, a
// star). Inside the rim are up to four more rims, each within the last, and the bands between
// them are ink and none by turns, so a sign is a disc, a ring, a ring about a dot, a flower
// about a ring. An inner rim comes out of the middle as a dot and grows, and goes back the
// same way. Then: notches cut in from the rim, bars that grow in from the outer band like the
// spokes of a wheel, a round of holes in the outer band, and, in the room at its sides, a
// pointed arm or a small disc. The whole is one circle, or at times is drawn out sideways into
// an oval. Each of those has a few numbers (how deep, how far in, how wide), the
// sign's parts, and every part drifts by itself between values picked at random, so the sign
// is never still and never twice the same. What can only be a whole number (how many lobes,
// and whether one points along the sign or between) is picked again only while what it counts
// is not there to be seen. It is worked out for one quarter and mirrored into the other three.
// The rules are Claude's, provisional; the numbers of how it is shown are CONFIG.morph. No
// rules of the game are here, and it never touches the game's own dice.

// A number from 0 to 1 for a seed and two whole numbers, always the same one.
export function hash(seed, i, k) {
  let h = (seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// The sign's parts, by name.
export const PART = Object.fromEntries([
  'wide', 'size', // how far it is drawn out sideways, into an oval, and how big
  'rimDeep', 'rimHorn', 'rimStraight', // the rim's lobes: how deep, petals or horns, curved or straight
  'in1', 'in1Deep', 'in1Horn', 'in1Straight', 'in1Follow', // the first rim inside it
  'in2', 'in2Deep', 'in2Horn', 'in2Follow', // the second
  'in3', 'in4', // the third and fourth, circles
  'cut', 'cutWide', // the notches in from the rim: how far in, how wide
  'spoke', 'spokeWide', // the bars in from the outer band
  'bead', // the holes round the outer band
  'side', 'sideHole', // the small disc at either side, and the hole in it
  'arm', 'armThick', // the pointed arm out to either side: how far, how thick
].map((name, i) => [name, i]));

// How many parts a sign has.
export const PARTS = Object.keys(PART).length;

// The parts that are not always there: each is nothing until its value is past this. While it
// is nothing, what it counts (its lobes, its bars) is picked again.
export const FROM = {
  [PART.wide]: 0.55,
  [PART.rimDeep]: 0.3,
  [PART.in1Deep]: 0.45,
  [PART.in2Deep]: 0.5,
  [PART.cut]: 0.62,
  [PART.spoke]: 0.58,
  [PART.bead]: 0.58,
  [PART.side]: 0.6,
  [PART.arm]: 0.62,
};

// The sign at `t` seconds: its parts, each from 0 to 1, and a pick for each part that is not
// always there. A part goes smoothly from one value picked at random to the next, taking about
// `every` seconds over it; each part keeps its own time, a little faster or slower than the
// rest and out of step with them, so the whole sign never arrives anywhere at once. A pick is
// a number from 0 to 1 that stays as it is for as long as its part is there to be seen, and is
// another the next time: it is picked where the part was last at one of its values below FROM.
export function signAt(seed, t, every) {
  const parts = new Array(PARTS);
  const picks = new Array(PARTS).fill(0);
  for (let i = 0; i < PARTS; i++) {
    const s = t / (every * (0.7 + 0.6 * hash(seed, i, -2))) + hash(seed, i, -1) * 1000;
    const k = Math.floor(s);
    const f = s - k;
    const ease = f * f * (3 - 2 * f);
    parts[i] = hash(seed, i, k) * (1 - ease) + hash(seed, i, k + 1) * ease;
    if (FROM[i] === undefined) continue;
    let j = k;
    while (j > k - 48 && hash(seed, i, j) >= FROM[i]) j--;
    picks[i] = hash(seed, i + 64, j);
  }
  return { parts, picks };
}

const mix = (a, b, v) => a + (b - a) * v;
// nothing until `from`, then growing to 1: a part of the sign that is not always there
const some = (v, from) => Math.max(0, (v - from) / (1 - from));

// How many lobes, and whether one points along the sign (0) or between (a quarter turn of the
// lobe's own round), for a pick.
const LOBES = [2, 4, 4, 4, 6, 6, 8, 8, 10, 12];
const ROUND = [2, 4, 4, 6, 6, 8, 8, 12];
const counted = (pick, of) => {
  const n = Math.min(of.length * 2 - 1, Math.floor(pick * of.length * 2));
  return [of[n >> 1], n & 1 ? Math.PI / 2 : 0];
};
// the angle from the nearest of `m` ways round, for a turn `x` of m * angle / 2
const off = (x, m) => Math.asin(Math.min(1, Math.abs(Math.sin(x)))) * (2 / m);

// A rim: how far out it is at an angle, 1 at a lobe's tip and 1 - deep between two. `horn` 0 is
// round petals with a crease between them, 1 is round bites with a point between them;
// `straight` 1 makes the sides straight, which at the right depth is a regular shape of `m`
// sides, and deeper a star.
function rim(m, turn, deep, horn, straight) {
  if (!(deep > 0)) return () => 1;
  const half = Math.PI / m;
  const low = 1 - deep;
  const k = straight * Math.min(1, deep / (1 - Math.cos(half)));
  const top = low * Math.sin(half);
  const lean = 1 - low * Math.cos(half);
  return (angle) => {
    const x = (m * angle) / 2 + turn;
    const h = (1 - horn) * Math.abs(Math.cos(x)) + horn * (1 - Math.abs(Math.sin(x)));
    const r = 1 - deep * (1 - h);
    if (!(k > 0)) return r;
    const from = off(x, m);
    return mix(r, top / (top * Math.cos(from) + lean * Math.sin(from)), k);
  };
}
// lobes no deeper than leaves them a few pixels wide
const deepest = (m) => Math.min(0.5, 2.1 / m);

// The sign for `sign` (signAt), `across` pixels by `down`, as rows of 1 (ink) and 0. Measured
// in half the sign's height: it runs from -1 to 1 up and down, and -wide to wide across.
export function morphGrid(sign, across, down) {
  const { parts: p, picks } = sign;
  const wide = across / down;
  const px = 2 / down; // one pixel

  // Where it is: one circle, or drawn out sideways into an oval, as far as the box at most.
  const size = mix(0.88, 1, p[PART.size]);
  const oval = mix(1, wide, some(p[PART.wide], FROM[PART.wide]));
  const dot = px / size; // one pixel, measured in the sign's own size
  // no band thinner than this, measured across it: a band between lobed rims slants, so along
  // a line from the middle it has to be wider (`slant`, how steep a rim's lobes are at most)
  const thin = 1.7 * dot;
  const least = 0.9 * dot; // no rim smaller round than this

  // the rims, from the outside in
  const [m0, turn0] = counted(picks[PART.rimDeep], LOBES);
  const deep0 = deepest(m0) * some(p[PART.rimDeep], FROM[PART.rimDeep]);
  const rim0 = rim(m0, turn0, deep0, p[PART.rimHorn], some(p[PART.rimStraight], 0.45));
  const [m1, turn1] = counted(picks[PART.in1Deep], LOBES);
  const deep1 = deepest(m1) * some(p[PART.in1Deep], FROM[PART.in1Deep]);
  const rim1 = rim(m1, turn1, deep1, p[PART.in1Horn], some(p[PART.in1Straight], 0.45));
  const [m2, turn2] = counted(picks[PART.in2Deep], LOBES);
  const deep2 = deepest(m2) * some(p[PART.in2Deep], FROM[PART.in2Deep]);
  const rim2 = rim(m2, turn2, deep2, p[PART.in2Horn], 0);
  const slant = (deep, m) => (deep * m) / 2;
  const band0 = thin * Math.hypot(1, Math.max(slant(deep0, m0), slant(deep1, m1)));
  const band1 = thin * Math.hypot(1, Math.max(slant(deep0, m0), slant(deep1, m1), slant(deep2, m2)));
  const band2 = thin * Math.hypot(1, Math.max(slant(deep1, m1), slant(deep2, m2)));
  // (more often far out than near the middle: rings more than discs, and seldom a plain disc)
  const in1 = 0.9 * Math.pow(some(p[PART.in1], 0.05), 0.55);
  const in2 = 0.88 * Math.pow(some(p[PART.in2], 0.15), 0.7);
  const in3 = 0.8 * some(p[PART.in3], 0.3);
  const in4 = 0.75 * some(p[PART.in4], 0.45);
  const follow1 = some(p[PART.in1Follow], 0.5);
  const follow2 = some(p[PART.in2Follow], 0.5);
  // Each rim keeps inside the last by a band at least, and one too small to see is not there.
  const within = (r, last, band) => {
    const kept = Math.min(r, last - band);
    return kept < least ? 0 : kept;
  };
  const first = (angle, f0) => within(in1 * mix(rim1(angle), f0, follow1), f0, band0);
  const rims = (angle) => {
    const f0 = rim0(angle);
    const f1 = first(angle, f0);
    const f2 = f1 && within(in2 * mix(in1 * rim2(angle), f1, follow2), f1, band1);
    const f3 = f2 && within(in3 * in2 * in1, f2, band2);
    const f4 = f3 && within(in4 * in3 * in2 * in1, f3, thin);
    return [f0, f1, f2, f3, f4];
  };

  // the notches, in from the rim
  const cut = 0.9 * some(p[PART.cut], FROM[PART.cut]);
  const [cutN, cutTurn] = counted(picks[PART.cut], ROUND);
  const cutW = mix(1.3, 2.2, p[PART.cutWide]) * px;
  // the bars, in from the outer band
  const spoke = some(p[PART.spoke], FROM[PART.spoke]);
  const [spokeN, spokeTurn] = counted(picks[PART.spoke], ROUND);
  const spokeW = mix(1.5, 2.8, p[PART.spokeWide]) * px;
  // the holes round the outer band
  const bead = 0.26 * some(p[PART.bead], FROM[PART.bead]);
  const [beadN, beadTurn] = counted(picks[PART.bead], ROUND);
  // the small disc at either side, in what room the sign leaves it
  const room = wide - oval * size;
  const sideR = Math.min(0.32 * some(p[PART.side], FROM[PART.side]), room / 2 - 0.6 * px);
  const sideX = wide - sideR - 0.2 * px;
  const sideHole = sideR >= 3 * px ? Math.min(0.6 * sideR * some(p[PART.sideHole], 0.5), sideR - 1.5 * px) : 0;
  // the arm out to either side, from the middle, behind the sign: pointed, as far as the box
  const armL = oval * size + room * some(p[PART.arm], FROM[PART.arm]);
  const armT = mix(1.8 * px, 0.3, p[PART.armThick]);

  // one quarter: x and y from the middle, never below zero
  const ink = (x, y) => {
    const ax = x / oval;
    const far = Math.hypot(ax, y);
    const r = far / size;
    const angle = Math.atan2(y, ax);
    const f = rims(angle);
    if (r >= f[0]) {
      // outside it: only the arm and the disc at the side
      if (armL > oval * size + px && x < armL && y < armT * (1 - (x / armL) ** 2)) return true;
      if (sideR < 1.6 * px) return false;
      const d = Math.hypot(x - sideX, y);
      return d < sideR && !(sideHole >= 0.8 * px && d < sideHole);
    }
    let on = ((r < f[1]) + (r < f[2]) + (r < f[3]) + (r < f[4])) % 2 === 0;
    if (!on && spoke > 0 && r < f[1] && r > f[1] * (1 - spoke) && far * Math.sin(off((spokeN * angle) / 2 + spokeTurn, spokeN)) < spokeW / 2) on = true;
    if (on && cut > 0 && r > f[0] * (1 - cut) && far * Math.sin(off((cutN * angle) / 2 + cutTurn, cutN)) < cutW / 2) on = false;
    if (on && bead > 0 && r > f[1]) {
      // the nearest hole: in the middle of the outer band, no bigger than leaves ink round it
      const at = ((Math.round(((beadN * angle) / 2 + beadTurn) / Math.PI) * Math.PI - beadTurn) * 2) / beadN;
      const g0 = rim0(at);
      const g1 = first(at, g0);
      const mid = (g0 + g1) / 2;
      const round = Math.min(bead, (g0 - g1) / 2 - 1.2 * dot, mid * Math.sin(Math.PI / beadN) - 0.7 * dot);
      if (round >= 0.8 * dot && r * r + mid * mid - 2 * r * mid * Math.cos(angle - at) < round * round) on = false;
    }
    return on;
  };

  // one quarter worked out, the other three its mirror
  const rows = Array.from({ length: down }, () => new Array(across).fill(0));
  for (let j = Math.floor(down / 2); j < down; j++) {
    const y = (j + 0.5 - down / 2) / (down / 2);
    for (let i = Math.floor(across / 2); i < across; i++) {
      if (!ink((i + 0.5 - across / 2) / (down / 2), y)) continue;
      rows[j][i] = rows[j][across - 1 - i] = rows[down - 1 - j][i] = rows[down - 1 - j][across - 1 - i] = 1;
    }
  }
  return clean(rows, across, down);
}

// A few pixels of ink by themselves are specks, not part of a sign, and one pixel of none with
// ink on all four sides is a pinhole. Both go. (The same on every side, so the sign stays the
// same both ways.)
const SPECK = 4;
function clean(rows, across, down) {
  const seen = rows.map((row) => row.map(() => false));
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      if (!rows[j][i] || seen[j][i]) continue;
      // the ink that touches this pixel, corners too
      const piece = [[i, j]];
      seen[j][i] = true;
      for (let n = 0; n < piece.length; n++) {
        const [x, y] = piece[n];
        for (let b = y - 1; b <= y + 1; b++) {
          for (let a = x - 1; a <= x + 1; a++) {
            if (a < 0 || b < 0 || a >= across || b >= down || !rows[b][a] || seen[b][a]) continue;
            seen[b][a] = true;
            piece.push([a, b]);
          }
        }
      }
      if (piece.length < SPECK) for (const [x, y] of piece) rows[y][x] = 0;
    }
  }
  const at = (i, j) => (rows[j] && rows[j][i]) || 0;
  return rows.map((row, j) => row.map((on, i) => (on || (at(i - 1, j) && at(i + 1, j) && at(i, j - 1) && at(i, j + 1)) ? 1 : 0)));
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
    const grid = morphGrid(signAt(seed, performance.now() / 1000, every), across, down);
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
