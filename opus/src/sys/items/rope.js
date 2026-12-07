// The rope as a thing (part 07 rules 33 to 36): its length, its wear by climbs, cutting and tying
// two pieces into one, and the hook. Tying it at the hole, climbing down it and up it are
// core/ways.js's; this system wears it as it is climbed and makes it part.
//
// Length: a rope is 6 yards (built), two to a square. A blade (any, now) cuts a whole one once into
// two pieces of 3 yards (December 3: "you can use the dagger or sword to cut off a piece of rope.
// then you can use it twice"), each with the climbs the whole had left; two pieces tie into one of
// 6 yards, as good as the worse.
//
// Wear: a new rope bears 8 climbs; one person going up or down once is a climb. Its condition is
// how many it has left: 8 to 6 good, 5 to 3 fair, 2 or 1 poor, 0 broken. In poor condition, each
// climb it parts under you one time in four, and broken it parts at once: you fall as from a jump
// (the `fell` hooks, body's) and the rope lies broken where you land. How many climbs are left is
// never shown (rule 6). A rope ladder wears the same way, of 16.
//
// The hook (rule 36): carrying a hook and a rope, under a hole in the ceiling with nothing hanging
// in it, you can throw the rope up: 2 turns a try, it catches one time in two. Then it hangs, and
// is climbed as any rope; at the top, the rope and the hook come back into your hands.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { defineAbility, on, ask } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, setTerrain, terrainKind } from '../../core/world.js';
import { levelAt, holeBelow, ropeReaches } from '../../core/ways.js';
import { canCarry, gain, hasTag, removeItem, ropeCarried, placeOn, placeFor, held, sizeOf } from './carry.js';
import { gone, LAST } from './condition.js';
import { layDown } from './ground.js';

const R = () => CONFIG.items.rope;

// ---- length -----------------------------------------------------------------------------------

// How long a rope is, in yards: a whole one, or a piece cut from it.
export const yardsOf = (it) => it?.yards ?? R().yards;

// A blade you carry, to cut with (rule 25: any blade cuts rope, cloth and line), or null.
export const bladeCarried = (g) => g.items.find((b) => hasTag(b.key, 'blade') && !gone(b)) ?? null;
export const canCut = (g, it) => it?.key === 'rope' && it.yards == null && !gone(it) && !!bladeCarried(g);

export function cutRope(g, i, ev) {
  const rope = g.items[i];
  if (!canCut(g, rope)) return;
  const half = R().yards / 2;
  rope.yards = half;
  const piece = { key: 'rope', yards: half, ...(rope.ruin && { ruin: rope.ruin }), ...(rope.climbs != null && { climbs: rope.climbs }) };
  g.event = null;
  if (canCarry(g, 'rope')) gain(g, piece, TEXT.items.log.cut);
  else {
    layDown(currentRoom(g), piece, g.x, g.y);
    say(g, TEXT.items.log.cut, 'plain');
  }
  endTurn(g, ev);
}

// Two pieces you carry tied into one whole rope, as good as the worse of them.
const pieceOther = (g, it) => g.items.find((o) => o !== it && o.key === 'rope' && o.yards != null && o.yards < R().yards && !gone(o)) ?? null;
export const canJoin = (g, it) => it?.key === 'rope' && it.yards != null && it.yards < R().yards && !gone(it) && !!pieceOther(g, it);
export function joinRope(g, i, ev) {
  const rope = g.items[i];
  if (!canJoin(g, rope)) return;
  const other = pieceOther(g, rope);
  const climbs = Math.min(climbsOf(rope), climbsOf(other));
  removeItem(g, other);
  rope.yards = Math.min(R().yards, rope.yards + other.yards);
  if (rope.yards >= R().yards) delete rope.yards;
  setClimbs(rope, climbs);
  g.event = null;
  say(g, TEXT.items.log.joined, 'plain');
  endTurn(g, ev);
}

// ---- wear by climbs ---------------------------------------------------------------------------

