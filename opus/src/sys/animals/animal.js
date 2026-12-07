// Animals (ARCHITECTURE.md 3.4): every full animal is a record of a kind of KINDS.creatures, kept
// in the list of the room it is in (room.animals), many to a room up to its points (part 05 rule
// 5). Each acts on its turn by its kind's brain, while you are on its level; it walks between the
// rooms of its level and never follows you off it. Walking into one asleep opens its kind's page,
// if it has one; awake and against you, it is a blow; calm, its page (part 03 rule 26). Holding on
// one says its plain line: "toad, sleeping, dirt".

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { chance } from '../../rng.js';
import { chebyshev } from '../../path.js';
import { los } from '../../fov.js';
import { KINDS, LEGEND, PLACERS, defineOccupant, definePlacer, emit, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { endTurn, checkDeath } from '../../core/turn.js';
import { currentRoom, mayStand, nearestFree, terrainKind, arrivalCells } from '../../core/world.js';
import { readout, groundWord } from '../../core/observe.js';
import { attack, modifierOf, blowKind, topHp, injuryList, helplessWord, isCowed, extraWord } from '../body/api.js';
import { waterAt, waterKindAt, isBurning } from '../environment/api.js';
import { lives, taintOf } from '../life/api.js';
import { st, gs, rs, seeing, NATURES } from './state.js';
import { row, fright, wrong, isFriend, isWronged, HOSTILE, sizeRank, perception } from './mind.js';
import { shownName, makeNoise } from './blows.js';
import { leaveSign } from './signs.js';

// ---- the records ---------------------------------------------------------------------------------

// An animal's kind row, and its name.
export const rowOf = (a) => KINDS.creatures[a?.kind] ?? KINDS.creatures.goldenToad;
// How a kind moves, always a list (part 03's catalogue gives several; the golden toad's row walks).
export const movesOf = (a) => [].concat(rowOf(a)?.moves ?? 'walks');
export const nameOf = (a) => TEXT.animals.name[a?.kind] ?? TEXT.animals.name.goldenToad;

// The animals of a room, and the one on a square (not one below the ground: a rabbit in its
// warren, the blind animal under the floor).
export const animalsIn = (room) => room?.animals ?? [];
export const animalAt = (room, x, y) => animalsIn(room).find((a) => a.x === x && a.y === y && !a.sys?.animals?.below) ?? null;

// Every animal of a level, in the order of their ids (the order they act in).
const order = (id) => (typeof id === 'string' && id.charCodeAt(0) === 97 ? +id.slice(1) : Number(String(id).replace(/\D/g, ''))) || 0;
export const animalsOf = (level) => {
  const all = [];
  for (const r of level.rooms) for (const a of animalsIn(r)) all.push(a);
  return all.length > 1 ? all.sort((a, b) => order(a.id) - order(b.id)) : all;
};

// Its points in a room (small 1, medium 2, large 4), and a room's.
export const pointsOf = (a) => CONFIG.animals.points[rowOf(a).size] ?? 2;
export const roomPoints = (room) => animalsIn(room).reduce((n, a) => n + pointsOf(a), 0);
// Has a room space for this animal?
export const roomFor = (room, a) => roomPoints(room) + pointsOf(a) <= CONFIG.animals.roomPoints;

// From one room's list to another's (through a gap, or home), on its level.
export function moveAnimal(a, from, to) {
  if (from === to) return;
  const k = animalsIn(from).indexOf(a);
  if (k >= 0) from.animals.splice(k, 1);
  (to.animals ??= []).push(a);
  a.room = to.id;
}

// Out of the world: dead.
function removeAnimal(room, a) {
  const k = animalsIn(room).indexOf(a);
  if (k >= 0) room.animals.splice(k, 1);
}

// A new animal of `kind` on square (x, y) of a room. Its home is where it is made unless said.
export function makeAnimal(kind, room, x, y, { id, home, ...state } = {}) {
  const row = KINDS.creatures[kind];
  if (!row) throw new Error(`no kind of animal "${kind}"`);
  return {
    id,
    kind,
    depth: room.depth,
    room: room.id,
    x,
    y,
    home: { room: home?.room ?? room.id, x: home?.x ?? x, y: home?.y ?? y },
    hp: row.hp,
    energy: row.energy ?? CONFIG.body.energy.max, // its breath (part 08 B1, B11)
    asleep: true,
    calm: false,
    stirred: false,
    lastSeen: null,
    carries: [],
    body: {},
    sys: {},
    ...structuredClone(state),
  };
}

// ---- placing them (the level files) --------------------------------------------------------------
// { animal, at, count?, home?, asleep?, carries?, roam?, vigour?, friendly?, empty?, hidden? }:
//   animal: a kind (KINDS.creatures), or a list of kinds for a mixed group (the moon's pair)
//   at: [x, y]: the first's square; the rest of a group on the free squares nearest it, each its
//     own den there, so a group sleeps side by side; a cluster (bats) all on the one square
//   at: [[x, y], [x, y], ...]: a group with a square each (a pair set apart: the serpents at
//     either end of a room); `count` is the number of squares unless given
//   A square its kind may not stand on (deep water for a walker, thorns for what is not small,
//     dry ground for a fish, strong water, another animal's) is never used: it goes on the nearest
//     square it may (the merge of the levels, December 7). A square named for it may be just inside
//     a gap (a sleeper across the way: you are put beside it as you come in, the `enterRoom` hook);
//     the rest of a group never goes there.
//   count: how many of the kind (a herd, a pack, a flock, a warren); the first is the group's
//     first (the ram, the cock): it leads
//   home: [x, y] in its room, or { place: 'se', at: [x, y] } in another room of the level: its
//     den, where it sleeps (it is put there asleep, at `at` awake)
//   asleep: false to have it awake when the game begins (default asleep, as built)
//   roam: ['n', 'c', 'w']: the rooms it keeps to by day (its range), by place name; a hare's ring
//   vigour: -2 to 2 (starved, weakened, as made, grown, fat); friendly: a friend from the first;
//   empty: drained by a lord (part 06 rule 16); carries: [{ key }] inside it, its corpse's (the
//     crayfish's one thing, held in its pincers); stray: [k, ...] the members of the group that
//     are strays (part 05: a stray's push is 2), or true for all
const PLACE_NAMES = ['nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'];
const placeOf = (p) => (Number.isInteger(p) ? p : PLACE_NAMES.indexOf(p));

// Free for an animal while a level is made: ground it may stand on, not just inside a gap, and
// no animal there yet; for a kind, not ground its kind of body never goes into (barredGround).
function freeAtBuild(room, x, y, kind = null, named = false) {
  const { size, idx } = terrainGrid(room.t);
  if (x < 1 || y < 1 || x > size - 2 || y > size - 2) return false;
  const k = terrainKind(room.t[idx(x, y)]);
  if (!(k.creature ?? k.walk) || k.passage) return false;
  if (!named && arrivalCells(room).some(([ax, ay]) => ax === x && ay === y)) return false;
  if (kind && barredGround(null, room, idx(x, y), { kind })) return false;
  return !animalsIn(room).some((a) => a.x === x && a.y === y);
}
// The free squares nearest (x, y), ring by ring, in a fixed order (nothing about a level is drawn).
function nearSquares(room, x, y, n, kind = null) {
  const out = [];
  for (let r = 0; r <= 6 && out.length < n; r++) {
    for (let dy = -r; dy <= r && out.length < n; dy++) {
      for (let dx = -r; dx <= r && out.length < n; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (freeAtBuild(room, x + dx, y + dy, kind)) out.push([x + dx, y + dy]);
      }
    }
  }
  return out;
}
// The square for one of a group: its own if its kind may stand there, else the nearest it may.
const spotFor = (room, [x, y], kind) => (freeAtBuild(room, x, y, kind, true) ? [x, y] : nearSquares(room, x, y, 1, kind)[0] ?? [x, y]);

definePlacer('animal', (level, room, put, ctx) => {
  const { animal, at, home, count, roam, friendly, empty, hidden, vigour, stray, mouths: _mouths, ...state } = put;
  const many = Array.isArray(at?.[0]);
  const n = Array.isArray(animal) ? animal.length : count ?? (many ? at.length : 1);
  const kinds = Array.isArray(animal) ? animal : Array.from({ length: n }, () => animal);
  for (const k of kinds) if (!KINDS.creatures[k]) throw new Error(`level ${level.depth}: no kind of animal "${k}"`);
  if (many && at.length < kinds.length) throw new Error(`level ${level.depth}: ${kinds.length} animals on ${at.length} squares`);
  const [x, y] = many ? at[0] : at;
  const cluster = !!KINDS.creatures[kinds[0]].cluster;
  // a den in another room: the group sleeps there (asleep, as it begins unless said), its sign
  // (the blind animal's molehill) still where it is placed
  const away = home && !Array.isArray(home) && placeOf(home.place) !== room.id && state.asleep !== false;
  const homeRoom = away ? level.places[placeOf(home.place)] : null;
  if (away && !homeRoom) throw new Error(`level ${level.depth}: no room ${home.place} for a den`);
  let first = null;
  kinds.forEach((kind, k) => {
    let h;
    if (Array.isArray(home)) h = k === 0 ? { x: home[0], y: home[1] } : undefined;
    else if (home) h = { room: placeOf(home.place), x: home.at[0] + (k ? (k % 2 ? 1 : -1) : 0), y: home.at[1] };
    const where = homeRoom ?? room;
    let spot;
    if (homeRoom) spot = spotFor(homeRoom, [h.x, h.y], kind);
    else if (cluster) spot = k === 0 ? spotFor(room, [x, y], kind) : [first.x, first.y];
    else if (many) spot = spotFor(room, at[k], kind);
    else spot = k === 0 ? spotFor(room, [x, y], kind) : nearSquares(room, first.x, first.y, 1, kind)[0] ?? [first.x, first.y];
    const a = makeAnimal(kind, where, spot[0], spot[1], { id: `a${ctx.next++}`, home: h, ...state });
    // placed awake, it is about its day, calm, not against you
    if (state.asleep === false) a.calm = true;
    if (vigour != null) a.vigour = vigour;
    if (roam) a.roam = roam.map(placeOf).filter((p) => p >= 0);
    const s = st(a);
    s.group = first?.id ?? a.id;
    if (k === 0) s.lead = true;
    if (friendly) s.friend = true;
    if (empty) s.empty = true;
    if (stray === true || (Array.isArray(stray) && stray.includes(k))) s.stray = true;
    if (hidden ?? KINDS.creatures[kind].hidden) s.hidden = true;
    if (kind === 'twinFish') s.twin = k % 2 ? 'away' : 'toward';
    where.animals.push(a);
    first ??= a;
  });
  // its sign where it lives (part 03 rule 23): the blind animal's molehill where it is placed (it
  // comes up there; its den may be elsewhere); the hare's form, the urchin's hoard, the beaver's
  // dam at its den; a warren's mouths (`mouths: [[x, y], ...]`, or its den and the two free
  // squares nearest); the little king's ring of dead ground round its den
  const R = KINDS.creatures[kinds[0]];
  if (!R.sign || !first) return;
  const den = first.home.room === room.id ? [first.home.x, first.home.y] : null;
  const leave = (x2, y2) => leaveSign(room, R.sign, kinds[0], x2, y2);
  if (R.sign === 'molehill') {
    leave(x, y);
    st(first).sign = { room: room.id, x, y };
  } else if (R.sign === 'warren') {
    const mouths = put.mouths ?? [[x, y], ...nearSquares(room, x, y, 25).filter(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) >= 2).slice(0, 2)];
    for (const [mx, my] of mouths) leave(mx, my);
  } else if (R.sign === 'deadGround') {
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) if (freeAtBuild(room, x + dx, y + dy) || animalAt(room, x + dx, y + dy)) leave(x + dx, y + dy);
  } else if (den) leave(...den);
});

