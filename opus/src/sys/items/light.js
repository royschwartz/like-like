// Lights (November 28; December 2: "yes torch lights", "you can light it on lanterns"; part 07
// rules 39 to 42). The torch, the candle, the lantern and the safety lamp: each lit in your hands,
// at a flame beside you (a wall lantern, a light alight on or beside your square, a fire) or with
// a match, in a turn; lit, it lights round it and burns down (December 3: "[half-gone/almost used
// up]"). A candle burns its `burns` in all; a lamp burns a fill of oil, and is filled again from a
// bottle of lamp oil. Put down, a torch goes out (built) and the rest stay lit, lighting where they
// lie; a lit thing never goes into a pocket, a holster or a pack. Water puts a flame out, and
// nothing is lit standing in water. Dynamite is lit the same way (dynamite.js). The numbers are
// the rows' `light` and CONFIG.items; the rules Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineAbility, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, around } from '../../core/world.js';
import { lanternAt } from '../environment/api.js';
import { atOf, held, rowOf, nameOf, removeItem } from './carry.js';
import { gone } from './condition.js';
import { looseIn } from './ground.js';
import { addBurnWord, addStateWords } from './registry.js';

const lightRow = (key) => rowOf(key)?.light ?? null;
export const isLight = (key) => !!lightRow(key);

// The torch in your hands, lit or not, or null.
export const heldTorch = (g) => g.items.find((it) => it.key === 'torch' && atOf(it) === 'hand') ?? null;
// The light in your hands, lit or not, or null.
export const heldLight = (g) => {
  const it = held(g);
  return it && isLight(it.key) ? it : null;
};

// Turns of light left: a candle's or a torch's of all it had; a lamp's of its fill.
export function burnLeft(it) {
  const L = lightRow(it.key);
  if (!L) return 0;
  if (L.fuel) return it.fuel ?? L.fuel;
  const burns = it.key === 'torch' ? CONFIG.items.torch.burns : L.burns;
  return burns - (it.burnt ?? 0);
}
const fullOf = (it) => {
  const L = lightRow(it.key);
  return L?.fuel ?? (it.key === 'torch' ? CONFIG.items.torch.burns : L?.burns ?? 1);
};

// How far it has burned, in his words, or null while more than half is left.
export function burnWord(it) {
  const left = burnLeft(it);
  const full = fullOf(it);
  const B = TEXT.items.burn;
  return left <= 0 ? B.out : left <= Math.round(full * CONFIG.items.torch.low) ? B.low : left <= full / 2 ? B.half : null;
}

// On its page, how far it has burned after what it is; in its brackets, lit.
addBurnWord((it) => (isLight(it.key) ? burnWord(it) : null));
addStateWords((it) => (it.lit && isLight(it.key) ? TEXT.items.state.lit : null));

// ---- water and flames -------------------------------------------------------------------------

// The waters a level picture draws (part 01's kinds): a square of one of them, or any terrain kind
// environment marks `water`, is wet.
const WATERS = new Set(['shallowWater', 'deepWater', 'runningWater', 'foulWater', 'hotWater', 'strongWater', 'burningWater', 'cleanWater']);
export const isWater = (key) => WATERS.has(key) || !!KINDS.terrain[key]?.water;
export const wetAt = (room, x, y) => {
  const { idx, size } = terrainGrid(room.t);
  return x >= 0 && y >= 0 && x < size && y < size && isWater(room.t[idx(x, y)]);
};

// Is there a flame on or beside your square to light a thing at: a wall lantern (built), a light
// or a stick of dynamite alight lying there, a fire (environment's `room.fire`)?
export function flameNear(g) {
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  const near = [{ x: g.x, y: g.y }, ...around(room, g.x, g.y)];
  return near.some((c) => {
    const i = idx(c.x, c.y);
    if (lanternAt(room, i)) return true;
    if (room.fire?.[i] || room.t[i] === 'embers' || room.t[i] === 'burningWater') return true;
    return looseIn(room).some((it) => it.x === c.x && it.y === c.y && it.lit && rowOf(it.key)?.light?.flame !== 'closed');
  });
}

// The matches you carry with one left in them, not wet, or null.
const matchesCarried = (g) => g.items.find((it) => it.key === 'matches' && (it.count ?? rowOf('matches').count) > 0 && !isWet(g, it)) ?? null;
export const isWet = (g, it) => (it.wet ?? -1) > g.turn;

// Can the thing in your hands be lit now? A light or dynamite, unlit, with something left to burn,
// not wet, not broken, and a flame near or a match; never standing in water.
export function canLight(g, it = held(g)) {
  if (!it || it.lit || atOf(it) !== 'hand') return false;
  const row = rowOf(it.key);
  if (!row?.light && !row?.fuse) return false;
  if (row.light && burnLeft(it) <= 0) return false;
  if (gone(it) || isWet(g, it)) return false;
  return flameNear(g) || !!matchesCarried(g);
}

