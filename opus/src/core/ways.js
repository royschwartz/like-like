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
import { defineAbility, defineBump, definePage, defineRun, emit, ask, first, on } from './hooks.js';
import { currentRoom, setTerrain, STEP } from './world.js';
import { say, sayDescend, descendLine, statusLines, makeRoom } from './log.js';
import { see } from './sight.js';
import { endTurn } from './turn.js';
import { openEvent } from './pages.js';
import { readout, one } from './observe.js';
import { ropeCarried, canCarry, gain, removeItem, yardsOf } from '../sys/items/api.js';

// ---- levels ------------------------------------------------------------------------------------
// Every level is made when the game begins (g.levels); the one you are on is g.level. Levels you
// are not on are frozen: nothing on them moves (as built), and each is as you left it.

export const levelAt = (g, depth) => g.levels?.[depth] ?? null;

// To square (x, y) of place `place` on level `depth`. Whatever stands on the square makes way (the
// `placed` hooks). Nothing else: the caller says the line, takes the turn and emits enterLevel.
export function goToLevel(g, depth, place, x, y) {
  if (depth !== g.depth) {
    g.depth = depth;
    g.level = g.levels[depth];
  }
  g.room = place;
  [g.x, g.y] = [x, y];
  emit('placed', g);
  g.menu = null;
  g.inv = null;
  g.going = null;
  g.aiming = null;
}

// The stairs of a level at a square of a place, going `way` ('down' or 'up'), or null.
export const stairsAt = (level, place, x, y, way) =>
  level?.stairs.find((s) => s.place === place && s.x === x && s.y === y && (!way || s.way === way)) ?? null;

// Where you stand coming out of stairs: the square just inside them.
const inside = (s) => [s.x - STEP[s.side][0], s.y - STEP[s.side][1]];

// Through stairs in the wall, down or up: they pair by place and square, a level apart (the stairs
// down at a square of a place on one level come out of the stairs up at the same place and square
// on the next), and you come out just inside them. Nothing acts this turn.
function takeStairs(g, ev, x, y, way) {
  const depth = g.depth + (way === 'down' ? 1 : -1);
  const to = stairsAt(levelAt(g, depth), g.room, x, y, way === 'down' ? 'up' : 'down');
  if (!to) return;
  emit('leaveLevel', g, g.level, 'stairs', ev);
  goToLevel(g, depth, to.place, ...inside(to));
  if (way === 'down') sayDescend(g);
  else say(g, TEXT.log.ascend, 'story');
  ev.push({ type: way === 'down' ? 'descend' : 'ascend' });
  g.turn++; // nothing acts this turn
  emit('enterLevel', g, g.level, 'stairs', ev);
  see(g);
}
export const descend = (g, ev, x, y) => takeStairs(g, ev, x, y, 'down');
export const ascend = (g, ev, x, y) => takeStairs(g, ev, x, y, 'up');

// Stairs in the wall (decisions 251, 257) are walked into, as a gap is: down or back up. Only a
// straight step reaches them.
defineBump('stairs', (g, room, x, y, ev, [dx, dy]) => {
  if (dx && dy) return;
  descend(g, ev, x, y);
});
defineBump('upstairs', (g, room, x, y, ev, [dx, dy]) => {
  if (dx && dy) return;
  ascend(g, ev, x, y);
});
// Standing on stairs (the archived original's, in the floor; none here now): down them.
defineAbility({
  id: 'stairs',
  color: 'deep-blue', // open to the earth: the way down
  order: 10,
  context: true,
  offered: (g) => currentRoom(g).t[terrainGrid(currentRoom(g).t).idx(g.x, g.y)] === 'stairs',
  label: () => TEXT.context.stairs,
  run: (g, ev) => descend(g, ev, g.x, g.y),
});

// ---- the hole ----------------------------------------------------------------------------------

// The square under the hole, on the level below (the same place and square), and its room.
export function holeBelow(g, hole) {
  const level = levelAt(g, hole.below.depth);
  const room = level?.places[hole.below.room];
  return room ? { level, room, i: terrainGrid(room.t).idx(hole.below.x, hole.below.y) } : null;
}

// The rope down the hole, or up out of it: the square below has the rope, or the ground it had
// again (kept on the hole as `under`: grass stays grass), and knows where it leads up to.
function ropeDown(g, room, down) {
  const hole = room.hole;
  hole.rope = down ? 'down' : null;
  const b = holeBelow(g, hole);
  if (!b) return;
  if (down && b.room.t[b.i] !== 'rope') hole.under = b.room.t[b.i];
  setTerrain(b.room, b.i, down ? 'rope' : hole.under ?? 'floor');
  b.room.ropeUp = down ? { depth: g.depth, room: room.id, x: hole.out.x, y: hole.out.y } : null;
}

// What a rope can be tied to, and whether it holds: the bed does; the chest and the closet,
// which move, do not. Below the top room, a hole with nothing of these in reach is tied at its
// rim (review fixes: the design's ropes left at holes below were never possible; the page never
// says what it is tied to).
const TIES = { bed: true, chest: false, closet: false };

// Is a rope long enough for this hole? The abyss takes 6 yards (opus-levels 2.2; part 07 rule 33).
export const ropeReaches = (hole, rope) => !hole?.abyss || yardsOf(rope) >= CONFIG.items.rope.abyss;