// Placing at runtime (tests, a script through window.__likelike): a placement of the level files'
// shape (above) on level `depth`, room `place` (a name 'nw'..'se' or a number), with ids after the
// game's last. Returns the animals placed.
export function placeAt(g, depth, place, put) {
  const level = g.levels[depth];
  const room = level?.places[placeOf(place)];
  if (!room) throw new Error(`no room ${place} on level ${depth}`);
  const top = g.levels.flatMap((l) => animalsOf(l)).reduce((n, a) => Math.max(n, order(a.id)), 0);
  const before = new Set(animalsOf(level));
  PLACERS.animal(level, room, put, { next: top + 1 });
  // (in its den's room, where that is another: the merge of the levels)
  return animalsOf(level).filter((a) => !before.has(a));
}

// ---- what an animal is now -----------------------------------------------------------------------

// Awake and against you: a calm one, going about its day, is not; nor one that flees you.
export const isHostile = (a) => !a.asleep && !a.calm && !a.sys?.animals?.knockedOut;
export const hostileIn = (g, room) => animalsIn(room).some(isHostile);

// What its food has made of it: its hp whole, and its chance to land a blow.
export const maxHpOf = (a) => rowOf(a).hp + (a.vigour ?? 0) * (rowOf(a).day?.hp ?? 0);
export const hitChance = (a) => rowOf(a).blow.lands + (a.vigour ?? 0) * (rowOf(a).day?.hits ?? 0);