// How many climbs a rope (or a rope ladder) bears new, and its condition by the climbs it has left.
export const climbsTop = (it) => (it?.key === 'ropeLadder' ? R().ladderClimbs : R().climbs);
const scale = (it) => climbsTop(it) / R().climbs;
export function ruinOfClimbs(it, n) {
  const [good, fair, poor] = R().bands.map((b) => b * scale(it));
  return n >= good ? 0 : n >= fair ? 1 : n >= poor ? 2 : LAST;
}
// The climbs a rope has left: its own count, or the most its condition allows.
export function climbsOf(it) {
  if (it?.climbs != null) return it.climbs;
  const [good, fair, poor] = R().bands.map((b) => b * scale(it));
  return [climbsTop(it), good - 1, fair - 1, 0][Math.min(LAST, it?.ruin ?? 0)] ?? Math.round(poor);
}
export function setClimbs(it, n) {
  it.climbs = Math.max(0, n);
  const ruin = ruinOfClimbs(it, it.climbs);
  if (ruin) it.ruin = ruin;
  else delete it.ruin;
}
// Will this climb part it? Broken, at once; poor, one time in four.
export function parts(g, it) {
  const ruin = it.ruin ?? 0;
  if (ruin >= LAST || climbsOf(it) <= 0) return true;
  return ruin >= 2 && float(rngOf(g, 'items.rope')) < R().parts;
}
// One climb off a rope; returns it.
export function useClimb(it) {
  setClimbs(it, climbsOf(it) - 1);
  return it;
}

// What a hole's hanging rope is as a thing (its record on the hole, `tiedTo`), or null: a root
// hangs but is no rope.
const hangingRope = (hole) => (hole?.rope === 'down' && hole.tiedTo && !hole.tiedTo.fixed ? hole.tiedTo : null);

// A rope hanging from `hole` (in `room` of the level above) comes down: the square under it has its
// ground back, and leads nowhere. Returns the rope as a thing, or null.
export function unhang(g, room, hole) {
  const rope = hangingRope(hole);
  if (!rope) return null;
  const b = holeBelow(g, hole);
  hole.rope = null;
  hole.tiedTo = null;
  if (b) {
    setTerrain(b.room, b.i, hole.under ?? 'floor');
    b.room.ropeUp = null;
  }
  const { what, x, y, fixed, hook, ...rest } = rope;
  return { thing: { key: 'rope', ...rest }, hook: hook ?? null };
}

// The rope parts under you: you fall as from a jump, and it lies broken where you are.
export function fallFrom(g, ev) {
  const hurt = ask('fell', g, ev).filter((l) => typeof l === 'string');
  makeRoom(g, TEXT.items.log.ropeParts);
  say(g, TEXT.items.log.ropeParts, 'bad');
  for (const l of hurt) {
    makeRoom(g, l);
    say(g, l, 'bad');
  }
  ev.push({ type: 'ropeParts' });
}
export function lieBroken(g, thing) {
  thing.ruin = LAST;
  thing.climbs = 0;
  layDown(currentRoom(g), thing, g.x, g.y);
}

// Climbing down: the rope that hangs there, or the one you carry. A climb off it, or it parts and
// you fall the rest of the way. (Asked as you leave the level; the fall lands as you arrive.)
on('leaveLevel', (g, level, how) => {
  const S = (g.sys.items ??= {});
  S.parting = null;
  if (how !== 'ropeDown') return;
  const room = currentRoom(g);
  const hole = room.hole;
  const hanging = hangingRope(hole);
  const rope = hanging ?? ropeCarried(g);
  if (!rope) return;
  if (parts(g, rope)) S.parting = { hanging: !!hanging, room, hole, rope };
  else useClimb(rope);
});
on('enterLevel', (g, level, how, ev) => {
  const S = g.sys.items ?? {};
  if (how !== 'ropeDown' || !S.parting) return;
  const { hanging, room, hole, rope } = S.parting;
  S.parting = null;
  if (hanging) {
    const down = unhang(g, room, hole);
    if (down) lieBroken(g, down.thing);
  } else {
    rope.ruin = LAST;
    rope.climbs = 0;
  }
  fallFrom(g, ev);
}, { order: 20 }); // after what lies there is picked up (ground.js): the broken rope stays down

