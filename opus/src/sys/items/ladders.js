// Ladders (part 07 rule 37; join rulings 16, 35, 41): a ladder reaches one level. Large, in the
// hands only, heavy (a wooden one burdens you at strength 10). Set up at a hole, from above
// ("lower the ladder", on the hole's page) or from below (standing under the hole, "set up the
// ladder"), in 10 turns and 2 energy; taken down from either end the same ("pull the ladder up" from
// above, "take down the ladder" from below). A climb on it takes 2 turns, never hurts and never
// wears it; up a level costs 1 energy, as a stair does. So a ladder moves down a level by lowering
// it, climbing down and taking it down, and up by setting it up, climbing and pulling it up. Laid
// flat it bridges one square, a hole beside you or what environment marks `bridge` (thorns, a
// channel), in 5 turns. The rope ladder hangs from above only and wears as a rope of 16 climbs.
// Only one of a rope and a ladder at a hole. Anything that climbs may use a ladder left standing
// (part 05: the creatures' to read, `ladderAt`).
//
// A ladder standing at a hole is `hole.ladder` ({ key, ruin, climbs }) on the hole above; the
// square under it, on the level below, is terrain `ladder` (its ground kept as `hole.ladderUnder`).
// A ladder laid across a square is terrain `bridge`, its record in `room.sys.items.bridges[i]`.
// Standing a ladder in a room to reach what is high (join ruling 35) waits for what is high there
// (parts 03 and 04, wave B): `ladderAt` and the ladder's row say what they need.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, addChoices, defineAbility, defineRun, defineTerrain, emit, on } from '../../core/hooks.js';
import { say, sayDescend } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { see } from '../../core/sight.js';
import { currentRoom, setTerrain, around, terrainKind } from '../../core/world.js';
import { readout, one } from '../../core/observe.js';
import { goToLevel, levelAt } from '../../core/ways.js';
import { energyOf, exert, spend } from '../body/api.js';
import { held, nameOf, placeOn, rowOf } from './carry.js';
import { gone } from './condition.js';
import { holeOverhead, takeOverhead, parts, useClimb, fallFrom, lieBroken } from './rope.js';
import { isWater } from './light.js';

const L = () => CONFIG.items.ladder;
const ladderRow = (key) => rowOf(key)?.ladder ?? null;
export const ladderHeld = (g) => {
  const it = held(g);
  return it && ladderRow(it.key) && !gone(it) ? it : null;
};
const glyphOf = (lad) => ({ ...rowOf(lad.key).glyph });

// The foot of a ladder standing up through the hole above: walked on as open ground, held on it
// says "ladder, standing". A ladder laid flat: walked over, "ladder, lying".
const OPENISH = { walk: true, sight: true, corner: false, solid: false, lie: false, fly: true, bump: false, creature: true };
defineTerrain('ladder', {
  ...OPENISH,
  glyph: { char: 'H', drawing: 33, ink: 'wood' },
  readout: () => one('ladder', readout('readout.ladder.standing', [TEXT.items.thing.woodenLadder.split(' ').at(-1), TEXT.items.doing.standing])),
});
defineTerrain('bridge', {
  ...OPENISH,
  glyph: { char: 'H', drawing: 33, turn: 90, ink: 'wood' },
  readout: () => one('bridge', readout('readout.ladder.lying', [TEXT.items.thing.woodenLadder.split(' ').at(-1), TEXT.items.doing.lying])),
});

// ---- at a hole ----------------------------------------------------------------------------------

// The hole of the level above whose ladder stands on your square, or null.
function ladderOverhead(g) {
  const room = levelAt(g, g.depth - 1)?.places[g.room];
  const hole = room?.hole;
  return hole?.ladder && hole.x === g.x && hole.y === g.y ? { room, hole } : null;
}
// A ladder standing at a hole of a room (for the creatures that climb: part 05), or null.
export const ladderAt = (room) => room?.hole?.ladder ?? null;

// The square under a hole, and its room, on the level below: { room, i } or null.
function under(g, hole) {
  const room = levelAt(g, hole.below.depth)?.places[hole.below.room];
  return room ? { room, i: terrainGrid(room.t).idx(hole.below.x, hole.below.y) } : null;
}

// Effort of setting up or taking down: refused with too little energy (part 08's price).
function effort(g) {
  if (energyOf(g, g) < L().setEnergy) {
    say(g, TEXT.items.log.spent, 'plain');
    return false;
  }
  spend(g, g, L().setEnergy, 'ladder');
  return true;
}
const work = (g, ev, turns) => {
  for (let k = 0; k < turns; k++) if (endTurn(g, ev).died) return false;
  return true;
};