// Woken by you (a blow, its song): the golden toad as built, hostile whatever it was about; any
// other kind has noticed you and is wronged (a blow is a wrong, rule 37), and frightened.
export function wakeAnimal(g, a) {
  a.asleep = false;
  a.sawAt = g.turn;
  if (rowOf(a).brain === 'toad') {
    a.calm = false;
    return;
  }
  const s = st(a);
  s.noticed ??= g.turn;
  s.seenAt = g.turn;
  s.hidden = false;
  s.below = false;
  wrong(g, a);
  fright(g, a, CONFIG.animals.fear.fright, g);
  a.calm = false;
}

// It takes dmg from `by` ('g' you, an animal, 'world'). A blunt blow of a quarter of its top hp
// stuns it a turn; a blunt blow that takes its last hp knocks it out, alive and helpless, and it
// comes to later with 1 hp (part 03 rule 62, part 08 E7, E11); any blow on one knocked out, or a
// sharp one that takes its last hp, kills it, and its corpse keeps what it carried (the `kill`
// hooks). `how`: the blow's kind where the caller knows it (the body's harm), else your weapon's or
// the striking animal's (the merge of the levels: a sharp harm by you with bare hands knocked out).
export function woundAnimal(g, room, a, dmg, ev, by = 'g', how = null) {
  const s = st(a);
  const you = by === 'g' || by === g;
  const kind = how ?? (you ? blowKind(g) : by && typeof by === 'object' ? rowOf(by).blow?.kind : null);
  a.hp -= dmg;
  if (you) {
    s.noticed ??= g.turn;
    s.seenAt = g.turn;
    s.hits = (s.hits ?? 0) + (kind === 'sharp' ? 1 : 0);
    makeNoise(g, room, a.x, a.y, CONFIG.animals.blowLoud, ev);
  }
  if (dmg > 0) {
    s.hurtAt = g.turn;
    if (kind && kind !== 'sharp') s.blunt = true;
    emit('animals.struck', g, room, a, by, dmg, ev);
  }
  if (a.hp > 0) {
    if (kind === 'blunt' && dmg >= topHp(g, a) * CONFIG.animals.stunShare && s.stunnedAt !== g.turn - 1) {
      s.stunned = g.turn + 1;
      s.stunnedAt = g.turn;
    }
    return;
  }
  if (kind === 'blunt' && !s.knockedOut && rowOf(a).brain !== 'toad') {
    a.hp = 0;
    s.knockedOut = g.turn + CONFIG.animals.knockedOutFor;
    (a.body ??= {}).conditions ??= {};
    a.body.conditions.knockedOut = { since: g.turn, until: s.knockedOut };
    a.calm = true;
    return;
  }
  removeAnimal(room, a);
  emit('kill', g, { kind: a.kind, record: a, room, x: a.x, y: a.y }, by, ev);
  // said where you see it, or it was your doing
  const inSight = room === currentRoom(g) && !!seeing(g, room).vis?.[terrainGrid(room.t).idx(a.x, a.y)];
  // within two lines an action: your kill is said over the blow's line, if they are too long for
  // both (a long name wraps); one you only saw, if there is room (the wave B creatures merge)
  const line = a.kind === 'goldenToad' ? TEXT.animals.log.toadDies : TEXT.animals.log.dies(shownName(g, a));
  if (you) {
    makeRoom(g, line);
    say(g, line, 'good');
  } else if (inSight && canSay(g, line)) say(g, line, 'plain');
  ev.push({ type: 'kill', x: a.x, y: a.y });
}

