// The ways between levels (ARCHITECTURE.md 2.11): the hole and the rope, the stairs, and moving
// from one level to another. F2 rewrites it for the handmade levels.
//
// The hole and the rope (November 28): "create a hole in the room as well. there will also be a
// rope in the hole and you have the option to tie it to something in the room and slink it down
// the hole, so you can get back up. or you can take the rope with you." Since December 3 the rope
// is tied only where it can be used, at the hole ("you should have the option to tie the rope
// when you go to the hole, should not be specified what you tied it to"), and it goes down at
// once: "if you tie the rope it should automatically slink, pressing rope near hole takes the
// rope back". At the hole, carrying a rope, with something secure no farther from it than a rope
// reaches (the bed; the chest and the closet move, so they are not), "> secure the rope and let
// it down" ties it there and it hangs into the room below, where you can climb it back up. The
// hole's page lists it, and pressing it takes it back, untied, into your hands. "> climb down"
// goes down the rope that hangs there; or, with a rope you carry and haven't tied, takes it down
// with you, and nothing hangs there after. Seen from below, a hole is the rope through a ring
// while a rope hangs from it, and a solid hole once you have come down it without one.

import { CONFIG } from '../config.js';
import { TEXT } from '../text.js';
import { terrainGrid } from '../grid.js';
import { chebyshev } from '../path.js';
import { makeLevel } from '../gen.js';
import { defineAbility, defineBump, definePage, defineRun, emit, on } from './hooks.js';
import { currentRoom, setTerrain, OPP, STEP } from './world.js';
import { say, sayDescend } from './log.js';
import { see } from './sight.js';
import { openEvent } from './pages.js';
import { readout, one } from './observe.js';
import { ropeCarried, canCarry, gain, removeItem } from '../sys/items/api.js';

// ---- levels ------------------------------------------------------------------------------------

// A floor kept as you left it, or the one you are on.
export const levelAt = (g, depth) => (depth === g.depth ? g.level : g.floors[depth]);

// To (room, x, y) on floor `depth`, the floor you leave kept as it is. Whatever stands on the
// square makes way (the `placed` hooks).
export function goToFloor(g, depth, room, x, y) {
  if (depth !== g.depth) {
    g.floors[g.depth] = g.level;
    g.level = g.floors[depth];
    g.depth = depth;
  }
  g.room = room;
  [g.x, g.y] = [x, y];
  emit('placed', g);
  g.menu = null;
  g.inv = null;
  g.going = null;
  g.aiming = null;
}

// Down the stairs: each floor is kept as you left it, so you can go back up and down again
// (decision 257). The stairs up below are on the other side of the screen from these, in the
// same row or column, so you come out going the way you went in (decision 340).
export function descend(g, ev) {
  let up = null;
  const s = g.level.stairs;
  if (s?.side) {
    const edge = terrainGrid(g.level.rooms[s.room].t).size - 1;
    const across = s.side === 'e' || s.side === 'w';
    up = { x: across ? edge - s.x : s.x, y: across ? s.y : edge - s.y, side: OPP[s.side] };
  }
  g.floors[g.depth] = g.level;
  g.depth++;
  g.level = g.floors[g.depth] || makeLevel(g.rng, g.depth, up);
  const e = g.level.entrance;
  g.room = e.room;
  g.x = e.x;
  g.y = e.y;
  emit('placed', g);
  g.menu = null;
  g.inv = null;
  g.going = null;
  sayDescend(g);
  ev.push({ type: 'descend' });
  g.turn++; // nothing acts this turn
  emit('enterLevel', g, g.level, 'stairs', ev);
  see(g);
}

// Up the stairs you came down: back to the floor above as you left it, just inside its stairs
// down (decision 257).
export function ascend(g, ev) {
  const above = g.floors[g.depth - 1];
  if (!above) return;
  g.floors[g.depth] = g.level;
  g.depth--;
  g.level = above;
  const s = above.stairs;
  g.room = s.room;
  g.x = s.x - STEP[s.side][0];
  g.y = s.y - STEP[s.side][1];
  emit('placed', g);
  g.menu = null;
  g.inv = null;
  g.going = null;
  say(g, TEXT.log.ascend, 'story');
  ev.push({ type: 'ascend' });
  g.turn++; // nothing acts this turn
  emit('enterLevel', g, g.level, 'stairs', ev);
  see(g);
}