// Stand ladder `lad` (a thing, off you) at `hole`: it reaches down to the square below.
function stand(g, hole, lad) {
  const b = under(g, hole);
  if (!b) return false;
  const { at, inHand, lit, ...rest } = lad;
  hole.ladder = rest;
  // only one of a rope and a ladder at a hole: core reads `rope` to offer tying one
  hole.rope = 'ladder';
  hole.ladderUnder = b.room.t[b.i];
  setTerrain(b.room, b.i, 'ladder');
  return true;
}
// Take the ladder off `hole`: the square below has its ground back. The ladder, as a thing.
function unstand(g, hole) {
  const lad = hole.ladder;
  if (!lad) return null;
  const b = under(g, hole);
  if (b) setTerrain(b.room, b.i, hole.ladderUnder ?? 'floor');
  hole.ladder = null;
  hole.ladderUnder = null;
  if (hole.rope === 'ladder') hole.rope = null;
  return lad;
}
const removeHeld = (g, it) => g.items.splice(g.items.indexOf(it), 1);

// On the hole's page: lower the ladder you hold (the hole bare); climb down a ladder standing
// there; pull it up into your hands.
addChoices('hole', (g) => {
  const hole = currentRoom(g).hole;
  if (!hole) return [];
  const I = TEXT.items.item;
  const out = [];
  if (hole.ladder) {
    out.push({ label: I.ladderDown, kind: 'action', run: 'ladderDown' });
    if (!held(g)) out.push({ label: I.raise, kind: 'action', run: 'ladderRaise' });
  } else if (!hole.rope && ladderHeld(g)) out.push({ label: I.lower, kind: 'action', run: 'ladderLower' });
  return out;
}, { order: 10 });

defineRun('ladderLower', (g, e, o, ev) => {
  const hole = currentRoom(g).hole;
  const lad = ladderHeld(g);
  if (!hole || hole.rope || hole.ladder || !lad) return;
  g.event = null;
  if (!effort(g)) return;
  removeHeld(g, lad);
  stand(g, hole, lad);
  say(g, TEXT.items.log.lowered, 'plain');
  work(g, ev, L().setTurns);
});
defineRun('ladderRaise', (g, e, o, ev) => {
  const hole = currentRoom(g).hole;
  if (!hole?.ladder || held(g)) return;
  g.event = null;
  if (!effort(g)) return;
  placeOn(g, unstand(g, hole), 'hand');
  say(g, TEXT.items.log.raised, 'plain');
  work(g, ev, L().setTurns);
});
defineRun('ladderDown', (g, e, o, ev) => {
  g.event = null;
  climbDownLadder(g, ev);
});

// Down the ladder: onto the square under the hole, as down a rope, never hurt; a rope ladder wears
// a climb and may part, as a rope does.
function climbDownLadder(g, ev) {
  const room = currentRoom(g);
  const hole = room.hole;
  if (!hole?.ladder) return;
  const lad = hole.ladder;
  const parted = lad.key === 'ropeLadder' && parts(g, lad);
  if (parted) unstand(g, hole);
  else if (lad.key === 'ropeLadder') useClimb(lad);
  const { below } = hole;
  emit('leaveLevel', g, g.level, 'ladderDown', ev);
  goToLevel(g, below.depth, below.room, below.x, below.y);
  const here = currentRoom(g);
  (here.holesAbove ??= []).some((h) => h.x === below.x && h.y === below.y) || here.holesAbove.push({ x: below.x, y: below.y });
  sayDescend(g);
  ev.push({ type: 'descend', by: 'ladder' });
  g.turn++;
  emit('enterLevel', g, g.level, 'ladderDown', ev);
  see(g);
  if (parted) {
    lieBroken(g, lad);
    return fallFrom(g, ev);
  }
  for (let k = 1; k < L().climbTurns; k++) if (endTurn(g, ev).died) break;
}

// ---- from below -----------------------------------------------------------------------------------

// Up the ladder whose foot you stand on: out beside the hole above. 1 energy, a level up.
function climbUpLadder(g, ev) {
  const over = ladderOverhead(g);
  if (!over) return;
  const { room, hole } = over;
  if (energyOf(g, g) < CONFIG.body.effort.up) return say(g, TEXT.items.log.spent, 'plain');
  const lad = hole.ladder;
  if (lad.key === 'ropeLadder') useClimb(lad);
  emit('leaveLevel', g, g.level, 'ladder', ev);
  goToLevel(g, g.depth - 1, room.id, hole.out.x, hole.out.y);
  say(g, TEXT.log.ascend, 'story');
  exert(g, g, 'up');
  ev.push({ type: 'ascend', by: 'ladder' });
  g.turn++;
  emit('enterLevel', g, g.level, 'ladder', ev);
  see(g);
  for (let k = 1; k < L().climbTurns; k++) if (endTurn(g, ev).died) break;
}
defineAbility({
  id: 'ladderUp',
  color: 'light-green', // reaching up, as the climb
  order: 42,
  offered: (g) => !!ladderOverhead(g),
  label: () => TEXT.items.ability.ladderUp,
  run: (g, ev) => climbUpLadder(g, ev),
});