// ---- its turn ------------------------------------------------------------------------------------

// What a kind does on its turn: BRAINS[row.brain](g, room, animal, ev) => true if it struck you.
export const BRAINS = {};
export function defineBrain(name, fn) {
  if (BRAINS[name]) throw new Error(`brain "${name}" is defined twice`);
  BRAINS[name] = fn;
}

// Every animal on the level you are on acts, wherever it is, in the order of their ids. The first
// blow that kills you ends it.
on('turn.animals', (g, ev, t) => {
  for (const a of animalsOf(g.level)) {
    const room = g.level.places[a.room];
    if (!room || !animalsIn(room).includes(a)) continue; // killed this turn
    if (BRAINS[rowOf(a).brain]?.(g, room, a, ev)) t.hit = true;
    if (checkDeath(g, ev)) return;
  }
});

// Back to its own room, if it has space, and where it slept, or the nearest free square to it.
export function goesHome(g, room, a) {
  a.lastSeen = null;
  const home = g.level.places[a.home.room ?? room.id] ?? room;
  if (home !== room && roomFor(home, a)) {
    moveAnimal(a, room, home);
    a.x = -1; // nowhere yet: put where it slept, below
    room = home;
  }
  a.goal = null;
  if (a.x === a.home.x && a.y === a.home.y) return;
  const best = mayStand(g, room, a.home.x, a.home.y, a) ? [a.home.x, a.home.y] : nearestFree(g, room, a.home.x, a.home.y, a);
  if (best) [a.x, a.y] = best;
  else if (a.x < 0) [a.x, a.y] = [a.home.x, a.home.y];
}

