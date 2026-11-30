// The text study: the game as it is (a copy of src/main.js, esoteric edition only), with its
// pages laid out the panel's way (layout.js). Nothing here changes the game. The panel's
// buttons open pages without hunting for them; every word on them is his, from text.js.

import { newGame, act, view } from '../../src/game.js';
import { createRenderer } from '../../src/render.js';
import { bindInput } from '../../src/input.js';
import { paintEsoteric } from '../../esoteric/edition.js';
import { moreMark } from '../../esoteric/more.js';
import { createStairs } from '../../esoteric/stairs.js';
import { pixelMask } from '../../esoteric/pixels.js';
import { noteMark } from '../../esoteric/note.js';
import { createLayout } from './layout.js';
import { createPanel } from './panel.js';

const SEED = 7;
const make = (opening) => newGame({ seed: SEED, look: 'dark', edition: 'esoteric', opening });

if (document.fonts) await document.fonts.load('1em "Crooked Hand"').catch(() => {});
let game = make(true);
const first = view(game);
const size = first.room.size ?? Math.sqrt(first.cells.length);
const screen = document.getElementById('screen');
const renderer = createRenderer(document, { cellPainter: paintEsoteric, moreMark, noteMark, size, stairs: createStairs, pixels: pixelMask });
const timing = renderer.timing;

// ---- study: the layout and its panel -----------------------------------------------------

const layout = createLayout(screen);

// The page with which waking screen it is, which the game's view leaves out.
function pageNow() {
  const { event } = view(game);
  return event ? { ...event, page: game.event.page } : null;
}
const place = () => panel.read(layout.place(panel.settings, pageNow()));

// Draw, and place the page before the browser paints it, so nothing is seen moving.
function draw(events = []) {
  renderer.draw(view(game), events);
  place();
}

// The waking's `n`th screen, counting the dream's after sleeping longer.
function waking(n) {
  const g = make(true);
  for (let k = 0; k < Math.min(n, 3); k++) act(g, { type: 'next' });
  if (n >= 4) act(g, { type: 'choose', index: 1 });
  if (n >= 5) act(g, { type: 'choose', index: 0 });
  if (n >= 6) act(g, { type: 'next' });
  return g;
}

// A game one step from something in a room of the first floor, and that step taken.
const STEPS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
function walkInto(kind, words) {
  const g = make(false);
  g.room = g.level.rooms.findIndex((r) => r[kind]);
  const room = g.level.rooms[g.room];
  const target = room[kind];
  for (const [dir, [dx, dy]] of Object.entries(STEPS)) {
    const [x, y] = [target.x - dx, target.y - dy];
    if (x < 0 || y < 0 || x >= size || y >= size) continue;
    if (!['floor', 'grass', 'entrance'].includes(room.t[y * size + x])) continue;
    if (room.toad && room.toad.x === x && room.toad.y === y) continue;
    [g.x, g.y] = [x, y];
    act(g, { type: 'move', dir });
    if (g.event?.id === words) return g;
    g.event = null;
  }
  return g;
}

function carrying() {
  const g = make(false);
  g.items = ['dagger', 'spear', 'torch'].map((key, i) => ({ key, inHand: i === 0 }));
  return g;
}

const pages = {
  'the song': () => waking(0),
  'you stir': () => waking(1),
  'the voice': () => waking(2),
  'your eyes': () => waking(3),
  'the dream': () => waking(4),
  'the figure': () => waking(5),
  awake: () => waking(6),
  'the statue': () => walkInto('statue', 'statue'),
  'the woman': () => walkInto('mother', 'mother'),
  'the toad': () => walkInto('toad', 'toad'),
  'a memory': () => {
    const g = make(false);
    g.memories = ['worms'];
    act(g, { type: 'menu', id: 'memories' });
    act(g, { type: 'choose', index: 0 });
    return g;
  },
  'the psyche': () => {
    const g = carrying();
    act(g, { type: 'menu', id: 'psy' });
    return g;
  },
  'the inventory': () => {
    const g = carrying();
    act(g, { type: 'menu', id: 'inv' });
    return g;
  },
};

const panel = createPanel({
  screen,
  screens: Object.entries(pages).map(([name, open]) => [
    name,
    () => {
      stopSteps();
      game = open();
      draw();
    },
  ]),
  onChange: place,
});