// Light the thing in your hands: at a flame near, or with a match, used up as it lights. Standing
// in water, or wet, it will not light (rule 87 for dynamite, rule 40 for all). Takes a turn.
export function lightIt(g, ev) {
  const it = held(g);
  if (!it) return;
  if (wetAt(currentRoom(g), g.x, g.y) || isWet(g, it)) {
    say(g, TEXT.items.log.wontLight, 'plain');
    return endTurn(g, ev);
  }
  if (!canLight(g, it)) return;
  if (!flameNear(g)) {
    const m = matchesCarried(g);
    m.count = (m.count ?? rowOf('matches').count) - 1;
    if (m.count <= 0) removeItem(g, m);
  }
  if (rowOf(it.key).fuse) {
    it.lit = CONFIG.items.dynamite.fuse;
    say(g, TEXT.items.log.fuse, 'plain');
  } else it.lit = true;
  ev.push({ type: 'light' });
  endTurn(g, ev);
}

// Put a light out (rule 79's "put it out"). No turn.
export function putOut(g, it) {
  if (!it?.lit) return;
  delete it.lit;
  say(g, TEXT.items.log.putOut(nameOf(it)), 'plain');
}

// Fill a lamp from a bottle of lamp oil you carry: a fill a bottle's worth (rule 41).
export const oilCarried = (g) => g.items.find((it) => it.key === 'lampOil' && (it.fills ?? rowOf('lampOil').fills) > 0) ?? null;
export const canFill = (g, it) => !!lightRow(it?.key)?.fuel && (it.fuel ?? lightRow(it.key).fuel) < lightRow(it.key).fuel && !!oilCarried(g);
export function fillLamp(g, it, ev) {
  if (!canFill(g, it)) return;
  const oil = oilCarried(g);
  oil.fills = (oil.fills ?? rowOf('lampOil').fills) - 1;
  it.fuel = lightRow(it.key).fuel;
  say(g, TEXT.items.log.filled(nameOf(it)), 'plain');
  for (let k = 0; k < CONFIG.items.oil.fillTurns; k++) if (endTurn(g, ev).died) break;
}

// The light ability: the thing in your hands, lit at a lantern, a flame or with a match.
defineAbility({
  id: 'light',
  color: 'light-yellow', // active intelligence, awareness: the lantern's
  order: 50,
  offered: (g) => canLight(g),
  label: (g) => TEXT.items.ability.light(held(g) ? nameOf(held(g)) : TEXT.items.thing.torch),
  run: (g, ev) => lightIt(g, ev),
});

// ---- burning ----------------------------------------------------------------------------------

// Lit in your hands, a light lights round you; alight on the ground, where it lies.
on('lights', (g, room) => {
  if (!g || !room) return [];
  const out = [];
  if (room === currentRoom(g)) {
    const h = heldLight(g);
    if (h?.lit) out.push({ x: g.x, y: g.y, reach: h.key === 'torch' ? CONFIG.light.torch : lightRow(h.key).reach });
  }
  for (const it of room.loose ?? []) if (it.lit && lightRow(it.key)) out.push({ x: it.x, y: it.y, reach: lightRow(it.key).reach });
  return out;
});

// A light burns a turn: false once it is out.
function burnTurn(it) {
  const L = lightRow(it.key);
  if (L.fuel) it.fuel = (it.fuel ?? L.fuel) - 1;
  else it.burnt = (it.burnt ?? 0) + 1;
  if (burnLeft(it) > 0) return true;
  delete it.lit;
  return false;
}

// Each turn what is lit in your hands burns; a lit thing anywhere else on you goes out.
on('turn.you', (g) => {
  for (const it of g.items) {
    if (!it.lit || !lightRow(it.key)) continue;
    if (atOf(it) !== 'hand') {
      delete it.lit;
      continue;
    }
    if (burnTurn(it)) continue;
    const line = it.key === 'torch' ? TEXT.items.log.torchOut : TEXT.items.log.lightOut(nameOf(it));
    if (canSay(g, line)) say(g, line, 'plain');
  }
}, { order: 30 });

// What burns on the ground of the level you are on burns too; in water it goes out.
on('turn.world', (g) => {
  for (const room of g.level.rooms) {
    for (const it of room.loose ?? []) {
      if (!it.lit || !lightRow(it.key)) continue;
      if (wetAt(room, it.x, it.y)) delete it.lit;
      else burnTurn(it);
    }
  }
});

// Reading needs a light that stands by itself and lights your square (rule 57: part 02's reading):
// a wall lantern, glowing grass, a candle or a lamp put down lit. True if one reaches you.
export function standingLight(g) {
  const room = currentRoom(g);
  const reachOf = (s) => Math.hypot(s.x - g.x, s.y - g.y) <= s.reach;
  if ((room.lanterns ?? []).some((l) => l.lit !== false && reachOf({ ...l, reach: CONFIG.light.lantern }))) return true;
  return (room.loose ?? []).some((it) => it.lit && lightRow(it.key) && reachOf({ x: it.x, y: it.y, reach: lightRow(it.key).reach }));
}