// When you die, an animal that came for you goes back to where it slept, still awake and
// bloodthirsty: "the toad should be awake and bloodthirsty when you come back" (decision 191). One
// going about its own day, calm or asleep, stays as it is; one with no day of its own goes back to
// its den if it is in its own room. (Before you wake, as built.) A friend that kept near you goes
// back to its day.
on('died', (g) => {
  for (const room of g.level.rooms) {
    for (const a of animalsIn(room).slice()) {
      if (lives(g, a) ? isHostile(a) : (a.home?.room ?? -1) === room.id) goesHome(g, room, a);
      if (a.sys?.animals) a.sys.animals.noticed = null;
    }
  }
}, { order: -10 });

// Noise (part 03 rules 12 to 14): a loudness 1 to 3 from a square. A sleeper wakes by its kind: a
// plain sleeper one time in two to a loudness of 2 or more in its room (the golden toad, as
// built, on the built chance), a light sleeper to anything it hears, a deep sleeper only to 3, the
// deepest (the seal) never. Awake, it hears by its hearing: in its room, and loud noises a room or
// two off, where the curious and the hunting come to it. A shout is a fright to all in your room.
on('heard', (g, n, ev) => {
  const from = typeof n.room === 'number' ? g.level.places[n.room] : n.room ?? currentRoom(g);
  if (!from) return;
  const loud = n.loud ?? 1;
  const R = CONFIG.animals;
  for (const room of g.level.rooms) {
    const off = roomsOff(g.level, from.id, room.id);
    if (off < 0) continue;
    for (const a of animalsIn(room)) {
      const K = rowOf(a);
      const hearing = K.senses?.hearing ?? 'plain';
      if (hearing === 'none' || (a.asleep && K.sleeper === 'deepest')) continue;
      const [one, two] = R.hearRooms[hearing] ?? [0, 1];
      const reach = loud >= 3 ? two : loud >= 2 ? one : 0;
      if (off > reach && !(loud >= 3 && off === 0)) continue;
      if (off === 0 && loud < (R.hearLoud[hearing] ?? 2) && loud < 3) continue;
      if (a.asleep) {
        if (K.brain === 'toad') {
          if (off !== 0 || from !== currentRoom(g) || !chance(g.rng, CONFIG.noiseWakes)) continue;
          wakeAnimal(g, a);
          if (seeing(g, room).vis?.[terrainGrid(room.t).idx(a.x, a.y)]) say(g, TEXT.animals.log.toadWakes, 'plain');
          continue;
        }
        const sleeper = K.sleeper ?? 'plain';
        const wakes = sleeper === 'light' || (sleeper === 'plain' && loud >= 2 && off === 0 && chance(rngOf(g, 'animals.wake'), 0.5)) || (sleeper === 'deep' && loud >= 3 && off === 0);
        if (!wakes || st(a).deepSleep > g.turn) continue;
        a.asleep = false;
        a.calm = true;
        a.doing = null;
      }
      const s = st(a);
      if (off === 0) {
        // what made it, if it was you, it has noticed; a loud noise in its room frightens it
        if (n.x === g.x && n.y === g.y && from === currentRoom(g)) {
          s.noticed ??= g.turn;
          s.seenAt = g.turn;
        }
        if (loud >= 3) fright(g, a, R.fear.shout, { x: n.x, y: n.y });
      } else if (['curious', 'playful'].includes(K.temper) || HOSTILE.has(s.stance)) {
        s.heard = { room: from.id, x: n.x, y: n.y, turn: g.turn };
      }
      emit('animals.heard', g, room, a, { ...n, room: from, off }, ev);
    }
  }
});

// How many rooms apart two places of a level are, by its passages (any body), or -1.
function roomsOff(level, a, b) {
  if (a === b) return 0;
  const seen = new Set([a]);
  let edge = [a];
  for (let k = 1; k <= 3; k++) {
    const next = [];
    for (const p of edge) {
      for (const d of ['n', 'e', 's', 'w']) {
        const q = level.places[p]?.nb?.[d];
        if (q == null || seen.has(q)) continue;
        if (q === b) return k;
        seen.add(q);
        next.push(q);
      }
    }
    edge = next;
  }
  return -1;
}

// A large animal casts a shadow: it blocks light and sight as the closet does (rule 4.1).
on('opaque', (g, room, opaque) => {
  const { idx } = terrainGrid(room.t);
  for (const a of animalsIn(room)) if (rowOf(a).size === 'large' && !a.sys?.animals?.below) opaque[idx(a.x, a.y)] = true;
});