// Set up the ladder you hold under a bare hole in the ceiling (not a rope ladder: it hangs from
// above only).
const canSetUp = (g) => {
  const lad = ladderHeld(g);
  const over = holeOverhead(g);
  return !!lad && ladderRow(lad.key).up && !!over?.out;
};
defineAbility({
  id: 'setUpLadder',
  color: 'light-green',
  order: 43,
  offered: canSetUp,
  label: () => TEXT.items.ability.setUp,
  run: (g, ev) => {
    if (!canSetUp(g)) return;
    const over = holeOverhead(g);
    const lad = ladderHeld(g);
    if (!effort(g)) return;
    const hole = takeOverhead(over);
    removeHeld(g, lad);
    stand(g, hole, lad);
    say(g, TEXT.items.log.setUp, 'plain');
    work(g, ev, L().setTurns);
  },
});
// Take down the ladder whose foot you stand on, into your empty hands.
defineAbility({
  id: 'takeDownLadder',
  color: 'deep-blue', // open to the earth: bringing it down
  order: 44,
  offered: (g) => !!ladderOverhead(g) && !held(g),
  label: () => TEXT.items.ability.takeDown,
  run: (g, ev) => {
    const over = ladderOverhead(g);
    if (!over || held(g)) return;
    if (!effort(g)) return;
    placeOn(g, unstand(g, over.hole), 'hand');
    say(g, TEXT.items.log.takenDown, 'plain');
    work(g, ev, L().setTurns);
  },
});

// ---- laid flat ---------------------------------------------------------------------------------

// A square straight beside you a ladder may bridge: a hole, or what environment marks `bridge`
// (thorns, a channel of water): [x, y], or null.
const BRIDGES = new Set(['hole', 'thorns', 'brambles', 'runningWater']);
function bridgeable(g) {
  const room = currentRoom(g);
  const c = around(room, g.x, g.y).find((n) => n.straight && (BRIDGES.has(n.t) || terrainKind(n.t).bridge || (isWater(n.t) && n.t !== 'deepWater')));
  return c ? [c.x, c.y] : null;
}
const bridgesOf = (room) => ((room.sys.items ??= {}).bridges ??= {});
function bridgeBeside(g) {
  const room = currentRoom(g);
  const c = around(room, g.x, g.y).find((n) => n.straight && n.t === 'bridge');
  return c ? [c.x, c.y] : null;
}
defineAbility({
  id: 'layLadder',
  color: 'deep-blue',
  order: 45,
  offered: (g) => !!ladderHeld(g) && !!bridgeable(g),
  label: () => TEXT.items.ability.lay,
  run: (g, ev) => {
    const at = bridgeable(g);
    const lad = ladderHeld(g);
    if (!at || !lad) return;
    const room = currentRoom(g);
    const i = terrainGrid(room.t).idx(...at);
    removeHeld(g, lad);
    const { at: _, inHand, lit, ...rest } = lad;
    bridgesOf(room)[i] = { ...rest, under: room.t[i] };
    setTerrain(room, i, 'bridge');
    say(g, TEXT.items.log.laid, 'plain');
    work(g, ev, L().layTurns);
  },
});
defineAbility({
  id: 'takeUpLadder',
  color: 'deep-blue',
  order: 46,
  offered: (g) => !!bridgeBeside(g) && !held(g),
  label: () => TEXT.items.ability.takeUp,
  run: (g, ev) => {
    const at = bridgeBeside(g);
    if (!at || held(g)) return;
    const room = currentRoom(g);
    const i = terrainGrid(room.t).idx(...at);
    const { under: ground, ...lad } = bridgesOf(room)[i] ?? { key: 'woodenLadder', under: 'floor' };
    delete bridgesOf(room)[i];
    setTerrain(room, i, ground ?? 'floor');
    placeOn(g, lad, 'hand');
    say(g, TEXT.items.log.takenUp, 'plain');
    work(g, ev, L().layTurns);
  },
});

// The hole drawn with the ladder in it, not a rope; held on, "hole, ladder".
on('cell', (g, room, i, cell) => {
  if (room.t[i] === 'hole' && room.hole?.ladder) {
    cell.rope = false;
    cell.over = [...(cell.over ?? []), glyphOf(room.hole.ladder)];
  }
  // the ladder's foot is drawn as the ladder, not as the hole overhead
  if (room.t[i] === 'ladder') cell.holeAbove = false;
  if (room.t[i] === 'bridge') {
    const lad = room.sys.items?.bridges?.[i];
    if (lad) cell.glyph = { ...rowOf(lad.key).glyph, turn: 90 };
  }
}, { order: 10 });
// the ladder's foot reads as the ladder, not as the hole overhead (core's, after this)
on('readout', (g, room, i) => (room.t[i] === 'ladder' ? KINDS.terrain.ladder.readout(g, room, i) : null), { order: -10 });
on('readout', (g, room, i) => {
  if (room.t[i] !== 'hole' || !room.hole?.ladder) return null;
  return one('hole', readout('readout.hole.ladder', [TEXT.readout.who.hole, nameOf(room.hole.ladder)]));
});
