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
// pixel, and only the highest of them show, thinning out toward the top of the water, toward
// its foot and toward either side of the picture ("the pixels at the sides should taper like
// they do at the bottom and also the pixels at the top, taper everywhere"). The picture is a
// part of the tank: the air at its top and its two walls are cropped off, and its line when
// still is about the middle of the picture. The tank is as long as the picture and what is
// cropped off its sides, so a wider picture is a longer tank of the same water ("a width
// adjustment", "so I can show a really longer version if i want too"). The water's own numbers
// are WATER and STIR in water.js; how it is shown is CONFIG.water. No rules of the game are
// here: the mood is the game's (the stat row's data-mood), and the water has its own dice.

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

// The tank for a picture: as many cells across as the picture and what is cropped off its two
// sides, each cell the size it is in WATER's own tank, and as many up as that tank.
export function tankFor(set = CONFIG.water) {
  const across = Math.max(8, Math.round(set.across + 2 * set.left));
  return { ...WATER, across, wide: (WATER.wide * across) / WATER.across };
}

// A sea, for a seed: the water, what stirs it, and how much of its time it is owed.
export function newSea(seed = 1, set = CONFIG.water) {
  return { water: new Water(tankFor(set), seed), stirring: newStir(seed), pic: null, grid: null, owed: 0 };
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
  const { across, down, left, top, smooth, edge, deep, thin, bend, rise, side } = set;
  sea.pic = sea.water.picture(1, smooth, sea.pic);
  const mask = highest(sea.water, sea.pic, { edge, px: 1, deep, thin, bend, rise, side, from: left, to: left + across });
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

// The water in the stat row: a picture of whole screen pixels, one bit, in the colour of the
// row's type (so it turns with the row when pressed). Every `every` thousandths of a second the
// water is given its time, and a picture is made only if it took a step ("we don't need to
// calculate it at that much if it is at 80ms right"). The mood is what the game last put on the host (data-mood, 0 to 1); the water
// is stirred for a mood that goes toward it, quickly when it rises and slowly when it falls,
// and a mood that jumps up knocks the tank, so a fright shows at once. `sea`: a sea to go on
// with, if its tank is still the right size for the picture.
export function show(host, { mood: moodOf = null, seed = Math.floor(Math.random() * 2 ** 32), sea: kept = null } = {}) {
  const set = CONFIG.water;
  const { across, down, wide, pixel, every, rises, settles } = set;
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  if (!g) return null;
  canvas.setAttribute('aria-hidden', 'true');
  host.dataset.waves = '';
  host.append(canvas);

  const tank = tankFor(set);
  const fits = kept && kept.water.o.across === tank.across && kept.water.o.down === tank.down;
  const sea = fits ? kept : newSea(seed, set);
  // (half a step in hand, so that a picture a few thousandths of a second early or late still
  // takes as many steps as the one before)
  if (!fits) sea.owed = sea.water.o.step / 2;
  let mood = 0;
  let asked = null; // the mood last asked for
  let last = null;
  let k = 1; // screen pixels to one of the picture's
  let shown = '';
  let stale = true; // the picture must be made again though the water has not moved
  let cost = 0.5; // thousandths of a second a step of the water takes here, about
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
    // the water may take about half the time between two pictures: on a slow phone it goes
    // slower, and the game never waits for it
    const t0 = performance.now();
    const steps = advance(sea, dt, mood, { most: Math.max(1, Math.floor((every * 0.5) / cost)) });
    if (steps > 0) cost += ((performance.now() - t0) / steps - cost) * 0.1;
    else if (!stale) return; // the water has not moved: the picture is as it was
    stale = false;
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

  // In whole screen pixels to each of the picture's: `pixel` of them if it is given, or as
  // many as make the picture `wide` hundredths of the screen's width. Its size is its own
  // (December 5: "water should be sized independently"): not the type's, and nothing else on
  // the screen is sized or placed by it.
  const fit = () => {
    if (stopped) return;
    const ratio = window.devicePixelRatio || 1;
    const screen = document.getElementById('screen');
    const width = screen?.getBoundingClientRect().width || window.innerWidth;
    k = pixel > 0 ? Math.max(1, Math.round(pixel)) : Math.max(1, Math.round(devicePx((width * wide) / 100) / across));
    if (canvas.width !== across * k || canvas.height !== down * k) {
      canvas.width = across * k;
      canvas.height = down * k;
    }
    canvas.style.width = `${(across * k) / ratio}px`;
    canvas.style.height = `${(down * k) / ratio}px`;
    shown = '';
    stale = true;
    draw();
  };
  fit();

  const timer = setInterval(draw, Math.max(8, every));
  addEventListener('resize', fit);
  const unwatch = onRatioChange(fit);
  const redraw = () => {
    stale = true;
    draw();
  };
  document.addEventListener('visibilitychange', redraw);
  const watching = [];
  if (typeof MutationObserver === 'function') {
    // pressed, the row turns to its other colour at once
    watching.push(new MutationObserver(redraw));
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
    document.removeEventListener('visibilitychange', redraw);
    if (typeof unwatch === 'function') unwatch();
    for (const w of watching) w.disconnect();
    canvas.remove();
  };
  return {
    canvas,
    sea,
    stop,
    fit,
    draw: redraw,
    get pixel() {
      return k;
    },
    get cost() {
      return cost;
    },
    get mood() {
      return mood;
    },
  };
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
      // For the water study, which shows this page in a frame and sets its water from outside:
      // the water's numbers, the picture's, the sea on the screen, and ways to draw it again
      // (with the same water where the tank is still the right size, or from still water), to
      // knock it, and to move it on by hand.
      window.__sea = {
        WATER,
        STIR,
        picture: CONFIG.water,
        get sea() {
          return view?.sea;
        },
        get view() {
          return view;
        },
        again: ({ fresh = false } = {}) => {
          const sea = fresh ? null : view?.sea;
          view?.stop();
          view = show(host, { sea });
        },
        knock: (hard = 1.1) => view && knock(view.sea.stirring, hard),
        run: (secs, mood = view?.mood ?? 0) => {
          if (!view) return;
          advance(view.sea, secs, mood, { speed: 1 });
          view.draw();
        },
      };
    }
  }
}