// What an animal will not walk into (the `blocks` hook): water too deep for a walker, fire for one
// that fears it, the ground its kind will not soil (the ermine), dry land for a fish, unless it is
// panicked. The ground is the terrain's where environment has defined it, else what the room's
// picture drew (water stands as floor until it is built).
export function groundAt(room, i) {
  const t = room.t[i];
  if (t !== 'floor' && t !== 'grass') return t;
  const ch = room.picture?.[Math.floor(i / 7)]?.[i % 7];
  return (ch && LEGEND[ch]?.ground?.t) || t;
}
// Water is the environment's (wave B creatures merge): a square of any of its waters, and deep
// where it is deep or the room is full ('under').
export const isWater = (room, i) => waterAt(room, i) !== 'dry';
export const isDeep = (room, i) => ['deep', 'under'].includes(waterAt(room, i));
// Thorns and brambles: "thorns are the refuge of the small" (the environment's note): a small kind
// goes in, and a kind that lives in them or cuts them (the playful beast); no other.
const THORNS = new Set(['thorns', 'brambles']);
// a home among them: thorns, brambles, or the thicket they make (the goat: the merge of the levels)
const THORN_HOMES = new Set([...THORNS, 'thicket']);
export const goesInThorns = (K) => K.size === 'small' || K.size === 'tiny' || K.nature === 'playfulBeast' || (K.home ?? []).some((h) => THORN_HOMES.has(h));
// Can it fly now: a flier whose wing is not hurt (part 08's grounded: an injury on the arm).
export const fliesNow = (g, a) => movesOf(a).includes('flies') && !injuryList(g, a).some((j) => j.place === 'arm');
// The squares its kind of body may never go into, by its terrain alone (deep water for what neither
// swims nor flies, thorns for what is not small, dry ground for a fish, strong water for all): the
// `blocks` hook below, and the paths of move.js (blockedSquares), so a walker never paths through
// a pool.
export function barredGround(g, room, i, who) {
  const K = rowOf(who);
  const moves = movesOf(who);
  if (K.waterOnly && !isWater(room, i)) return true;
  if (isDeep(room, i) && !moves.includes('swims') && !(g ? fliesNow(g, who) : moves.includes('flies'))) return true;
  if (THORNS.has(room.t[i]) && !goesInThorns(K)) return true;
  // strong water eats what touches it, and nothing lives in it (part 01 3.4): no animal goes in
  // unless it is panicked
  if (waterKindAt(room, i) === 'strong') return true;
  return false;
}
on('blocks', (g, room, x, y, who) => {
  if (!who || who === g || !who.kind) return false;
  const K = rowOf(who);
  const s = who.sys?.animals;
  const i = terrainGrid(room.t).idx(x, y);
  // panicked, it heeds nothing; a sheep behind its ram goes where the ram went (part 03 record 29);
  // but a fish never leaves the water, panicked or not (review fixes: it fled onto dry floor)
  if (s?.panicked || (s?.act === 'following' && s.actUntil >= g.turn && who.kind === 'sheep')) return !!K.waterOnly && !isWater(room, i);
  if (barredGround(g, room, i, who)) return true;
  if (K.fire !== false && isBurning(room, i)) return true;
  if ((K.avoids ?? []).includes(groundAt(room, i))) return true;
  return false;
});

// An animal killed: its own in sight take fright (rule 17: 2); a mate of the serpents is wronged
// for good and follows your tracks (3.7); the bird of the branch's mate is bereft for good; a
// flock whose ram is killed scatters, each alone; the bats that held to the one killed fall
// stunned. Each where its nature says (natures.js listens too).
on('kill', (g, victim, by) => {
  const room = victim.room;
  const dead = victim.record;
  const gid = dead?.sys?.animals?.group;
  for (const b of animalsIn(room)) {
    if (b === dead) continue;
    const s = st(b);
    const same = gid && s.group === gid;
    if (same || b.kind === victim.kind) {
      fright(g, b, CONFIG.animals.fear.groupKilled, victim);
      if (same && rowOf(b).lives === 'pair') s.bereft = true;
      if (same && (by === 'g' || by === g) && KINDS.creatures[victim.kind]?.hidden) {
        s.wronged = g.turn;
        s.avenger = true;
      }
    }
  }
  // the group across the level, for the flock whose first is gone
  if (dead?.sys?.animals?.lead && gid) {
    for (const r of g.level.rooms) for (const b of animalsIn(r)) if (b.sys?.animals?.group === gid) st(b).solitary = true;
  }
});

// ---- on the map ------------------------------------------------------------------------------------