// The panel hears its presses first; the game never does.
let inPanel = false;
addEventListener('pointerdown', (e) => {
  inPanel = panel.root.contains(e.target);
}, true);

// ---- the game, as in src/main.js ---------------------------------------------------------

let stepTimer = null; // the next step of a fast move
let aim = null; // a drag on the map: the cell letting go would go to, { x, y }, or null

draw();
if (window.ResizeObserver) new ResizeObserver(place).observe(screen);

function stopSteps() {
  clearTimeout(stepTimer);
  stepTimer = null;
}

function run(action) {
  const events = act(game, action) || [];
  draw(events);
  nextStep(view(game), events);
  return events;
}

function nextStep(v, events) {
  stopSteps();
  if (!v.going) return;
  const over = events.some((e) => e && ['death', 'restart', 'descend', 'ascend', 'event'].includes(e.type));
  if (over || v.event || v.inv || v.menu || document.hidden) return stop();
  const wait = events.some((e) => e && e.type === 'room') ? timing.slideMs : timing.stepMs;
  stepTimer = setTimeout(() => {
    stepTimer = null;
    run({ type: 'continue' });
  }, wait);
}

function stop() {
  stopSteps();
  draw(act(game, { type: 'stop' }) || []);
}

function lookAt(x, y) {
  const events = act(game, { type: 'look', x, y }) || [];
  return events.find((e) => e && e.type === 'look' && e.x === x && e.y === y) || null;
}

const known = (x, y) => {
  const c = view(game).cells?.[y * size + x];
  return !!c && c.state !== 'unknown';
};

const isPlayer = (x, y) => {
  const p = view(game).player;
  return !!p && p.x === x && p.y === y;
};

function obstruction(at) {
  if (!at) return false;
  const c = view(game).cells?.[at.y * size + at.x];
  return !!c && c.state !== 'unknown' && !c.thing && (c.t === 'wall' || c.t === 'void');
}

function aimAt(at) {
  renderer.dropLook();
  const seen = at && !obstruction(at) ? lookAt(at.x, at.y) : null;
  if (!seen || isPlayer(at.x, at.y)) {
    aim = null;
    renderer.clearAim();
    return;
  }
  aim = { x: at.x, y: at.y };
  renderer.showAim(at.x, at.y, seen.path);
}

function drop() {
  const at = aim;
  aim = null;
  renderer.clearAim();
  if (!at || isPlayer(at.x, at.y) || obstruction(at) || !lookAt(at.x, at.y)) return;
  run({ type: 'travel', x: at.x, y: at.y });
}

function dispatch(action) {
  if (renderer.busy()) return false;
  switch (action.type) {
    case 'aim':
      return aimAt(action.at);
    case 'drop':
      return drop();
    case 'cancel':
      aim = null;
      renderer.dropLook();
      renderer.clearAim();
      return;
  }
  if (stepTimer || view(game).going) {
    stop();
    return false;
  }
  switch (action.type) {
    case 'press':
      return true;
    case 'blink':
      if (!lookAt(action.x, action.y) || !known(action.x, action.y)) return false;
      renderer.showLook(action.x, action.y);
      return true;
    case 'hold':
      renderer.dropLook();
      return run({ type: 'observe', x: action.x, y: action.y });
    case 'tap':
      renderer.dropLook();
      return run({ type: 'travel', x: action.x, y: action.y });
    case 'interrupt':
      return;
  }
  if (action.type === 'wait') return waited(action);
  run(action);
}

function waited(action) {
  const before = view(game).fresh;
  const events = run(action);
  const v = view(game);
  const over = events.some((e) => e && ['death', 'restart', 'descend', 'ascend', 'event'].includes(e.type));
  return !over && !v.event && !v.menu && !v.inv && v.fresh === before;
}

// A press anywhere but the panel, or a key, on a screen with no choices: the next screen.
function turn(repeated) {
  if (inPanel) return false;
  const { event, menu } = view(game);
  if (!event || event.options.length || menu) return false;
  if (!repeated) renderer.goOn(() => run({ type: 'next' }));
  return true;
}

bindInput(screen, dispatch, { graceMs: timing.graceMs, lookMs: timing.lookMs }, size, turn);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (stepTimer || view(game).going) stop();
});

window.__likelike = { get game() { return game; }, act, view, renderer, layout, panel, place, pages };
