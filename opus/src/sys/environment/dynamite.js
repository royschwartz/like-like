// Dynamite (part 01 rule 81; the join gives it to this part: a thing, through items' table, and
// what it does to a place). A stick is lit from a flame in your hands, or fire or embers beside you,
// in a turn, and goes off three turns later wherever it is then: in your pocket, where it lies, or
// where it landed if you threw it (items' throw keeps its `fuse`). It cannot be lit wet, and a lit
// stick that lands in water goes out; caught in a fire it goes off at once. A fuse burns on any
// level (a short clock, as a lord's): a stick thrown down a hole goes off below, and what it does
// there waits on the frozen level, as anything that reaches one does (rule 75).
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
import { defineKinds, defineAbility, on } from '../../core/hooks.js';
import { currentRoom, setTerrain, noise, terrainKind, nearestFree } from '../../core/world.js';
import { say, sayAnyway } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { harm, apply } from '../body/api.js';
import { animalsIn } from '../animals/api.js';
import { looseIn, layDown, removeItem } from '../items/api.js';
import { idx, xy, EIGHT, onGrid, inside, later } from './state.js';
import { thingWet, waterAt, isWet } from './water.js';
import { isBurning, ignite, fuelAt } from './fire.js';
import { flameInHand, putOutLanterns } from './lanterns.js';
import { openDoor } from './passages.js';
import { release, puffs, thick, blast } from './gas.js';
import { breakCrystal } from './crystals.js';
import { joined, roomEnv } from './state.js';

const D = () => CONFIG.environment.dynamite;
const T = TEXT.environment;

// ---- the thing ---------------------------------------------------------------------------------
// Its row in items' table (ARCHITECTURE.md 6.2 rule 1: dynamite by environment); its words here,
// and lent to items' text, which names what you carry.
defineKinds('items', [{ key: 'dynamite', kind: 'tool', generic: true, size: 'small', glyph: { char: '/', ink: 'chalk' } }]);
TEXT.items.thing.dynamite ??= T.thing.dynamite;
TEXT.items.slot.dynamite ??= T.slot.dynamite;

// A stick you carry, not lit, not wet.
const unlit = (g) => g.items.find((it) => it.key === 'dynamite' && it.fuse == null && !thingWet(g, it)) ?? null;
// A flame to light it from: in your hands, or fire or embers beside you (or under you).
function flameNear(g) {
  if (flameInHand(g)) return true;
  const room = currentRoom(g);
  return [[0, 0], ...EIGHT].some(([dx, dy]) => onGrid(g.x + dx, g.y + dy) && (isBurning(room, idx(g.x + dx, g.y + dy)) || room.t[idx(g.x + dx, g.y + dy)] === 'embers'));
}
defineAbility({
  id: 'environment.fuse',
  color: 'red', // activity; its bad face, criminal violence
  order: 53,
  offered: (g) => !!unlit(g) && flameNear(g) && !isWet(currentRoom(g), idx(g.x, g.y)),
  label: () => T.ability.fuse,
  run: (g, ev) => {
    const stick = unlit(g);
    if (!stick) return;
    stick.fuse = D().fuse;
    say(g, T.log.fuse, 'bad');
    endTurn(g, ev);
  },
});

// Drawn in flame ink while its fuse burns.
on('cell', (g, room, i, cell) => {
  if (cell.thing?.key !== 'dynamite') return;
  const [x, y] = xy(i);
  if (looseIn(room).some((it) => it.key === 'dynamite' && it.x === x && it.y === y && it.fuse != null)) cell.thing = { ...cell.thing, glyph: { ...cell.thing.glyph, ink: 'flame' } };
});

// ---- the fuses, every turn, on every level ----------------------------------------------------------
on('turn.world', (g, ev) => {
  // carried
  for (const it of g.items.slice()) {
    if (it.key !== 'dynamite' || it.fuse == null) continue;
    if (thingWet(g, it)) {
      delete it.fuse;
      later(g, T.log.fuseOut, 'plain');
      continue;
    }
    it.fuse -= 1;
    if (it.fuse <= 0) {
      removeItem(g, it);
      explode(g, g.depth, g.room, g.x, g.y, ev);
    }
  }
  // lying anywhere in the dungeon
  for (const level of g.levels ?? [g.level]) {
    for (const room of level.rooms) {
      for (const it of (room.loose ?? []).slice()) {
        if (it.key !== 'dynamite' || it.fuse == null) continue;
        const i = idx(it.x, it.y);
        if (isWet(room, i)) {
          delete it.fuse;
          it.sys = { ...it.sys, environment: { ...it.sys?.environment, wet: g.turn + D().dries } };
          continue;
        }
        it.fuse = isBurning(room, i) ? 0 : it.fuse - 1;
        if (it.fuse > 0) continue;
        room.loose.splice(room.loose.indexOf(it), 1);
        explode(g, level.depth, room.id, it.x, it.y, ev);
      }
      // a stick that sank is out
      for (const it of roomEnv(room).sunk) if (it.key === 'dynamite') delete it.fuse;
    }
  }
}, { order: 20 });

// ---- the blast -------------------------------------------------------------------------------------
export function explode(g, depth, place, x, y, ev = []) {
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
    sayAnyway(g, T.log.blast, 'slot');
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