// What it is doing, the middle of its line: asleep, knocked out, stunned, caught; its act word
// while it does its nature; hostile; fleeing; following; a company act; eating; watching; awake.
export function doingOf(g, a) {
  const D = TEXT.animals.doing;
  const s = st(a);
  // lying helpless by the body's blow (part 08 3.10: "toad, knocked out, dirt"), before asleep, which
  // the body marks it while it lies
  const helpless = helplessWord(g, a);
  if (s.knockedOut || helpless === 'knockedOut') return D.knockedOut;
  if (helpless && helpless !== 'exhausted') return D[helpless] ?? TEXT.body.condition[helpless] ?? D.stunned;
  if (a.asleep) return s.act && rowOf(a).nature === 'elk' ? TEXT.animals.act.leaning : D.asleep;
  if (s.caught) return D.caught;
  if (s.rolled > g.turn) return D.rolled;
  if (s.stunned >= g.turn) return D.stunned;
  if (s.hidden) return D.hidden;
  if (s.act && s.actUntil >= g.turn) return TEXT.animals.act[s.act] ?? s.act;
  if (isHostile(a)) return D.hostile;
  if (['flee', 'panic'].includes(s.stance)) return D.fleeing;
  if (s.stance === 'friend' && s.near) return D.following;
  if (s.comp && s.comp.until >= g.turn) return D[s.comp.how] ?? D.awake;
  if (a.eating) return D.eating;
  if (s.stance === 'stand' && s.warned === g.turn) return D.warning;
  if (['watch', 'come', 'keepOff'].includes(s.stance)) return D.watching;
  if (s.lead && rowOf(a).lives === 'flock' && a.doing === 'roaming') return D.leading;
  return D.awake;
}

// The words before its name: the body's (dying, wounded, spent, weakened, grown: part 08 table
// 3.10), then the animals' (afraid, panicked, cowed, content, jealous, soft, solitary, bereft,
// empty, fat, starved), the two gravest.
export function wordsOf(g, room, a) {
  const R = rowOf(a);
  const never = new Set(R.never ?? []);
  const M = TEXT.readout.modifier;
  const S = TEXT.animals.state;
  const s = st(a);
  const words = modifierOf(g, a).map((m) => M[m] ?? m);
  if (s.knockedOut) return words.filter((w) => w !== M.dying);
  // asleep, it is neither (review fixes: "panicked bats, sleeping")
  if (a.asleep) void 0;
  else if (s.panicked && !never.has('afraid')) words.push(S.panicked);
  else if (['flee', 'panic'].includes(s.stance) && !never.has('afraid')) words.push(S.afraid);
  if ((s.cowed > g.turn || isCowed(g, a)) && !words.includes(S.cowed) && !words.includes(M.cowed)) words.push(S.cowed);
  if (s.jealous) words.push(S.jealous);
  if (s.soft > g.turn) words.push(S.soft);
  if (s.bereft) words.push(S.bereft);
  else if (s.solitary) words.push(S.solitary);
  if (s.empty) words.push(S.empty);
  // content only while nothing frightens it (review fixes: "afraid content sheep")
  if (s.content === Math.floor(g.turn / CONFIG.animals.day) && !words.includes(S.afraid) && !words.includes(S.panicked)) words.push(S.content);
  return words;
}

// Holding on it: its name, after the two gravest words for it; what it is doing; its ground. Never
// what it carries ("you only see the locket on the toad when you walk into it, never through
// observation"). The golden toad as built. The fox lying as dead reads as a carcass (rule 25).
function animalReadout(g, room, i, a) {
  const r = TEXT.readout;
  if (a.kind === 'goldenToad') {
    const who = modifierOf(g, a).slice(0, 2).reduceRight((name, m) => r.modified(r.modifier[m], name), nameOf(a));
    const doing = a.asleep ? r.doing.asleep : !a.calm ? r.doing.hostile : a.eating ? r.doing.eating : r.doing.awake;
    return { key: 'toad', unit: null, list: [readout('readout.toad', [who, doing, groundWord(room, i)])] };
  }
  if (lyingAsDead(g, a)) {
    return { key: a.kind, unit: null, list: [readout(`readout.${a.kind}.lying`, [TEXT.animals.corpse(shownName(g, a)), TEXT.animals.fresh, groundWord(room, i)])] };
  }
  const who = wordsOf(g, room, a).slice(0, 2).reduceRight((name, m) => r.modified(m, name), shownName(g, a));
  const parts = [who, doingOf(g, a), groundWord(room, i)];
  // mad (part 08 J9 2): now and then one word more, half the time true and hidden from the sane
  // (what it eats), half the time false (a food it does not eat); the same while you look
  const extra = extraWord(g, `${a.id}`, eatsWords(a));
  if (extra) parts.push(extra.word);
  return { key: a.kind, unit: null, list: [readout(`readout.${a.kind}${extra ? `.extra.${extra.word}` : ''}`, parts)] };
}
// What it eats, as one word, and one it does not: for madness's extra word.
function eatsWords(a) {
  const F = TEXT.animals.foods;
  const foods = rowOf(a).day?.foods ?? [];
  const truth = F[foods[0]] ?? null;
  const lie = Object.keys(F).map((k) => F[k]).find((w) => w && !foods.some((f) => F[f] === w)) ?? null;
  return { true: truth, false: lie };
}