// Stairs in the wall (decisions 251, 257) are walked into, as a gap is: down or back up. Only a
// straight step reaches them.
defineBump('stairs', (g, room, x, y, ev, [dx, dy]) => {
  if (dx && dy) return;
  descend(g, ev);
});
defineBump('upstairs', (g, room, x, y, ev, [dx, dy]) => {
  if (dx && dy) return;
  ascend(g, ev);
});
defineAbility({
  id: 'stairs',
  color: 'deep-blue', // open to the earth: the way down
  order: 10,
  context: true,
  offered: (g) => currentRoom(g).t[terrainGrid(currentRoom(g).t).idx(g.x, g.y)] === 'stairs',
  label: () => TEXT.context.stairs,
  run: (g, ev) => descend(g, ev),
});

// ---- the hole ----------------------------------------------------------------------------------

// The square under the hole, on the floor below, and its room.
export function holeBelow(g, hole) {
  const level = levelAt(g, hole.below.depth);
  const room = level?.rooms[hole.below.room];
  return room ? { level, room, i: terrainGrid(room.t).idx(hole.below.x, hole.below.y) } : null;
}

// The rope down the hole, or up out of it: the square below has the rope, or is floor again, and
// knows where it leads up to.
function ropeDown(g, room, down) {
  const hole = room.hole;
  hole.rope = down ? 'down' : null;
  const b = holeBelow(g, hole);
  if (!b) return;
  setTerrain(b.room, b.i, down ? 'rope' : 'floor');
  b.room.ropeUp = down ? { depth: g.depth, room: room.id, x: hole.out.x, y: hole.out.y } : null;
}

// What a rope can be tied to, and whether it holds: the bed does; the chest and the closet,
// which move, do not.
const TIES = { bed: true, chest: false, closet: false };

// What secure thing in this room a rope could be tied to at the hole: the nearest no farther from
// it than a rope reaches, or null.
function secureNearHole(g) {
  const room = currentRoom(g);
  const hole = room.hole;
  if (!hole) return null;
  const { size, idx } = terrainGrid(room.t);
  let best = null;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const what = room.t[idx(x, y)];
    const d = chebyshev(x, y, hole.x, hole.y);
    if (TIES[what] && d <= CONFIG.items.rope.length && (!best || d < best.d)) best = { what, x, y, d };
  }
  return best;
}

// Can you tie a rope at the hole now? One carried, the hole empty, something secure in reach.
const canTieAtHole = (g) => !!ropeCarried(g) && !currentRoom(g).hole?.rope && !!secureNearHole(g);

// At the hole, the rope carried: tied to what is secure and in reach, and down the hole at once.
// The page and the log never say what it is tied to.
function tieAtHole(g) {
  if (!canTieAtHole(g)) return;
  const room = currentRoom(g);
  const { what, x, y } = secureNearHole(g);
  const rope = ropeCarried(g);
  removeItem(g, rope);
  room.hole.tiedTo = { what, x, y, ...(rope.yards != null && { yards: rope.yards }) };
  ropeDown(g, room, true);
  say(g, TEXT.log.tiedAtHole, 'plain');
}

// On the hole's page, the rope down it, pressed: up, untied, and into your hands.
function takeRope(g) {
  const room = currentRoom(g);
  const hole = room.hole;
  if (hole.rope !== 'down') return;
  if (!canCarry(g, 'rope')) return say(g, TEXT.items.log.handsFull, 'plain');
  const yards = hole.tiedTo?.yards;
  hole.tiedTo = null;
  ropeDown(g, room, false);
  gain(g, { key: 'rope', ...(yards != null && { yards }) }, TEXT.log.pullUp);
}

// The rope as a way down the hole you are at: the rope down it, or one you carry. null with
// neither.
function ropeWay(g) {
  const hole = currentRoom(g).hole;
  if (!hole) return null;
  if (hole.rope === 'down') return { kind: 'down' };
  if (ropeCarried(g)) return { kind: 'carried' };
  return null;
}