// Climbing up the rope from below: it may part before you are off the ground (the `refuse` hooks:
// after body's, which says you are too spent).
on('refuse', (g, what) => {
  if (what !== 'climbUp') return null;
  const up = currentRoom(g).ropeUp;
  const above = up ? levelAt(g, up.depth)?.places[up.room] : null;
  const rope = hangingRope(above?.hole);
  if (!rope || !parts(g, rope)) return null;
  const down = unhang(g, above, above.hole);
  if (down) lieBroken(g, down.thing);
  const ev = [];
  const hurt = ask('fell', g, ev).filter((l) => typeof l === 'string');
  if (!hurt.length) return TEXT.items.log.ropeParts;
  say(g, TEXT.items.log.ropeParts, 'bad');
  for (const l of hurt.slice(0, -1)) if (canSay(g, l)) say(g, l, 'bad');
  return hurt.at(-1);
}, { order: 10 });
// A climb up or down takes both hands (part 01): with a thing of some size in them (a dagger, a
// torch, a spear), no climb. A small thing stays closed in a fist, and a rope goes coiled over a
// shoulder (the one you climb down with, or a spare). Claude's reading. Asked first, before a rope
// may part (review fixes).
on('refuse', (g, what) => {
  if (what !== 'climbUp' && what !== 'climbDown') return null;
  const h = held(g);
  if (!h || h.key === 'rope' || ['tiny', 'small'].includes(sizeOf(h.key))) return null;
  return TEXT.items.log.handsFull;
}, { order: -20 });

// Up it: a climb off it. At the top of a rope a hook caught, the rope and the hook come back into
// your hands (rule 36).
on('leaveLevel', (g, level, how) => {
  if (how !== 'rope') return;
  const up = currentRoom(g).ropeUp;
  const above = up ? levelAt(g, up.depth)?.places[up.room] : null;
  const rope = hangingRope(above?.hole);
  if (rope) useClimb(rope);
});
on('enterLevel', (g, level, how) => {
  if (how !== 'rope') return;
  const room = currentRoom(g);
  if (room.hole?.tiedTo?.what !== 'hook') return;
  const down = unhang(g, room, room.hole);
  if (!down) return;
  gain(g, down.thing, TEXT.log.pullUp);
  if (down.hook) placeOn(g, down.hook, placeFor(g, 'hook') ?? 'kept');
}, { order: 20 });

// Core ties a rope at a hole and takes it back with only its length and its first wear (core/ways.js,
// frozen): a rope keeps its climbs, its wear and its hook across the two, by what it was before the
// action.
on('beforeAct', (g) => {
  const room = g.level?.places?.[g.room];
  return { hole: room?.hole ?? null, tied: room?.hole?.tiedTo ?? null, ropes: g.items.filter((r) => r.key === 'rope') };
}, { id: 'items.rope' });
on('afterAct', (g, a, ev, before) => {
  const b = before?.['items.rope'];
  if (!b?.hole) return;
  const hole = b.hole;
  if (hole.tiedTo && hole.tiedTo !== b.tied && !hole.tiedTo.fixed) {
    const went = b.ropes.find((r) => !g.items.includes(r));
    if (went) {
      if (went.ruin) hole.tiedTo.ruin = went.ruin;
      if (went.climbs != null) hole.tiedTo.climbs = went.climbs;
    }
  }
  if (b.tied && hole.tiedTo !== b.tied && !b.tied.fixed) {
    const got = g.items.find((r) => r.key === 'rope' && !b.ropes.includes(r));
    if (got && b.tied.climbs != null) setClimbs(got, b.tied.climbs);
    if (got && b.tied.hook) placeOn(g, b.tied.hook, placeFor(g, 'hook') ?? 'kept');
  }
}, { order: -20 });