// The fox lying as dead fools whoever's perception is under the mark.
const lyingAsDead = (g, a) => a.kind === 'fox' && st(a).act === 'lying' && st(a).actUntil >= g.turn && perception(g) < CONFIG.animals.seeThrough;

// The pages walking into an animal opens, by its kind's `page`: open(g, animal, ev).
const PAGE_OPENERS = {};
export function defineAnimalPage(page, open) {
  if (PAGE_OPENERS[page]) throw new Error(`animal page "${page}" is defined twice`);
  PAGE_OPENERS[page] = open;
}

// Its colour on the map now: its own; the ambiguous beast's, the colour of what is beside it.
function glyphOf(g, room, a) {
  const R = rowOf(a);
  const glyph = { ...R.glyph, size: R.size };
  if (lyingAsDead(g, a)) return { char: '%', drawing: 'corpse', ink: 'blood-ink', size: R.size };
  if (R.nature === 'ambiguousBeast') glyph.color = besideColour(g, room, a) ?? 'black';
  // a taint it carries from what it ate overrides its colour while it lasts (part 03 rule 55,
  // part 05's two days: life's taint slot; the wave B creatures merge)
  else if (glyph.color) {
    const t = taintOf(g, a);
    if (t?.color && t.color !== R.color) glyph.color = t.color;
  }
  return glyph;
}
// The strongest colour beside a body: a carcass, another animal, what you hold.
function besideColour(g, room, a) {
  for (const c of room.corpses ?? []) if (chebyshev(c.x, c.y, a.x, a.y) <= 1 && KINDS.creatures[c.kind]?.color) return KINDS.creatures[c.kind].color;
  for (const b of animalsIn(room)) if (b !== a && chebyshev(b.x, b.y, a.x, a.y) <= 1 && rowOf(b).color) return rowOf(b).color;
  if (room === currentRoom(g) && chebyshev(g.x, g.y, a.x, a.y) <= 1) {
    const h = g.items.find((it) => it.inHand || it.at === 'hand');
    const c = KINDS.items[h?.key]?.glyph?.color;
    if (c) return c;
  }
  return null;
}

// Is it drawn on square i now? In true sight, unless hidden and not yet found; the eyes of the dark
// dog and the double serpent show in the dark wherever you have a line to them (rule 3.5).
function drawn(g, room, i, vis, a) {
  if (!a) return false;
  const s = a.sys?.animals;
  if (s?.hidden && !s.found) return false;
  if (vis[i]) return true;
  if (rowOf(a).eyes && !a.asleep && room === currentRoom(g)) return los(seeing(g, room).m.opaque, g.x, g.y, a.x, a.y);
  return false;
}

defineOccupant({
  layer: 'animal',
  order: 20,
  blocks: true,
  at: (g, room, x, y) => animalAt(room, x, y),
  all: (g, room) => animalsIn(room).filter((a) => !a.sys?.animals?.below),
  seen: (g, room, i, vis, shown, rec) => drawn(g, room, i, vis, rec),
  view: (g, room, a) => ({
    kind: 'animal',
    key: a.kind,
    name: shownName(g, a),
    asleep: a.asleep,
    glyph: glyphOf(g, room, a),
  }),
  readout: (g, room, i) => {
    const { size } = terrainGrid(room.t);
    return animalReadout(g, room, i, animalAt(room, i % size, Math.floor(i / size)));
  },
  hostile: (g, room, a) => isHostile(a),
  // walking into it opens its page: a travel takes its last step into it
  meet: (g, room, a) => !!a && !isHostile(a) && !!PAGE_OPENERS[rowOf(a).page] && (a.asleep || rowOf(a).page !== 'toad'),
  // Into it asleep, a kind with a page of its own: that page, and no turn (decision 155). Into one
  // awake and against you, or of a kind with no page: a blow, and a turn. Into the golden toad
  // awake and calm: a blow, as built. Into any other kind not against you: its page (rule 26).
  // Into one lying hidden: it is found, and it strikes.
  bump: (g, room, a, ev) => {
    const s = st(a);
    if (s.hidden && !s.found) {
      s.found = true;
      emit('animals.found', g, room, a, ev);
      endTurn(g, ev);
      return;
    }
    if (NATURES[rowOf(a).nature]?.bumped?.(g, room, a, ev)) {
      endTurn(g, ev);
      return;
    }
    const page = rowOf(a).page;
    if (a.asleep && PAGE_OPENERS[page] && page === 'toad') return PAGE_OPENERS[page](g, a, ev);
    if (!isHostile(a) && PAGE_OPENERS[page] && page !== 'toad') return PAGE_OPENERS[page](g, a, ev);
    attack(g, room, a, ev);
    endTurn(g, ev);
  },
});

export { isFriend, isWronged, sizeRank };
