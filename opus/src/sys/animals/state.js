// The animals system's own state: what it keeps on an animal (`a.sys.animals`), on the game
// (`g.sys.animals`), on a room (`room.sys.animals`), and what a turn works out once for every
// animal of a room (the masks, the light, your sight), so a level of thirty bodies stays quick.

import { terrainGrid } from '../../grid.js';
import { on } from '../../core/hooks.js';
import { masks, currentRoom } from '../../core/world.js';
import { roomLight, sightFrom } from '../../core/sight.js';

// An animal's own record of the animals system: fear, trust, what it has noticed, its stance.
//   fear 0..5; fearAt: the turn its fear last fell; frightFrom: { x, y } of the last fright
//   noticed: the turn it noticed you (null: it has not); seenAt: the turn it last perceived you
//   trust: meals from you less wrongs; friend: true once trust has made it one
//   wronged: the turn you last wronged it (null: not); fedAt: the turn you last fed it
//   stance: what it is doing about you now (brain.js); act: its act word while it does its nature
//   steps: its step budget (its speed); comp: { with, until, how } a company act under way
//   knockedOut, stunned, caught, cowed: turns they last until; hidden: lying unseen
export function st(a) {
  a.sys ??= {};
  return (a.sys.animals ??= { fear: 0, fearAt: null, noticed: null, seenAt: null, trust: 0, wronged: null, stance: null, steps: 0 });
}

// What the game keeps for the animals system: which kinds you know by name, what you have seen
// each kind do (its page's lines), what you have learned from them (lie still, mud coat), your
// voice, lying still, and the small things on you.
export function gs(g) {
  g.sys ??= {};
  return (g.sys.animals ??= { known: {}, seen: {}, learned: {}, mute: 0, still: null, stillSince: null, coats: 0, on: [], lastStep: null, moved: 0 });
}

on('newGame', (g) => {
  gs(g);
}, { order: -50 });

// A room's own record: its small things, the signs animals leave (a molehill, a form, a warren's
// mouths, a hoard, a ring of dead ground), and the last loud sound made in it.
export function rs(room) {
  room.sys ??= {};
  return (room.sys.animals ??= { small: [], signs: [], sound: null });
}

// ---- once a turn ---------------------------------------------------------------------------------
// The room's masks and light, and your sight, worked out once a turn for all its animals. A
// room's terrain or fixtures can change within a turn (a fire, a light put out): `rev` and the
// turn key the cache.
const cache = new WeakMap();
export function seeing(g, room) {
  const key = `${g.turn}:${room.rev ?? 0}:${g.room}:${g.x},${g.y}:${g.depth}`;
  let c = cache.get(room);
  if (c?.key === key) return c;
  const m = masks(g, room);
  const lit = roomLight(room, [], g);
  const here = room === currentRoom(g);
  c = { key, m, lit, vis: here ? sightFrom(g, room) : null, idx: terrainGrid(room.t).idx };
  cache.set(room, c);
  return c;
}
// Drop what a turn worked out for a room (something in it changed: a light went out).
export const forget = (room) => cache.delete(room);

// ---- natures (part 03 rules 7 to 9) ----------------------------------------------------------------
// What each kind does that no other does: NATURES[row.nature], a few named moments in its turn,
// each optional (natures.js defines them; brain.js calls them):
//   before(g, room, a, ev) => true if it took its whole turn
//   asleep(g, room, a, ev): while it sleeps
//   stance(g, room, a, stance) => its stance instead, or undefined
//   day(g, room, a, ev) => true if it took its turn while going about its day
//   struck(g, room, a, by, dmg, ev): it was harmed
//   died(g, room, a, by, ev): it died
//   noticed(g, room, a, ev): it has just noticed you
export const NATURES = {};
export function defineNature(key, spec) {
  if (NATURES[key]) throw new Error(`nature "${key}" is defined twice`);
  NATURES[key] = spec;
}
