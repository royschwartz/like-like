// Keys and locks (part 07 rule 65; join ruling 31).
//
// The golden door and its golden key (built): walking into the door with the key opens it (and
// that takes the turn); without it, nothing but a line. The door stands in the passage between two
// rooms (level 1's tower and worm ground), drawn in both: opened, it is a gap in both, and the
// passage between them is open.
//
// Other locks (opus-levels: level 3's kitchen chest, level 5's workshop chest, level 7's bed behind
// a door, level 8's sealed cavern, level 9's kitchen): a level file locks a chest or a closet, or a
// door in a passage, with `{ lock: [x, y], key: 'name' }`, and lays the key that opens it
// (`{ thing: 'steelKey', at: [x, y], opens: 'name' }`). A locked door's gap is terrain `lockedDoor`
// in both rooms (from the moment the game begins; a picture keeps its `d`), which nothing passes.
// Walking into a locked thing: with its key, it opens in a turn; with a crowbar you may force it (5
// turns, 2 energy, loudly); with an axe or a sledgehammer break it open (10 turns, loudly, and glass
// inside breaks one time in four); with none, a line. A key opens one lock, and stays yours.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { float } from '../../rng.js';
import { defineBump, definePage, definePlacer, defineRun, defineTerrain, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { setTerrain, DIRS, OPP, ringSide, currentRoom, fxAt, noise } from '../../core/world.js';
import { readout, one } from '../../core/observe.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { energyOf, spend } from '../body/api.js';
import { everything, hasItem, hasTag, rowOf } from './carry.js';
import { gone, LAST } from './condition.js';
import { wearByUse } from './weapons.js';

// ---- the golden door --------------------------------------------------------------------------

defineBump('golddoor', (g, room, x, y, ev) => {
  if (!hasItem(g, 'key')) return say(g, TEXT.items.log.golddoorLocked, 'plain');
  const { idx, size, doors } = terrainGrid(room.t);
  setTerrain(room, idx(x, y), 'opendoor');
  // the other side of it, in the room beyond
  const side = ringSide(x, y, size);
  const other = DIRS.includes(side) && room.nb?.[side] != null ? g.level.places[room.nb[side]] : null;
  if (other) {
    const [ox, oy] = doors[OPP[side]];
    if (other.t[idx(ox, oy)] === 'golddoor') setTerrain(other, idx(ox, oy), 'opendoor');
  }
  if (room.pass?.[side]) room.pass[side].kind = 'open';
  say(g, TEXT.items.log.golddoorOpens, 'good');
  ev.push({ type: 'unlock', x, y });
  endTurn(g, ev);
});

// ---- locks ------------------------------------------------------------------------------------

// A locked door in a gap: shut to everything, walked into; drawn as a door (drawing 34), white.
defineTerrain('lockedDoor', {
  walk: true, sight: false, corner: true, solid: true, lie: false, fly: false, bump: true, creature: false,
  glyph: { char: '+', drawing: 34, color: 'white' },
  readout: () => one('lockedDoor', readout('readout.lockedDoor', [TEXT.items.lockTitle.door, TEXT.items.state.locked])),
});

// { lock: [x, y], key: 'name' }: the chest or closet on that square, or the door in the gap there.
definePlacer('lock', (level, room, put) => {
  const [x, y] = put.lock;
  const fx = room.fx[y * 7 + x];
  if (fx) {
    fx.locked = put.key;
    return;
  }
  const side = ringSide(x, y);
  if (!side || !room.pass?.[side]) throw new Error(`level ${level.depth}: no chest, closet or passage to lock at ${put.lock}`);
  room.pass[side].lock = put.key;
});
// Each locked passage's gap is a locked door in both its rooms, as the game begins.
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    const { idx, doors } = terrainGrid(room.t);
    for (const d of DIRS) {
      const pass = room.pass?.[d];
      if (!pass?.lock) continue;
      const i = idx(...doors[d]);
      pass.was ??= room.t[i];
      setTerrain(room, i, 'lockedDoor');
    }
  }
});

