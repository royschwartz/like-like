// A new game, a restart, and the named streams of chance (ARCHITECTURE.md 2.3, 3.1).
// The game object is plain data; everything random comes from g.rng or rngOf(g, name).

import { CONFIG } from '../config.js';
import { makeRng, deriveSeed } from '../rng.js';
import { buildDungeon } from '../levels/load.js';
import { emit } from './hooks.js';
import { sayDescend } from './log.js';
import { see } from './sight.js';

// The streams the built game had, each with the salt it was seeded with, so a seed plays as it
// did: what breaks and how you land ('fate'), what animals do by themselves ('life'), your bare
// feet ('feet'), what you wear wearing ('wear'). Any other name is seeded from its own letters.
const BUILT = { fate: 0xb0a7e5, life: 0x11fe0a, feet: 0xf007, wear: 0xc107 };

function saltOf(name) {
  if (Object.prototype.hasOwnProperty.call(BUILT, name)) return BUILT[name];
  let h = 0x811c9dc5;
  for (let k = 0; k < name.length; k++) {
    h ^= name.charCodeAt(k);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// A stream of chance of its own, kept at g.rngs[name], so one system's luck changes no other's.
export function rngOf(g, name) {
  g.rngs ??= {};
  return (g.rngs[name] ??= makeRng((g.seed ^ saltOf(name)) >>> 0));
}

function makeState(seed, look, nextLogId, outlines = CONFIG.outlines.start, opening = false, fullscreen = null, kept = {}) {
  const rng = makeRng(seed);
  // Every level is made at once, by hand, from its file (src/levels): the chamber, level 0, and the
  // twelve under it. Nothing in them is drawn by chance. A game begins in bed in the chamber, on
  // the waking page; one made without `opening` (the tests) begins on level 1, where the chamber's
  // hole comes down.
  const levels = buildDungeon();
  const depth = opening ? 0 : 1;
  const level = levels[depth];
  const arrive = level.arrive;
  const bed = Object.values(levels[0].places[4].fx).find((f) => f.kind === 'bed');
  const P = CONFIG.body.player;
  const g = {
    seed,
    opening, // the game begins in bed, on the waking page (and so does a restart)
    look,
    outlines, // the lines round the buttons in the dark look: 0 none, up to CONFIG.outlines.levels
    fullscreen, // null where the browser has no full screen, else whether it is on
    rng,
    rngs: {},
    kept, // what is kept across games (main.js stores it): part 04's record, later
    depth,
    turn: 0,
    levels, // [L0 .. L12], all made when the game begins (ARCHITECTURE.md 3.2)
    level, // levels[depth], the level you are on
    room: arrive.place, // your place, 0 to 8, on it
    x: arrive.x,
    y: arrive.y,
    hp: P.hp,
    maxHp: P.hp,
    str: P.str,
    love: P.love,
    will: P.will,
    // you wake with nothing; the chest by the bed holds a dagger, a spear and a torch
    items: [],
    // the last bed you slept in, { depth, room, x, y }, where you wake when you die. The first is
    // the one you wake in at the top.
    bed: { depth: 0, room: 4, x: bed.x, y: bed.y },
    wokeAt: 0, // the turn you last woke: CONFIG.body.sleep.tiredAfter turns on, you are tired
    toldTired: false, // the log has said you are tired since you last woke
    aiming: null, // the next tap on the map is a target: { by, ...state } (ARCHITECTURE.md 2.5)
    // what ails you, [{ id: 'sprain' | 'broken' | 'feet', until }]; they carry on past death
    afflictions: [],
    // hidden: what pushing and pulling spend, back with time and sleep (December 3)
    energy: CONFIG.body.energy.max,
    selfUntil: -1, // you perceive your own numbers while turn < selfUntil
    menu: null, // a four-slot menu at the bottom, or null
    inv: null, // the archived original's inventory screen: always null here
    event: null, // a page over the whole screen, or null (core/pages.js)
    observed: {}, // the observations you have had, by id (core/observe.js)
    lastObserved: {}, // the id of the last one said, by what was observed
    known: { worms: false }, // what you have learned: worms, once the purple grass has told you
    log: [], // everything said, in order
    nextLogId,
    fresh: nextLogId, // the first line said by the latest action that said anything
    said: 0, // how many wrapped lines the action under way has said
    busy: false, // digging
    going: null, // a fast move under way: where to, { x, y }, or null
    row: null, // the row of things to do as it was when you last acted on the map
    // hidden: how stirred you are, 0 (calm) to 1; the water in the stat row shows it
    mood: CONFIG.body.mood.waking,
    wary: false, // something awake and against you was in the room when you last acted
    over: null, // null, 'lost' or 'won': the game has ended
    sys: {},
  };
  for (const lv of levels) emit('levelBuilt', g, lv);
  if (!opening) sayDescend(g);
  emit('newGame', g);
  // the level you begin on, as any arrival (ARCHITECTURE.md 2.2: how 'start')
  emit('enterLevel', g, g.level, 'start', []);
  see(g);
  return g;
}

// opening: begin in bed, on the waking page. The page asks for it; a game made without it starts
// on the first floor, as the tests do. fullscreen: true if the browser can show the page full
// screen (the menu offers it). kept: what main.js kept across games.
export function newGame({ seed, look, outlines, opening, fullscreen, kept } = {}) {
  const s = Number.isInteger(seed) ? seed : Date.now() % 2147483647;
  const lines = Number.isInteger(outlines) && outlines >= 0 && outlines <= CONFIG.outlines.levels ? outlines : undefined;
  const keep = kept && typeof kept === 'object' ? kept : {};
  return makeState(s, look === 'dark' ? 'dark' : 'paper', 1, lines, opening === true, fullscreen === true ? false : null, keep);
}

export function restart(g, ev) {
  const fresh = makeState(deriveSeed(g.seed), g.look, g.nextLogId, g.outlines, g.opening, g.fullscreen, g.kept ?? {});
  for (const k of Object.keys(g)) delete g[k];
  Object.assign(g, fresh);
  ev.push({ type: 'restart' });
}

// Something a game keeps for the next (part 04's record, later): kept in g.kept, and said in a
// `keep` event, which main.js stores; newGame({ kept }) hands it back. The simulation never touches
// storage itself.
export function keep(g, key, value, ev) {
  g.kept ??= {};
  g.kept[key] = value;
  ev.push({ type: 'keep', key, value });
}
