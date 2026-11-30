// The intro study: radically different ways of bringing the song the game begins with, one
// file each in ways/, stepped through with the bar at the top. The game's first screen is
// under them, drawn by the game's own code; when a way is done, the game's next screen comes,
// as the game draws it, and a press there starts the way again. Nothing here changes the game.
// Every word a way shows is his, from text.js.
//
// A way: export default { id, name, says, start(kit) }. start builds what it needs inside
// kit.stage (kit.js) and returns:
//   length     seconds until everything has come and it rests, with no presses
//              (Infinity if it waits on presses)
//   frame(t)   draw the moment t seconds after the start. It is called on every animation
//              frame, and by the still-picture tool with any t: so it must go by t alone
//              (and by the presses so far), never by its own timers
//   press(t)   optional. A press at t. Return true if the way used it; return false when the
//              way is done, and the study goes on (playing `leave` first, if there is one).
//              Without it, a press before `length` shows the end at once, and a press after
//              goes on
//   leave      optional. { length, frame(t) }: how it goes, t seconds after the last press
//   stop()     optional. Take down listeners and the like; the stage is emptied for you
//
// A still picture: ?way=<id>&t=<seconds>, with &press=<seconds>,<seconds> for presses on the
// way there. The clock is then made up, and nothing moves.

import { newGame, act, view } from '../../src/game.js';
import { createRenderer } from '../../src/render.js';
import { paintEsoteric } from '../../esoteric/edition.js';
import { moreMark } from '../../esoteric/more.js';
import { createStairs } from '../../esoteric/stairs.js';
import { pixelMask } from '../../esoteric/pixels.js';
import { noteMark } from '../../esoteric/note.js';
import { createKit } from './kit.js';
import { WAYS } from './ways/index.js';

const KEY = 'likelike.study.intro.1';
const SAFE_TOP = 34; // the bar's height, and a little

const params = new URLSearchParams(location.search);
const still = params.has('t');
const make = () => newGame({ seed: 7, look: 'dark', edition: 'esoteric', opening: true });

if (document.fonts) await document.fonts.load('1em "Crooked Hand"').catch(() => {});
let game = make();
const first = view(game);
const size = first.room.size ?? Math.sqrt(first.cells.length);
const screen = document.getElementById('screen');
const renderer = createRenderer(document, { cellPainter: paintEsoteric, moreMark, noteMark, size, stairs: createStairs, pixels: pixelMask });

const stage = document.createElement('div');
stage.id = 'intro-stage';
screen.append(stage);

// ---- which way -----------------------------------------------------------------------------

let at = Math.max(0, WAYS.findIndex((w) => w.id === (params.get('way') || localStorage.getItem(KEY))));
let run = null; //  { handle, t0, leaving: null | seconds, raf }
let where = null; // 'way', or 'next': the game's second screen
let made = 0; //    the still picture's clock, in seconds
const clock = () => (still ? made : performance.now() / 1000);

// ---- the bar: the ways in turn, again, and the list ------------------------------------------

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const button = (cls, text, onClick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
};
const root = el('div');
root.id = 'study';
const bar = el('div', 'st-bar');
const name = button('st-name', '', () => list.classList.toggle('open'));
const step = (by) => go((at + by + WAYS.length) % WAYS.length);
bar.append(button('st-step', '<', () => step(-1)), name, button('st-step', '>', () => step(1)), button('st-open', 'again', () => begin()));
const list = el('div', 'st-list');
WAYS.forEach((way, i) => {
  const row = button('st-way', '', () => {
    list.classList.remove('open');
    go(i);
  });
  row.append(el('span', 'st-way-name', `${i + 1} ${way.name}`), el('span', 'st-way-says', way.says));
  list.append(row);
});
root.append(bar, list);
// the bar's presses are its own, never the screen's
for (const kind of ['keydown', 'pointerdown', 'click']) root.addEventListener(kind, (e) => e.stopPropagation());
document.body.append(root);

function fitBar() {
  const slab = screen.getBoundingClientRect();
  Object.assign(bar.style, { left: `${slab.left}px`, width: `${slab.width}px`, top: `${slab.top}px` });
  Object.assign(list.style, { left: `${slab.left}px`, width: `${slab.width}px`, top: `${slab.top + 30}px`, maxHeight: `${slab.height - 30}px` });
}

function go(i) {
  at = i;
  try {
    localStorage.setItem(KEY, WAYS[at].id);
  } catch (e) {
    // storage unavailable: nothing to do
  }
  begin();
}

// ---- running a way ---------------------------------------------------------------------------

