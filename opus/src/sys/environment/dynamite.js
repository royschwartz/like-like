// Dynamite (part 01 rule 81): what a blast does to a place. The stick itself is the items' (part 07
// rule 87, items/dynamite.js: its row, lit as any light is, its fuse of 3 turns, thrown, out in water,
// off at once in a fire); when it goes off the items ask the `blast` hook, and this answers it (wave A
// merge: the two systems had each built the whole of it; the thing went to items, the place here).
//
// The blast: a great noise and a fright. A body on its square takes 8 and is thrown aside, one
// beside it 5, the rest of the room 1. It lights fuel beside it and sets off marsh air in the room;
// lanterns go out, shut doors burst open, a crystal beside it breaks; 4 puffs of dust. On a dry
// square that is floor or high, with a room below, it leaves a bare hole: the room below gets a
// hole in its ceiling, the square under it is rubble, a body there takes 5, and what lay on the
// blown square falls. On a low square, where no room lies below, on level 12, or over the throne
// room, a pit: a low square of rubble. A room has one hole at most, so a second blast in it leaves
// a pit.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { on } from '../../core/hooks.js';
import { setTerrain, noise, terrainKind, nearestFree } from '../../core/world.js';
import { sayAnyway } from '../../core/log.js';
import { harm, apply } from '../body/api.js';
import { animalsIn } from '../animals/api.js';
import { looseIn, layDown } from '../items/api.js';
import { idx, xy, EIGHT, onGrid, inside } from './state.js';
import { waterAt, isWet } from './water.js';
import { isBurning, ignite, fuelAt } from './fire.js';
import { putOutLanterns } from './lanterns.js';
import { openDoor } from './passages.js';
import { release, puffs, thick, blast } from './gas.js';
import { breakCrystal } from './crystals.js';
import { joined } from './state.js';

const D = () => CONFIG.environment.dynamite;
const T = TEXT.environment;

// ---- the items' stick, answered ----------------------------------------------------------------
// A stick alight lying anywhere is drawn in flame ink.
on('cell', (g, room, i, cell) => {
  if (cell.thing?.key !== 'dynamite') return;
  const [x, y] = xy(i);
  if (looseIn(room).some((it) => it.key === 'dynamite' && it.x === x && it.y === y && it.lit)) cell.thing = { ...cell.thing, glyph: { ...cell.thing.glyph, ink: 'flame' } };
});
// The items' stick goes off on square (x, y) of a room on the level you are on: the blast is this
// part's. The items have said the blast's line.
on('blast', (g, { room, x, y }, ev) => {
  explode(g, g.depth, room.id, x, y, ev, { said: true });
  return true;
});

// ---- the blast -------------------------------------------------------------------------------------
export function explode(g, depth, place, x, y, ev = [], { said = false } = {}) {
  const level = g.levels?.[depth] ?? g.level;
  const room = level.places[place];
  if (!room) return;
  const here = depth === g.depth;
  const i = idx(x, y);
  const B = D();
  if (here) noise(g, { room: place, x, y, loud: CONFIG.environment.noise.great }, ev);
  // bodies: you, and the animals of the room
  const dist = (bx, by) => Math.max(Math.abs(bx - x), Math.abs(by - y));
  const much = (bx, by) => (dist(bx, by) === 0 ? B.on : dist(bx, by) === 1 ? B.beside : B.room);
  for (const a of animalsIn(room).slice()) harm(g, a, { much: much(a.x, a.y), kind: 'blunt' }, ev);
  const youHere = here && g.room === place;
  if (youHere) {
    apply(g, g, { line: 'mood', does: 'sets', much: 'heavy', long: { dose: 30 }, source: 'environment.blast' }, { ev });
    if (!said) sayAnyway(g, T.log.blast, 'slot');
    harm(g, g, { much: much(g.x, g.y), kind: 'blunt', by: 'world' }, ev);
  }
  // fuel beside it catches; marsh air goes off; lanterns out; doors burst; a crystal beside breaks
  for (const [dx, dy] of EIGHT) {
    if (!onGrid(x + dx, y + dy)) continue;
    const j = idx(x + dx, y + dy);
    if (fuelAt(room, j)) ignite(g, room, j, ev);
    if (room.fx?.[j]?.kind === 'crystal') breakCrystal(g, room, j, ev, true);
  }
  if (puffs(room, 'marshAir') > 0) {
    if (thick(room, 'marshAir')) blast(g, room, ev);
    else room.gas.marshAir = 0;
  }
  putOutLanterns(room);
  for (const { pass } of joined(level, room)) if (pass.kind === 'door') openDoor(g, level, pass, ev);
  release(g, room, 'dust', B.dust, ev);
  // the floor: a hole down, or a pit
  blowFloor(g, level, room, x, y, ev);
  // a body on the blown square is thrown aside, never down
  if (youHere && g.x === x && g.y === y) {
    const to = nearestFree(g, room, x, y, g);
    if (to) [g.x, g.y] = to;
  }
}

// What the blast does to the floor under it.
function blowFloor(g, level, room, x, y, ev) {
  const i = idx(x, y);
  const t = room.t[i];
  const k = terrainKind(t);
  const dry = !isWet(room, i) && waterAt(room, i) === 'dry';
  const low = room.height?.[i] === 'low';
  const below = g.levels?.[level.depth + 1]?.places[room.id] ?? null;
  const shut = below?.kind === 'throneRoom' || level.depth >= 12;
  const ground = k.walk && !k.bump && !k.passage && !k.fixture && inside(x, y);
  // the floor over the throne room only scorches (rule 81)
  if (!ground || !dry || below?.kind === 'throneRoom') return;
  // the square under it must be open ground the rubble can fall onto, else it is a pit
  const under = below ? terrainKind(below.t[i]) : null;
  const opens = under && under.walk && !under.passage && !under.bump && !under.fixture;
  if (low || !below || shut || room.hole || !opens) {
    setTerrain(room, i, 'rubble');
    room.height ??= room.t.map((tt, j) => (inside(...xy(j)) ? 'floor' : null));
    room.height[i] = 'low';
    return;
  }
  setTerrain(room, i, 'hole');
  const out = EIGHT.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => onGrid(a, b) && terrainKind(room.t[idx(a, b)]).walk && !terrainKind(room.t[idx(a, b)]).bump && !terrainKind(room.t[idx(a, b)]).passage);
  room.hole = { x, y, out: out ? { x: out[0], y: out[1] } : { x, y }, rope: null, tiedTo: null, under: null, below: { depth: level.depth + 1, room: room.id, x, y }, blown: true };
  // the room below: a hole in its ceiling, rubble under it, a body there struck
  const j = idx(x, y);
  const bk = terrainKind(below.t[j]);
  if (bk.walk && !bk.fixture && !bk.passage) setTerrain(below, j, 'rubble');
  (below.holesAbove ??= []).push({ x, y });
  for (const a of animalsIn(below).slice()) if (a.x === x && a.y === y) harm(g, a, { much: D().below, kind: 'blunt' }, ev);
  if (g.depth === level.depth + 1 && g.room === room.id && g.x === x && g.y === y) harm(g, g, { much: D().below, kind: 'blunt', by: 'world' }, ev);
  // what lay on the blown square falls
  for (const it of looseIn(room).slice()) {
    if (it.x !== x || it.y !== y) continue;
    room.loose.splice(room.loose.indexOf(it), 1);
    layDown(below, it, x, y);
  }
}