// ---- the hook ---------------------------------------------------------------------------------

// The hole in the ceiling over your square, with nothing hanging in it: { room, hole }, or null.
export function holeOverhead(g) {
  const room = levelAt(g, g.depth - 1)?.places[g.room];
  const hole = room?.hole;
  if (!hole || hole.rope || hole.ladder) return null;
  const { size, idx } = terrainGrid(room.t);
  const over = room.t[idx(g.x, g.y)];
  // a shut hatch over you: nothing passes it (review fixes)
  if (over === 'hatch') return null;
  if (hole.abyss) {
    // the abyss's one record goes to the square over you (as walking into it does), and you come
    // out on its ledge nearest that square, not into the abyss (review fixes: its record had no
    // way out at its middle)
    if (over !== 'abyss') return null;
    let out = null;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const t = room.t[idx(x, y)];
      if (t === 'abyss' || !walkable(t)) continue;
      const d = Math.max(Math.abs(x - g.x), Math.abs(y - g.y)) * 10 + Math.abs(x - g.x) + Math.abs(y - g.y);
      if (!out || d < out.d) out = { x, y, d };
    }
    if (!out) return null;
    return { room, hole, at: { x: g.x, y: g.y }, out: { x: out.x, y: out.y } };
  }
  if (hole.x !== g.x || hole.y !== g.y) return null;
  return { room, hole, at: { x: hole.x, y: hole.y }, out: hole.out };
}
// The hole over you made the one a rope or ladder goes up: the abyss's record moved over you.
export function takeOverhead({ hole, at, out }) {
  if (hole.abyss) Object.assign(hole, { x: at.x, y: at.y, below: { ...hole.below, x: at.x, y: at.y }, out });
  return hole;
}
// A square you could come out onto: the terrain's own walk (bumps and passages are not ledges).
const walkable = (t) => {
  const k = terrainKind(t);
  return !!k?.walk && !k.bump && !k.passage;
};
const hookCarried = (g) => g.items.find((it) => it.key === 'hook') ?? null;
const canThrowUp = (g) => {
  const over = holeOverhead(g);
  return !!hookCarried(g) && !!ropeCarried(g) && !gone(ropeCarried(g)) && !!over && !!over.out && ropeReaches(over.hole, ropeCarried(g));
};

function throwUp(g, ev) {
  if (!canThrowUp(g)) return;
  const C = CONFIG.items.hook;
  for (let k = 0; k < C.turns - 1; k++) if (endTurn(g, ev).died) return;
  if (float(rngOf(g, 'items.hook')) >= C.catches) {
    say(g, TEXT.items.log.fallsBack, 'plain');
    return endTurn(g, ev);
  }
  const { room, hole, at, out } = holeOverhead(g);
  const rope = ropeCarried(g);
  const hook = hookCarried(g);
  const strip = ({ at: _at, inHand, lit, ...rest }) => rest;
  const { key, ...ropeRest } = strip(rope);
  const here = currentRoom(g);
  const { idx } = terrainGrid(here.t);
  takeOverhead({ hole, at, out });
  hole.rope = 'down';
  hole.tiedTo = { what: 'hook', x: hole.x, y: hole.y, hook: strip(hook), ...ropeRest };
  hole.under = here.t[idx(g.x, g.y)];
  setTerrain(here, idx(g.x, g.y), 'rope');
  here.ropeUp = { depth: g.depth - 1, room: room.id, x: out.x, y: out.y };
  // only once the rope hangs are they gone from you
  removeItem(g, rope);
  removeItem(g, hook);
  say(g, TEXT.items.log.catches, 'good');
  endTurn(g, ev);
}
defineAbility({
  id: 'throwUp',
  color: 'light-green', // nature toward the sky: reaching up, as the climb
  order: 41,
  offered: (g) => canThrowUp(g),
  label: () => TEXT.items.ability.throwUp,
  run: (g, ev) => throwUp(g, ev),
});