function fail(e) {
  console.error(e);
  stop();
  stage.hidden = false;
  stage.replaceChildren(el('pre', 'st-error', `${WAYS[at].id}: ${e?.stack || e}`));
}

function stop() {
  if (!run) return;
  cancelAnimationFrame(run.raf);
  try {
    run.handle.stop?.();
  } catch (e) {
    console.error(e);
  }
  run = null;
}

// The way from its start: the game's first screen under it, the stage over that.
function begin() {
  stop();
  game = make();
  renderer.draw(view(game), []);
  stage.replaceChildren();
  stage.removeAttribute('style');
  stage.hidden = false;
  where = 'way';
  const way = WAYS[at];
  name.textContent = `${at + 1}/${WAYS.length} ${way.name}`;
  for (const [i, row] of [...list.children].entries()) row.classList.toggle('on', i === at);
  try {
    const kit = createKit(stage, {
      safeTop: SAFE_TOP,
      skipTo(t) {
        if (run) run.t0 = clock() - t;
      },
    });
    run = { handle: null, t0: clock(), leaving: null, raf: 0 };
    run.handle = way.start(kit);
    draw();
  } catch (e) {
    fail(e);
  }
}

function draw() {
  if (!run) return;
  try {
    if (run.leaving != null) {
      const t = clock() - run.leaving;
      if (t >= run.handle.leave.length) return next();
      run.handle.leave.frame(t);
    } else run.handle.frame(clock() - run.t0);
  } catch (e) {
    return fail(e);
  }
  if (!still) run.raf = requestAnimationFrame(draw);
}

// The game's second screen, as the game draws it.
function next() {
  stop();
  stage.replaceChildren();
  stage.hidden = true;
  act(game, { type: 'next' });
  renderer.draw(view(game), []);
  where = 'next';
}

function press() {
  if (list.classList.contains('open')) return list.classList.remove('open');
  if (where === 'next') return begin();
  if (!run || run.leaving != null) return;
  const h = run.handle;
  const t = clock() - run.t0;
  let used;
  try {
    if (h.press) used = h.press(t) === true;
    else if (t < h.length) {
      run.t0 = clock() - h.length;
      used = true;
    } else used = false;
  } catch (e) {
    return fail(e);
  }
  if (used) return;
  if (h.leave && h.leave.length > 0) run.leaving = clock();
  else next();
}

// ---- go -------------------------------------------------------------------------------------

// A way measures the stage as it starts: wait until the page is laid out, so it never
// measures a screen that is not there yet (a still picture is taken straight away).
for (let k = 0; k < 20 && (document.readyState !== 'complete' || !screen.clientWidth); k++) await new Promise((r) => setTimeout(r, 50));
// (a frame or two, or a moment if the page is not being shown and has no frames)
await new Promise((r) => {
  requestAnimationFrame(() => requestAnimationFrame(r));
  setTimeout(r, 150);
});

fitBar();
let width = screen.clientWidth;
let height = screen.clientHeight;

if (still) {
  // from the start: the presses on the way, then the moment asked for
  const presses = (params.get('press') || '').split(',').filter(Boolean).map(Number).sort((a, b) => a - b);
  const take = () => {
    made = 0;
    begin();
    for (const p of presses) {
      made = p;
      press();
    }
    made = Number(params.get('t'));
    draw();
  };
  take();
  document.documentElement.dataset.ready = '1'; // the picture tool waits for this
  // the window can still be settling to its size: a way is built for the screen's size, so
  // if that changes, the picture is made again
  const again = () => {
    fitBar();
    if (screen.clientWidth === width && screen.clientHeight === height) return;
    width = screen.clientWidth;
    height = screen.clientHeight;
    take();
  };
  addEventListener('resize', again);
  if (window.ResizeObserver) new ResizeObserver(again).observe(screen);
} else {
  begin();
  const refit = () => {
    fitBar();
    if (screen.clientWidth === width && screen.clientHeight === height) return;
    width = screen.clientWidth;
    height = screen.clientHeight;
    if (where === 'way') begin(); // a way is built for the screen's size: build it again
  };
  addEventListener('resize', refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe(screen);

  // A press anywhere but the bar, or a key.
  addEventListener('pointerdown', (e) => {
    if (e.button != null && e.button !== 0) return;
    press();
  });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') return step(-1);
    if (e.key === 'ArrowRight') return step(1);
    if (['Enter', ' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      press();
    }
  });
}

window.__intro = { WAYS, get at() { return at; }, get where() { return where; }, get run() { return run; }, go, begin, press, stage };
