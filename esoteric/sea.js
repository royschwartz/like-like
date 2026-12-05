import { CONFIG } from '../src/config.js';
import { devicePx, onRatioChange } from './pixels.js';
import { WATER, STIR, Water, newStir, stir, knock, highest } from './water.js';

// The water at the end of the stat row (December 4), where the rule-made waves were (waves.js,
// kept and not shown): "let's try a more programatic style", "Can you build a 2d real simulation
// of waves using physics", "then we bring it into the game, stylezed if necessary"; of its
// particles, "i like particles", "try to do it with 1 bit particles", "only the highest
// particles should be visible", "gradually less dense as we go towards the bottom"; and then,
// with the numbers he had set on the water study, "I LIKE THESE SETTINGS PUT THEM INTO THE GAME,
// 1 pixel for cell so you may have to change the dimensions crop stuff out you know".
//
// So this is a real fluid in a tank, seen from the side (water.js), stirred harder as the mood
// rises, and shown one bit: each cell of the tank is one pixel of the picture, each particle a
// pixel, and only the highest of them show, thinning out with depth. The picture is a part of
// the tank: the air at its top and its two walls are cropped off, so the water runs out of
// sight at either side, and its line when still is about the middle of the picture. The water's own numbers are WATER and STIR in water.js; how it is shown
// is CONFIG.water. No rules of the game are here: the mood is the game's (the stat row's
// data-mood), and the water has its own dice.

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

// A sea, for a seed: the water, what stirs it, and how much of its time it is owed.
export function newSea(seed = 1) {
  return { water: new Water(WATER, seed), stirring: newStir(seed), pic: null, grid: null, owed: 0 };
}

// The sea `dt` of our seconds on, in a mood from 0 to 1. The water's own time goes at `speed`
// of ours; it takes whole steps, `most` at once at most. Returns how many it took.
export function advance(sea, dt, mood, { speed = CONFIG.water.speed, most = Infinity } = {}) {
  const { water, stirring } = sea;
  const step = water.o.step;
  sea.owed += dt * speed;
  let steps = Math.floor(sea.owed / step + 1e-9);
  sea.owed = Math.max(0, sea.owed - steps * step);
  if (steps > most) {
    // it cannot keep up: the water goes slower, and never falls further behind
    steps = most;
    sea.owed = 0;
  }
  const m = clamp(mood);
  for (let k = 0; k < steps; k++) {
    const pull = stir(stirring, m, water);
    water.step(pull.ax, pull.ay);
  }
  return steps;
}

// Something frightening: the tank is knocked at once, the harder the more the mood rose.
export function jolt(sea, rise, hard = CONFIG.water.jolt) {
  if (rise > 0) knock(sea.stirring, hard * rise);
}

// The picture of a sea as it is now: `across` by `down` bytes, row 0 at the top, 1 where a
// particle shows. (Where the picture runs past the tank there is nothing.)
export function seaGrid(sea, set = CONFIG.water) {
  const { across, down, left, top, smooth, edge, deep, thin, bend } = set;
  sea.pic = sea.water.picture(1, smooth, sea.pic);
  const mask = highest(sea.water, sea.pic, { edge, px: 1, deep, thin, bend });
  const wide = sea.pic.across;
  const high = sea.pic.down;
  const grid = sea.grid && sea.grid.length === across * down ? sea.grid : (sea.grid = new Uint8Array(across * down));
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      const a = i + left;
      const b = j + top;
      grid[j * across + i] = a >= 0 && a < wide && b >= 0 && b < high ? mask[b * wide + a] : 0;
    }
  }
  return grid;
}

// --- the screen ---

// The water in the stat row: a picture of whole screen pixels, one bit, made again every frame
// or few, in the colour of the row's type (so it turns with the row when pressed). The mood is
// what the game last put on the host (data-mood, 0 to 1); the water is stirred for a mood that
// goes toward it, quickly when it rises and slowly when it falls, and a mood that jumps up
// knocks the tank, so a fright shows at once.
export function show(host, { mood: moodOf = null, seed = Math.floor(Math.random() * 2 ** 32) } = {}) {
  const { across, down, tall, frames, rises, settles, most } = CONFIG.water;
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  if (!g) return null;
  canvas.setAttribute('aria-hidden', 'true');
  host.dataset.waves = '';
  host.append(canvas);

  const sea = newSea(seed);
  let mood = 0;
  let asked = null; // the mood last asked for
  let last = null;
  let k = 1; // screen pixels to one of the picture's
  let shown = '';
  // (a study may set a mood over the game's: data-mood-set)
  const wanted = () => clamp(moodOf ? moodOf() : parseFloat(host.dataset.moodSet ?? host.dataset.mood) || 0);

  let stopped = false;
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
    if (asked != null && to - asked > 0.04) jolt(sea, to - asked);
    asked = to;
    mood += (to - mood) * (1 - Math.exp(-dt / (to > mood ? rises : settles)));
    if (Math.abs(to - mood) < 0.002) mood = to;
    advance(sea, dt, mood, { most });
    const grid = seaGrid(sea);
    const colour = getComputedStyle(host).color;
    let key = colour + k;
    for (let c = 0; c < grid.length; c += 8) {
      key += String.fromCharCode(48 + (grid[c] | (grid[c + 1] << 1) | (grid[c + 2] << 2) | (grid[c + 3] << 3) | (grid[c + 4] << 4) | (grid[c + 5] << 5)), 48 + (grid[c + 6] | (grid[c + 7] << 1)));
    }
    if (key === shown) return;
    shown = key;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = colour;
    for (let j = 0; j < down; j++) {
      for (let i = 0; i < across; i++) {
        if (!grid[j * across + i]) continue;
        let end = i;
        while (end + 1 < across && grid[j * across + end + 1]) end++;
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
  const stop = () => {
    stopped = true;
    clearInterval(timer);
    removeEventListener('resize', fit);
    document.removeEventListener('visibilitychange', draw);
    if (typeof unwatch === 'function') unwatch();
    for (const w of watching) w.disconnect();
    canvas.remove();
  };
  return { canvas, sea, stop, fit };
}

if (typeof document !== 'undefined') {
  const host = document.getElementById('waves');
  // A study may ask for the page another way: ?waves=off, with nothing there (it puts its own
  // picture in the host), or ?waves=rule, with the rule-made waves that were there before the
  // water (waves.js, for the waves study).
  const ask = typeof location !== 'undefined' ? /[?&]waves=([a-z]+)(&|$)/.exec(location.search)?.[1] : null;
  if (host && !host.dataset.study) {
    if (ask === 'rule') import('./waves.js?v=5');
    else if (ask !== 'off') {
      let view = show(host);
      // for a study, or for looking at it from outside: the water's numbers, the picture's, the
      // sea on the screen, and a way to start it again from still water
      window.__sea = {
        WATER,
        STIR,
        picture: CONFIG.water,
        get sea() {
          return view?.sea;
        },
        again: () => {
          view?.stop();
          view = show(host);
        },
      };
    }
  }
}