// What secure thing in this room a rope could be tied to at the hole: the nearest no farther from
// it than a rope reaches, or its rim, or null.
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
  if (!best && g.depth > 0) best = { what: 'rim', x: hole.x, y: hole.y, d: 0 };
  return best;
}

// Can you tie a rope at the hole now? One carried and long enough, the hole empty (no rope, no
// ladder), something secure in reach.
const canTieAtHole = (g) => {
  const hole = currentRoom(g).hole;
  const rope = ropeCarried(g);
  return !!rope && !!hole && !hole.rope && !hole.ladder && ropeReaches(hole, rope) && !!secureNearHole(g);
};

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

// On the hole's page, the rope down it, pressed: up, untied, and into your hands, as long or as worn
// as it was. A root that hangs there (the hanged tree's) is no rope to take.
function takeRope(g) {
  const room = currentRoom(g);
  const hole = room.hole;
  if (hole.rope !== 'down' || hole.tiedTo?.fixed) return;
  if (!canCarry(g, 'rope')) return say(g, TEXT.items.log.handsFull, 'plain');
  const { yards, ruin } = hole.tiedTo ?? {};
  hole.tiedTo = null;
  ropeDown(g, room, false);
  gain(g, { key: 'rope', ...(yards != null && { yards }), ...(ruin && { ruin }) }, TEXT.log.pullUp);
}

// The rope as a way down the hole you are at: the rope down it, or one you carry. null with
// neither.
function ropeWay(g) {
  const hole = currentRoom(g).hole;
  if (!hole) return null;
  if (hole.rope === 'down') return { kind: 'down' };
  if (ropeCarried(g) && ropeReaches(hole, ropeCarried(g))) return { kind: 'carried' };
  return null;
}

// Down the hole: you land on the square under it, as down stairs, and nothing acts. Down a rope
// (`byRope`), you are never hurt (the `fell` hooks are for a fall). The room below knows the hole
// over it from now on.
export function jumpDown(g, ev, byRope = false) {
  const room = currentRoom(g);
  const { below } = room.hole;
  if (!levelAt(g, below.depth)?.places[below.room]) return;
  emit('leaveLevel', g, g.level, byRope ? 'ropeDown' : 'hole', ev);
  goToLevel(g, below.depth, below.room, below.x, below.y);
  const under = currentRoom(g);
  (under.holesAbove ??= []).some((h) => h.x === below.x && h.y === below.y) || under.holesAbove.push({ x: below.x, y: below.y });
  // a fall may hurt you (the `fell` hooks answer with what to say of it): what you land in is said
  // with it if the two fit in an action's two lines (with whatever the fall said already, such as
  // what wore), and the hurt alone if not; the hurt always, over what else the fall said
  const hurt = byRope ? [] : ask('fell', g, ev).filter((l) => typeof l === 'string');
  const lines = [descendLine(g), ...hurt].reduce((n, l) => n + statusLines(l), 0);
  if (!hurt.length || g.said + lines <= CONFIG.saysAtMost) sayDescend(g);
  for (const l of hurt) {
    makeRoom(g, l);
    say(g, l, 'bad');
  }
  ev.push({ type: 'descend', by: 'hole' });
  g.turn++;
  emit('enterLevel', g, g.level, byRope ? 'ropeDown' : 'hole', ev);
  see(g);
  // a climb down takes its turns (part 01: about 3), the first the one above (review fixes)
  if (byRope) climbTurns(g, ev, CONFIG.items.rope.downTurns);
}
// The turns a climb takes after its first, as a ladder's do.
function climbTurns(g, ev, n) {
  for (let k = 1; k < n; k++) if (endTurn(g, ev).died || g.over) break;
}

// "climb down" (December 3: "replace jump down the hole with climb down"): down the rope that
// hangs there, which stays; or with the rope you carry, untied, which goes with you. Never hurt.
function climbDown(g, ev) {
  if (!ropeWay(g)) return;
  // hands empty for it (part 01; the `refuse` hooks: items' hands, then anything else)
  const no = first('refuse', g, 'climbDown');
  if (no) return say(g, no, 'plain');
  jumpDown(g, ev, true);
}

// Up the rope, out beside the hole. A body too spent for it says so (the `refuse` hooks), and
// nothing moves.
export function climbRope(g, ev) {
  const up = currentRoom(g).ropeUp;
  if (!up || !levelAt(g, up.depth)) return;
  const no = first('refuse', g, 'climbUp');
  if (no) return say(g, no, 'plain');
  emit('leaveLevel', g, g.level, 'rope', ev);
  goToLevel(g, up.depth, up.room, up.x, up.y);
  say(g, TEXT.log.ascend, 'story');
  ev.push({ type: 'ascend', by: 'rope' });
  g.turn++;
  emit('enterLevel', g, g.level, 'rope', ev);
  see(g);
  climbTurns(g, ev, CONFIG.items.rope.upTurns); // part 01: about 4 (review fixes)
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
    if (hole.rope === 'down' && !hole.tiedTo?.fixed) list.push({ label: TEXT.readout.who.rope, kind: 'item', run: 'takeRope' });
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