// The key you carry that opens lock `id` (in a pocket, a bag, anywhere on you), or null.
export const keyFor = (g, id) => everything(g).find((it) => it.key === 'steelKey' && it.opens === id) ?? null;
// The tools you carry to force a lock, or break it open.
const forcer = (g) => g.items.find((it) => rowOf(it.key)?.work?.includes('force') && !gone(it)) ?? null;
const smasher = (g) => g.items.find((it) => hasTag(it.key, 'smash') && !gone(it)) ?? null;

// The lock a page is about: { fx } or { room, side }.
function lockOf(g, e) {
  const room = currentRoom(g);
  if (e.lock.fx) {
    const fx = fxAt(room, e.lock.x, e.lock.y);
    return fx?.locked ? { id: fx.locked, fx } : null;
  }
  const pass = room.pass?.[e.lock.side];
  return pass?.lock ? { id: pass.lock, pass, room, side: e.lock.side } : null;
}

// Walking into a locked thing: its page, with what you have to open it; with nothing, a line.
export function meetLock(g, ev, lock, title) {
  const page = { id: 'locked', title, lock, passages: paragraphs([TEXT.items.state.locked]) };
  const probe = { ...page };
  const ways = lockChoices(g, probe);
  if (!ways.length) return say(g, TEXT.items.log.locked, 'plain');
  openEvent(g, page, ev);
}
function lockChoices(g, e) {
  const L = lockOf(g, e);
  if (!L) return [];
  const I = TEXT.items.item;
  const out = [];
  if (keyFor(g, L.id)) out.push({ label: I.unlock, kind: 'action', run: 'unlock' });
  if (forcer(g)) out.push({ label: I.force, kind: 'action', run: 'forceLock' });
  if (smasher(g)) out.push({ label: I.smash, kind: 'action', run: 'smashLock' });
  return out;
}
definePage('locked', { options: lockChoices });

defineBump('lockedDoor', (g, room, x, y, ev) => {
  const side = ringSide(x, y, terrainGrid(room.t).size);
  meetLock(g, ev, { side }, TEXT.items.lockTitle.door);
});

// Open it: the door a gap in both its rooms again, the passage open; the chest or closet unlocked.
function open(g, L) {
  if (L.fx) {
    L.fx.locked = null;
    return;
  }
  const { pass, room, side } = L;
  const { idx, doors } = terrainGrid(room.t);
  setTerrain(room, idx(...doors[side]), pass.was ?? 'door');
  const other = room.nb?.[side] != null ? g.level.places[room.nb[side]] : null;
  if (other) setTerrain(other, idx(...doors[OPP[side]]), pass.was ?? 'door');
  pass.lock = null;
}
const work = (g, ev, turns) => {
  for (let k = 0; k < turns; k++) if (endTurn(g, ev).died) return false;
  return true;
};
defineRun('unlock', (g, e, o, ev) => {
  const L = lockOf(g, e);
  if (!L || !keyFor(g, L.id)) return;
  g.event = null;
  open(g, L);
  say(g, TEXT.items.log.unlocked, 'good');
  ev.push({ type: 'unlock' });
  endTurn(g, ev);
});
defineRun('forceLock', (g, e, o, ev) => {
  const L = lockOf(g, e);
  const bar = forcer(g);
  if (!L || !bar) return;
  g.event = null;
  const O = CONFIG.items.open;
  if (energyOf(g, g) < O.forceEnergy) return say(g, TEXT.items.log.spent, 'plain');
  spend(g, g, O.forceEnergy, 'force');
  noise(g, { room: g.room, x: g.x, y: g.y, loud: O.loud }, ev);
  if (!work(g, ev, O.force)) return;
  open(g, L);
  wearByUse(g, bar);
  say(g, TEXT.items.log.forced, 'good');
});
defineRun('smashLock', (g, e, o, ev) => {
  const L = lockOf(g, e);
  const tool = smasher(g);
  if (!L || !tool) return;
  g.event = null;
  const O = CONFIG.items.open;
  noise(g, { room: g.room, x: g.x, y: g.y, loud: O.loud }, ev);
  if (!work(g, ev, O.smash)) return;
  open(g, L);
  // what is glass inside a chest or closet breaks one time in four
  for (const it of L.fx?.items ?? []) if (rowOf(it.key)?.glass && float(rngOf(g, 'items.smash')) < O.smashGlass) it.ruin = LAST;
  wearByUse(g, tool);
  say(g, TEXT.items.log.smashed, 'good');
});