// Down the hole: you land on the square under it, as down stairs, and nothing acts. Down a rope
// (`byRope`), you are never hurt (the `fell` hooks are for a fall). The room below knows the hole
// over it from now on.
export function jumpDown(g, ev, byRope = false) {
  const room = currentRoom(g);
  const { below } = room.hole;
  if (!levelAt(g, below.depth)) return;
  goToFloor(g, below.depth, below.room, below.x, below.y);
  const under = currentRoom(g);
  (under.holesAbove ??= []).some((h) => h.x === below.x && h.y === below.y) || under.holesAbove.push({ x: below.x, y: below.y });
  sayDescend(g);
  if (!byRope) emit('fell', g, ev);
  ev.push({ type: 'descend', by: 'hole' });
  g.turn++;
  emit('enterLevel', g, g.level, byRope ? 'ropeDown' : 'hole', ev);
  see(g);
}

// "climb down" (December 3: "replace jump down the hole with climb down"): down the rope that
// hangs there, which stays; or with the rope you carry, untied, which goes with you. Never hurt.
function climbDown(g, ev) {
  if (!ropeWay(g)) return;
  jumpDown(g, ev, true);
}

// Up the rope, out beside the hole.
export function climbRope(g, ev) {
  const up = currentRoom(g).ropeUp;
  if (!up || !levelAt(g, up.depth)) return;
  goToFloor(g, up.depth, up.room, up.x, up.y);
  say(g, TEXT.log.ascend, 'story');
  ev.push({ type: 'ascend', by: 'rope' });
  g.turn++;
  emit('enterLevel', g, g.level, 'rope', ev);
  see(g);
}

// Is square i of this room under a hole you have come down, with no rope down it now?
export const holeAboveAt = (room, i) => room.t[i] !== 'rope' && !!room.holesAbove?.some((h) => terrainGrid(room.t).idx(h.x, h.y) === i);

export function openHole(g, ev) {
  openEvent(g, { id: 'hole', title: TEXT.readout.who.hole, passages: [] }, ev);
}
defineBump('hole', (g, room, x, y, ev) => openHole(g, ev)); // its page, no turn

definePage('hole', {
  fright: CONFIG.body.mood.pages.hole,
  options: (g) => {
    const list = [];
    const hole = currentRoom(g).hole;
    if (!hole) return list;
    // the rope down it: a thing to take back, not a choice ("pressing rope near hole takes the
    // rope back", December 3)
    if (hole.rope === 'down') list.push({ label: TEXT.readout.who.rope, kind: 'item', run: 'takeRope' });
    // carrying one, with something secure in reach: tie it, not saying to what (December 3)
    if (canTieAtHole(g)) list.push({ label: TEXT.hole.tie, kind: 'action', run: 'tieHole' });
    // with a rope, you climb down in place of jumping (December 3)
    list.push(ropeWay(g) ? { label: TEXT.hole.climb, kind: 'action', run: 'climbHole' } : { label: TEXT.hole.jump, kind: 'action', run: 'jumpHole' });
    return list;
  },
});
defineRun('takeRope', (g) => takeRope(g));
defineRun('tieHole', (g) => tieAtHole(g));
defineRun('jumpHole', (g, e, o, ev) => {
  g.event = null;
  jumpDown(g, ev);
});
defineRun('climbHole', (g, e, o, ev) => {
  g.event = null;
  climbDown(g, ev);
});

// On the rope down from a hole: up it ("so you can get back up").
defineAbility({
  id: 'climb',
  color: 'light-green', // nature toward the sky: reaching up
  order: 40,
  offered: (g) => {
    const room = currentRoom(g);
    return room.t[terrainGrid(room.t).idx(g.x, g.y)] === 'rope' && !!room.ropeUp;
  },
  label: () => TEXT.context.climb,
  run: (g, ev) => climbRope(g, ev),
});

// A hole in the ceiling, come down without a rope: "hole" (December 3).
on('readout', (g, room, i) => (holeAboveAt(room, i) ? one('hole', readout('readout.hole', [TEXT.readout.who.hole])) : null));

// The hole drawn with its rope in it, and the hole overhead.
on('cell', (g, room, i, cell) => {
  if (room.t[i] === 'hole') cell.rope = !!room.hole?.rope;
  if (holeAboveAt(room, i)) cell.holeAbove = true;
});
