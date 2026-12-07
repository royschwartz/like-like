// Observing (ARCHITECTURE.md 2.8): what stands on a square, and what holding on it says.
//
// Holding on a thing says one plain line: its name, with a modifier before it if it has one,
// what it is doing, what it is on, with commas between ("toad, sleeping, dirt"; decisions 386 to
// 391). A part that doesn't apply is left out. The line is how things stand as far as you know.
// One hold, one observation ("in single instances, not many stacked"); where a thing has several,
// each hold says the first you have not had, and once you have had them all, the one after the
// last it said.

import { CONFIG } from '../config.js';
import { TEXT, isSlot } from '../text.js';
import { terrainGrid } from '../grid.js';
import { KINDS, OCCUPANTS, defineOccupant, first } from './hooks.js';
import { say, canSay, makeRoom } from './log.js';
import { grassOf } from './world.js';
import { sight } from './sight.js';
import { endTurn } from './turn.js';

// You, on your square: always drawn, white ("player icon is black and white though").
defineOccupant({
  layer: 'you',
  order: 0,
  at: (g, room, x, y) => (room === g.level.places[g.room] && x === g.x && y === g.y ? g : null),
  seen: (g, room, i, vis, shown, rec) => !!rec,
  view: () => ({ kind: 'player', glyph: { char: '@', drawing: 'player', ink: 'chalk' } }),
  readout: () => ({ key: 'you', unit: null, list: sayings('you') }),
});

// What is drawn on square i, by the same sight rules as the view: the top occupant's view
// ({ layer, kind, glyph, ... }), or null; undefined for a square never seen.
export function thingAt(g, room, i, vis, shown) {
  const { size } = terrainGrid(room.t);
  const x = i % size;
  const y = Math.floor(i / size);
  const you = room === g.level.places[g.room] && x === g.x && y === g.y;
  if (!you && !shown[i] && !room.seen[i]) return undefined;
  for (const occ of OCCUPANTS) {
    const rec = occ.at(g, room, x, y);
    const drawn = occ.seen ? occ.seen(g, room, i, vis, shown, rec) : !!rec;
    if (drawn) return { layer: occ.layer, ...occ.view(g, room, rec, i) };
  }
  return null;
}

// The words for a terrain, by its key, for what has no plain line.
export const TERRAIN_NAME = {
  grass: 'grass',
  floor: 'dirt',
  wall: 'wall',
  door: 'door',
  golddoor: 'golddoor',
  opendoor: 'door',
  stairs: 'stairs',
  entrance: 'entrance',
  upstairs: 'upstairs',
};

// The lines of a name in TEXT.observe, going round: [{ id, text }].
export const sayings = (name) => [].concat(TEXT.observe[name] ?? `[${name}]`).map((text, k) => ({ id: `${name}.${k}`, text }));

// His word for the ground at square i, or null where it has none (a wall, stairs). A gap in the
// wall is the ground it is beside ("gap in the wall will always be the same terrain it is
// adjacent to", decision 393): the first of the four squares round it that has a word. The top
// room's floor is one plain tile to a square: "just plain tile, 1 tile" (November 29).
const GAPS = new Set(['door', 'opendoor']);
export function groundWord(room, i) {
  const w = TEXT.readout.ground;
  const own = (k) => {
    if (room.t[k] === 'grass') return grassOf(room, k) === 'purple' ? w.purple : w.grass;
    // a ground a system defines (the environment's mud, sand, water): its word through the
    // `groundWord` hook, (room, i) => word | null (the wave B creatures merge)
    if (room.t[k] !== 'floor') return first('groundWord', room, k) ?? null;
    return room.style === 'tiled' ? w.plainTile : w.floor;
  };
  if (!GAPS.has(room.t[i])) return own(i);
  const { size, idx } = terrainGrid(room.t);
  const [x, y] = [i % size, Math.floor(i / size)];
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const [nx, ny] = [x + dx, y + dy];
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
    const word = own(idx(nx, ny));
    if (word) return word;
  }
  return null;
}

// A readout: { id, text, found, slot }. found: ids of what it tells that you had to make out,
// kept as had once it is said. slot: a part of it is an empty slot, his to write.
export function readout(id, parts, found = []) {
  const said = parts.filter(Boolean);
  return { id, text: TEXT.readout.line(said), found, slot: said.some(isSlot), plain: true };
}

// What holding on square i says: { key, unit, list }, a list of one (or what goes round).
// key: what the last one said is kept by. An occupant's own readout; else a square's (a lantern,
// a hole overhead: the `readout` hooks); else its terrain kind's; else its ground; else its name.
export function observableAt(g, room, i, thing) {
  if (thing) {
    const occ = OCCUPANTS.find((o) => o.layer === thing.layer);
    if (occ?.readout) return occ.readout(g, room, i, thing);
  }
  const square = first('readout', g, room, i);
  if (square) return square;
  const kind = KINDS.terrain[room.t[i]];
  if (kind?.readout) return kind.readout(g, room, i);
  const ground = groundWord(room, i);
  if (ground) return one(`ground.${ground}`, readout(`readout.ground.${ground}`, [ground]));
  const name = TERRAIN_NAME[room.t[i]] ?? room.t[i];
  return { key: name, unit: null, list: sayings(name) };
}

// A readout of one line, kept by `key`.
export const one = (key, o) => ({ key, unit: null, list: [o] });

// Observing square (x, y): it takes a turn, and what it says is said after the turn's blows.
export function observe(g, x, y, ev) {
  const { room, vis, shown } = sight(g);
  const { idx } = terrainGrid(room.t);
  const i = idx(x, y);
  const thing = thingAt(g, room, i, vis, shown);
  if (thing === undefined || (!thing && room.t[i] === 'void')) return;
  const { key, list } = observableAt(g, room, i, thing);
  const last = list.findIndex((it) => it.id === g.lastObserved[key]);
  const o = list.find((it) => !g.observed[it.id]) ?? list[(last + 1) % list.length];
  // Look at the thing under the finger before it gets its turn to move.
  ev.push({ type: 'observe', x, y });
  endTurn(g, ev, () => {
    // what you asked to see is said over what came by itself in the turn (an animal's miss, say), as
    // a dig's find is (the polish of the log: a readout of two rows went unread beside a blow)
    makeRoom(g, o.text);
    if (!sayObserved(g, key, o)) return;
    // looking at yourself lets you see your numbers for a while
    if (key === 'you') g.selfUntil = g.turn + CONFIG.selfTurns;
  });
}

// Say observation o of the thing kept by `key`, and keep it as had. A line that doesn't fit is
// left unread. Returns whether it was said.
export function sayObserved(g, key, o) {
  const text = o.text;
  if (!canSay(g, text)) return false;
  const line = say(g, text, o.slot ? 'slot' : 'observe');
  // what it was about, where a travel cares (an animal it was sent to)
  if (key === 'toad') line.about = key;
  g.observed[o.id] = true;
  for (const id of o.found ?? []) g.observed[id] = true;
  g.lastObserved[key] = o.id;
  return true;
}
