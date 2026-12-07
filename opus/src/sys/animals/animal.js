// Animals (ARCHITECTURE.md 3.4): every full animal is a record of a kind of KINDS.creatures, kept
// in the list of the room it is in (room.animals), many to a room up to its points (part 05 rule
// 5). Each acts on its turn by its kind's brain, while you are on its level; it walks between the
// rooms of its level and never leaves it (nothing follows you off a level). Walking into one asleep
// opens its kind's page, if it has one; awake, it is a blow. Holding on one says its plain line:
// "toad, sleeping, dirt".

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { chance } from '../../rng.js';
import { KINDS, defineOccupant, definePlacer, emit, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn, checkDeath } from '../../core/turn.js';
import { currentRoom, mayStand, nearestFree } from '../../core/world.js';
import { sightFrom } from '../../core/sight.js';
import { readout, groundWord } from '../../core/observe.js';
import { attack, modifierOf } from '../body/api.js';
import { lives } from '../life/api.js';

// ---- the records ---------------------------------------------------------------------------------

// An animal's kind row, and its name.
export const rowOf = (a) => KINDS.creatures[a?.kind] ?? KINDS.creatures.goldenToad;
export const nameOf = (a) => TEXT.animals.name[a?.kind] ?? TEXT.animals.name.goldenToad;

// The animals of a room, and the one on a square.
export const animalsIn = (room) => room?.animals ?? [];
export const animalAt = (room, x, y) => animalsIn(room).find((a) => a.x === x && a.y === y) ?? null;

// Every animal of a level, in the order of their ids (the order they act in).
const order = (id) => Number(String(id).replace(/\D/g, '')) || 0;
export const animalsOf = (level) => level.rooms.flatMap((r) => animalsIn(r)).sort((a, b) => order(a.id) - order(b.id));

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

// { animal: 'goldenToad', at: [x, y], home: [x, y] | { place, at }, asleep, carries: [...] }: an
// animal of that kind, with a number of its own in the game.
definePlacer('animal', (level, room, put, ctx) => {
  const { animal, at, home, ...state } = put;
  const [x, y] = at;
  const h = Array.isArray(home) ? { x: home[0], y: home[1] } : home ? { room: home.place, x: home.at[0], y: home.at[1] } : undefined;
  room.animals.push(makeAnimal(animal, room, x, y, { id: `a${ctx.next++}`, home: h, ...state }));
});

// ---- what an animal is now -----------------------------------------------------------------------

// Awake and against you: a calm one, going about its day, is not.
export const isHostile = (a) => !a.asleep && !a.calm;
export const hostileIn = (g, room) => animalsIn(room).some(isHostile);

// What its food has made of it: its hp whole, and its chance to land a blow.
export const maxHpOf = (a) => rowOf(a).hp + (a.vigour ?? 0) * (rowOf(a).day?.hp ?? 0);
export const hitChance = (a) => rowOf(a).blow.lands + (a.vigour ?? 0) * (rowOf(a).day?.hits ?? 0);

// Woken by you: hostile, whatever it was about.
export function wakeAnimal(g, a) {
  a.asleep = false;
  a.calm = false;
  a.sawAt = g.turn;
}

// It takes dmg; at none left it dies, and its corpse keeps what it carried (the `kill` hooks). `by`
// is who killed it: 'g' for you (the love it gives is the body's), an animal, or 'world'.
export function woundAnimal(g, room, a, dmg, ev, by = 'g') {
  a.hp -= dmg;
  if (a.hp > 0) return;
  removeAnimal(room, a);
  emit('kill', g, { kind: a.kind, record: a, room, x: a.x, y: a.y }, by, ev);
  say(g, a.kind === 'goldenToad' ? TEXT.animals.log.toadDies : TEXT.animals.log.dies(nameOf(a)), 'good');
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
// its den if it is in its own room. (Before you wake, as built.)
on('died', (g) => {
  for (const room of g.level.rooms) {
    for (const a of animalsIn(room).slice()) {
      if (lives(g, a) ? isHostile(a) : (a.home?.room ?? -1) === room.id) goesHome(g, room, a);
    }
  }
}, { order: -10 });

// Noise: a sleeping animal in the room may wake (a plain sleeper one time in two, as the built
// toad), and if you see it, the log says so.
on('heard', (g) => {
  const room = currentRoom(g);
  for (const a of animalsIn(room)) {
    if (!a.asleep || !chance(g.rng, CONFIG.noiseWakes)) continue;
    wakeAnimal(g, a);
    if (sightFrom(g, room)[terrainGrid(room.t).idx(a.x, a.y)]) say(g, a.kind === 'goldenToad' ? TEXT.animals.log.toadWakes : TEXT.animals.log.wakes(nameOf(a)), 'plain');
  }
});

// ---- on the map ------------------------------------------------------------------------------------

// Holding on it: its name, after the body's first two words for it (part 08 table 3.10): "dying" at
// a third of its hp or less, else "wounded" once it has lost any; "spent" with no breath left;
// "weakened" or "grown" by what it has found to eat; sleeping, hostile, or, woken by itself, "awake"
// or "eating"; its ground. Never what it carries ("you only see the locket on the toad when you walk
// into it, never through observation").
function animalReadout(g, room, i, a) {
  const r = TEXT.readout;
  const who = modifierOf(g, a).slice(0, 2).reduceRight((name, m) => r.modified(r.modifier[m], name), nameOf(a));
  const doing = a.asleep ? r.doing.asleep : !a.calm ? r.doing.hostile : a.eating ? r.doing.eating : r.doing.awake;
  const key = a.kind === 'goldenToad' ? 'toad' : a.kind;
  return { key, unit: null, list: [readout(`readout.${key}`, [who, doing, groundWord(room, i)])] };
}

// The pages walking into an animal asleep opens, by its kind's `page`: open(g, animal, ev).
const PAGE_OPENERS = {};
export function defineAnimalPage(page, open) {
  if (PAGE_OPENERS[page]) throw new Error(`animal page "${page}" is defined twice`);
  PAGE_OPENERS[page] = open;
}

defineOccupant({
  layer: 'animal',
  order: 20,
  blocks: true,
  at: (g, room, x, y) => animalAt(room, x, y),
  all: (g, room) => animalsIn(room),
  // drawn only in true sight
  seen: (g, room, i, vis, shown, rec) => !!rec && !!vis[i],
  view: (g, room, a) => ({
    kind: 'animal',
    key: a.kind,
    name: nameOf(a),
    asleep: a.asleep,
    glyph: { ...rowOf(a).glyph, size: rowOf(a).size },
  }),
  readout: (g, room, i) => {
    const { size } = terrainGrid(room.t);
    return animalReadout(g, room, i, animalAt(room, i % size, Math.floor(i / size)));
  },
  hostile: (g, room, a) => isHostile(a),
  // walking into it asleep opens its page: a travel takes its last step into it
  meet: (g, room, a) => !!a?.asleep && !!PAGE_OPENERS[rowOf(a).page],
  // Into it asleep: its page, and no turn (decision 155). Awake, or with no page: a blow, and a turn.
  bump: (g, room, a, ev) => {
    const open = a.asleep ? PAGE_OPENERS[rowOf(a).page] : null;
    if (open) return open(g, a, ev);
    attack(g, room, a, ev);
    endTurn(g, ev);
  },
});
