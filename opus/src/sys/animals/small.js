// The small things (part 03 rule 1, part 04 rules 24 to 30, part 05 rules 61 and 85): "much simpler
// programmed variants like worms" (Roy, December 6). Worms, insects, leeches, small fish: a light,
// cheap kind of animal, many to a room, kept as a patch with a count of helpings on a square or over
// the room's own ground, each kind with two or three rules and nothing more. They are hidden: never
// drawn and never named by holding on a square. You learn they are there when they act on you (a
// leech fastens, mosquitoes bite, hornets sting), or by searching where they live; what they make
// shows (a faint glow in the dark).
//
// KINDS.small (this system's own table): one row a kind.
//   color: its colour; on: the grounds it keeps to; hidden: never drawn (all of them)
//   rule: what it does: 'fasten' (leeches: onto what wades), 'swarm' (mosquitoes: bite who stands in
//     their room), 'fleas' (onto who stands or sleeps in their den), 'flies' (gather on the dead),
//     'nest' (hornets and bees: sting what comes within a square), 'ants' (carry off food lying),
//     'web' (a web across a corner, gone when walked through), 'glow' (a faint light in the dark),
//     'cling' (lovers: onto who crosses their square, taking love), 'hold' (the constant fish),
//     'bite' (dance spiders: the bare foot on their hole), 'stay' (found by searching, and no more)
//   chance: a turn's chance of acting on you; effect: what it does to you, in the one form (2.14),
//     with an `else` where part 08's line is not defined yet
//   item: what a helping is when you take it (a row of KINDS.items, matter's), if it has one yet
// Its numbers are parts 04's and 05's records; Claude's where they leave one out, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { chebyshev, NEIGHBOURS } from '../../path.js';
import { chance } from '../../rng.js';
import { KINDS, defineKinds, definePlacer, defineAbility, emit, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, sayUnbidden } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { heldTorch, looseIn, kindOf as itemKind, gain, canCarry, worn, atOf } from '../items/api.js';
import { apply } from '../body/api.js';
import { gs, rs } from './state.js';
import { animalsIn, isWater, groundAt } from './animal.js';
import { land, tell } from './blows.js';

const T = () => TEXT.animals;
const rng = (g) => rngOf(g, 'animals.small');
const WET = ['shallowWater', 'deepWater', 'runningWater', 'foulWater', 'strongWater', 'mud'];

defineKinds('small', [
  { key: 'leeches', color: 'red', rule: 'fasten', on: ['shallowWater', 'deepWater', 'foulWater', 'mud', 'reeds'], chance: 1 / 6, holds: 150, item: 'leeches',
    effect: { line: 'pale', does: 'adds', much: 1, long: { dose: 250 }, else: { line: 'strength', does: 'takes', much: 1, long: { dose: 250 } } } },
  { key: 'mosquitoes', color: 'white', rule: 'swarm', on: ['shallowWater', 'deepWater', 'foulWater', 'mud', 'reeds'], chance: 1 / 10, rider: 1 / 10, item: 'mosquitoes', flier: true,
    effect: { line: 'ague', does: 'sets', much: 'plain', long: 'healed', hold: 8, source: 'mosquitoes', else: { line: 'weakness', does: 'adds', much: 1, long: 'healed', source: 'ague' } } },
  { key: 'fleas', color: 'flesh', rule: 'fleas', on: ['straw', 'bed'], chance: 1 / 4, item: 'fleas', flier: true,
    effect: { line: 'lousy', does: 'sets', much: 'slight', long: 'healed', source: 'fleas', else: { line: 'rest', does: 'takes', much: 'slight' } } },
  { key: 'flies', color: 'violet', rule: 'flies', on: [], item: 'flies', flier: true },
  { key: 'bees', color: 'light-yellow', rule: 'nest', on: ['hive', 'gardenPlants'], chance: 0.15, item: 'bees', flier: true,
    effect: { line: 'hp', does: 'takes', much: 1 } },
  { key: 'hornets', color: 'red', rule: 'nest', on: ['hive'], chance: 0.35, item: 'hornets', flier: true,
    effect: { line: 'poisoned', does: 'sets', much: 'plain', long: { dose: 100 }, source: 'hornets', else: { line: 'hp', does: 'takes', much: 2 } } },
  { key: 'beetles', color: 'black', rule: 'stay', on: ['bones'], item: 'beetles' },
  { key: 'ants', color: 'deep-blue', rule: 'ants', on: ['antHeap'], every: 50, item: 'ants' },
  { key: 'scorpions', color: 'deep-yellow', rule: 'stay', on: ['sand', 'bareRock', 'rubble', 'scree'], item: 'scorpions',
    effect: { line: 'poisoned', does: 'sets', much: 'plain', long: { dose: 150 }, source: 'scorpions', else: { line: 'hp', does: 'takes', much: 2 } } },
  { key: 'lanternWorms', color: 'light-yellow', rule: 'glow', on: ['grass', 'moss'], glow: 0.5, item: 'lanternWorms' },
  { key: 'hangedSpiders', color: 'violet', rule: 'web', on: ['web', 'roots'], respun: 100, item: 'hangedSpiders' },
  { key: 'danceSpiders', color: 'deep-yellow', rule: 'bite', on: ['sand', 'saltCrust', 'hotGround'], chance: 1, item: 'danceSpiders',
    effect: { line: 'dance', does: 'sets', much: 'heavy', long: { dose: 100 }, source: 'danceSpiders', else: { line: 'mood', does: 'sets', much: 0.7 } } },
  { key: 'circleWorms', color: 'white', rule: 'stay', on: ['grass', 'rubble', 'bareRock'], item: 'circleWorms' },
  { key: 'nakedSnails', color: 'black', rule: 'stay', on: ['mud', 'moss', 'reeds', 'roots'], item: 'nakedSnails' },
  { key: 'cicadas', color: 'light-blue', rule: 'stay', on: ['grass', 'gardenPlants', 'hotGround'], item: 'cicadas', flier: true },
  { key: 'eels', color: 'light-blue', rule: 'stay', on: ['shallowWater', 'deepWater'], item: 'eels' },
  { key: 'fish', color: 'light-blue', rule: 'stay', on: ['shallowWater', 'deepWater', 'runningWater'], item: 'fish' },
  { key: 'roundFish', color: 'light-yellow', rule: 'glow', on: ['deepWater', 'shallowWater'], glow: 0.5, item: 'roundFish' },
  { key: 'constantFish', color: 'light-blue', rule: 'hold', on: ['runningWater', 'deepWater'], chance: 1 / 8, item: 'constantFish',
    effect: { line: 'animals.held', does: 'sets', much: 2 } },
  { key: 'coldWorms', color: 'white', rule: 'stay', on: ['ash', 'hotGround', 'embers'], item: 'coldWorms' },
  { key: 'lovers', color: 'violet', rule: 'cling', on: ['crystalWall', 'crystal', 'shards'], chance: 1, item: 'lovers', every: 50,
    effect: { line: 'love', does: 'takes', much: 1, source: 'lovers' } },
  { key: 'poorMoths', color: 'flesh', rule: 'stay', on: ['closet', 'chest'], item: 'poorMoths', flier: true },
]);
const rowOf = (p) => KINDS.small[p.kind];

// The patches of a room: [{ kind, x, y, n, found, ... }]; x, y null: over all the room's own ground.
export const smallIn = (room) => room?.sys?.animals?.small ?? [];

// Does patch p cover square i of its room?
function covers(room, p, i) {
  const { size } = terrainGrid(room.t);
  if (p.x != null) return chebyshev(p.x, p.y, i % size, Math.floor(i / size)) <= (p.reach ?? 0);
  const on = rowOf(p)?.on ?? [];
  return !on.length || on.includes(groundAt(room, i)) || on.includes(room.t[i]);
}

// { small: kind, at?: [x, y], reach?: squares round it, n?: helpings, holds?: helpings, every?:
// turns, found?: true }: a patch of small things, on a square (and as far round it as `reach`) or
// over all the ground of the room that its kind keeps to.
definePlacer('small', (level, room, put) => {
  const row = KINDS.small[put.small];
  if (!row) throw new Error(`level ${level.depth}: no small thing "${put.small}"`);
  const n = put.n ?? 4;
  rs(room).small.push({
    kind: put.small,
    x: put.at ? put.at[0] : null,
    y: put.at ? put.at[1] : null,
    reach: put.reach ?? 0,
    n,
    holds: put.holds ?? n,
    every: put.every ?? 300,
    since: 0,
    found: !!put.found,
    web: row.rule === 'web',
  });
});

// ---- what they do, each turn, in the room you are in ------------------------------------------------

// Smoke or a flame keeps the fliers off: a lit torch in your hand, a fire in the room.
const smoke = (g, room) => !!heldTorch(g)?.lit || Object.values(room.fire ?? {}).some((n) => n > 0);
// What eats insects in the room halves the biting ones (the small toad, the birds, the bats).
const eaters = (room) => animalsIn(room).filter((a) => !a.asleep && KINDS.creatures[a.kind]?.eatsInsects).length;
// Your legs covered (pants, a wrap) halve the leeches.
const legsCovered = (g) => g.items.some((it) => atOf(it) === 'worn' && KINDS.items[it.key]?.on === 'legs');

const here = (g) => {
  const room = currentRoom(g);
  return { room, i: terrainGrid(room.t).idx(g.x, g.y) };
};

const RULES = {
  // leeches: in their water, onto you, 3 at most; each takes blood while it holds, then lets go full
  fasten(g, room, p, ev) {
    const { i } = here(g);
    if (!covers(room, p, i) || !(WET.includes(groundAt(room, i)) || isWater(room, i)) || p.n <= 0) return;
    if (smoke(g, room) && heldTorch(g)?.lit) return;
    const G = gs(g);
    const on = G.on.filter((o) => o.kind === p.kind).length;
    if (on >= CONFIG.animals.onYouMost) return;
    const c = rowOf(p).chance * (legsCovered(g) ? 0.5 : 1);
    if (!chance(rng(g), c)) return;
    p.n--;
    p.found = true;
    const n = (G.leeches = (G.leeches ?? 0) + 1);
    G.on.push({ kind: p.kind, since: g.turn, until: g.turn + rowOf(p).holds, room: room.id, depth: room.depth });
    land(g, g, { ...rowOf(p).effect, source: `leech${n}`, else: { ...rowOf(p).effect.else, source: `leech${n}` } }, ev, null);
    tell(g, T().log.leech, 'bad');
  },
  // mosquitoes: in their room, now and then a bite; one in ten brings the ague
  swarm(g, room, p, ev) {
    if (p.n <= 0 || smoke(g, room)) return;
    const c = rowOf(p).chance / (1 + eaters(room));
    if (!chance(rng(g), c)) return;
    p.found = true;
    sayUnbidden(g, 'animals.mosquito', T().log.mosquito);
    if (chance(rng(g), rowOf(p).rider)) land(g, g, rowOf(p).effect, ev, null);
  },
  // fleas: standing or sleeping in their den, they pass to you
  fleas(g, room, p, ev) {
    const { i } = here(g);
    if (!covers(room, p, i) || p.n <= 0 || gs(g).on.some((o) => o.kind === 'fleas')) return;
    if (!chance(rng(g), rowOf(p).chance)) return;
    p.found = true;
    gs(g).on.push({ kind: 'fleas', since: g.turn, until: Infinity, room: room.id, depth: room.depth });
    land(g, g, rowOf(p).effect, ev, null);
    sayUnbidden(g, 'animals.itch', T().log.itch);
  },
  // hornets, bees: whatever comes within a square of their nest is stung; smoke quiets them
  nest(g, room, p, ev) {
    if (p.n <= 0 || smoke(g, room) || p.x == null) return;
    if (chebyshev(p.x, p.y, g.x, g.y) > 1 || !chance(rng(g), rowOf(p).chance)) return;
    p.found = true;
    land(g, g, rowOf(p).effect, ev, null);
    tell(g, T().log.stings[p.kind] ?? T().log.stings.hornets, 'bad');
  },
  // a web across a corner: walked through, it is gone, unseen; spun again later
  web(g, room, p) {
    if (!p.web) {
      if (++p.since >= rowOf(p).respun) {
        p.web = true;
        p.since = 0;
      }
      return;
    }
    if (p.x != null && g.x === p.x && g.y === p.y) {
      p.web = false;
      p.since = 0;
    }
  },
  // lovers: onto who crosses their square; each takes a love every 50 turns, and bursts after 3
  cling(g, room, p, ev) {
    if (p.n <= 0 || p.x == null || g.x !== p.x || g.y !== p.y) return;
    p.n--;
    p.found = true;
    gs(g).on.push({ kind: 'lovers', since: g.turn, until: Infinity, took: 0, room: room.id, depth: room.depth });
    tell(g, T().log.lovers, 'bad');
  },
  // the constant fish: in running or deep water, one may cling, and you are held a while
  hold(g, room, p, ev) {
    const { i } = here(g);
    if (!covers(room, p, i) || !isWater(room, i) || p.n <= 0 || !chance(rng(g), rowOf(p).chance)) return;
    p.found = true;
    land(g, g, rowOf(p).effect, ev, null);
  },
  // dance spiders: the bare foot on their hole is bitten
  bite(g, room, p, ev) {
    if (p.n <= 0 || p.x == null || g.x !== p.x || g.y !== p.y) return;
    if (worn(g).some((w) => w?.feet)) return;
    p.found = true;
    land(g, g, rowOf(p).effect, ev, null);
  },
};

// Each turn: the patches of the room you are in act on you; what is on you takes its due and lets
// go; flies gather where something has lain dead 100 turns; ants carry off food lying in their
// room; a patch comes back a helping at a time while its level is healthy (life's health decides,
// when it comes: 'animals.regrow' may say no).
on('turn.animals', (g, ev) => {
  if (!g.level || !g.body) return;
  const room = currentRoom(g);
  for (const p of smallIn(room)) RULES[rowOf(p)?.rule]?.(g, room, p, ev);
  const G = gs(g);
  // on you
  for (const o of G.on.slice()) {
    if (o.kind === 'lovers' && g.turn - o.since > 0 && (g.turn - o.since) % (KINDS.small.lovers.every ?? 50) === 0) {
      apply(g, g, KINDS.small.lovers.effect, { ev });
      if (++o.took >= 3) G.on.splice(G.on.indexOf(o), 1);
      continue;
    }
    if (o.kind === 'leeches' && heldTorch(g)?.lit) o.until = g.turn;
    if (g.turn >= o.until) {
      G.on.splice(G.on.indexOf(o), 1);
      if (o.kind === 'leeches') tell(g, T().log.leechGoes, 'plain');
    }
  }
  for (const r of g.level.rooms) {
    const list = rs(r).small;
    // flies on the dead in the open
    for (const c of r.corpses ?? []) {
      c.lay = (c.lay ?? 0) + 1;
      if (c.lay === 100 && !list.some((p) => p.kind === 'flies' && p.x === c.x && p.y === c.y)) {
        list.push({ kind: 'flies', x: c.x, y: c.y, reach: 1, n: 2, holds: 4, every: 100, since: 0, found: false });
        c.flies = true;
        emit('animals.flies', g, r, c, ev);
      }
    }
    for (const p of list) {
      const row = rowOf(p);
      // ants: food lying in their room goes, now and then
      if (row?.rule === 'ants' && g.turn % (row.every ?? 50) === 0) {
        const it = looseIn(r).find((t) => itemKind(t.key) === 'food');
        if (it) {
          looseIn(r).splice(looseIn(r).indexOf(it), 1);
          p.took = [...(p.took ?? []), it];
        }
      }
      // coming back
      if (p.n < p.holds && ++p.since >= p.every) {
        p.since = 0;
        if (!regrowRefused(g, r, p)) p.n++;
      }
    }
  }
}, { order: 15 });
// What refuses a patch its regrowth (a barren level: part 05 rule 86): life answers 'animals.regrow'.
function regrowRefused(g, room, p) {
  let no = false;
  emit('animals.regrow', g, room, p, () => {
    no = true;
  });
  return no;
}

// A faint glow in the dark: lantern worms in their grass, the round fish in still water.
on('lights', (g, room) => {
  const out = [];
  const { size } = terrainGrid(room.t);
  for (const p of smallIn(room)) {
    const row = rowOf(p);
    if (row?.rule !== 'glow' || p.n <= 0) continue;
    if (p.x != null) out.push({ x: p.x, y: p.y, reach: row.glow });
    else {
      for (let i = 0; i < room.t.length; i++) if (covers(room, p, i) && (i + room.key) % 5 === 0) out.push({ x: i % size, y: Math.floor(i / size), reach: row.glow });
    }
  }
  return out;
});

// ---- finding them -----------------------------------------------------------------------------------
// Searching where you stand (part 04 rule 25): it is offered on any ground some kind of small thing
// keeps to, once for each ground of a room, whether anything is there or not, so that its being
// offered never gives away what is hidden. A patch on your square or beside it, or over the ground
// you stand on, shows itself; a helping comes with you if its kind is a thing you can carry (part 04
// and part 07's rows: `item`) and you have somewhere to put it; with nowhere to put it, it stays.
// Inspecting grass (life's ability) finds what keeps to grass the same way.
const keptTo = () => new Set(Object.values(KINDS.small).flatMap((r) => r.on ?? []));
const groundHere = (g) => {
  const { room, i } = here(g);
  return groundAt(room, i) === 'floor' && room.t[i] !== 'floor' ? room.t[i] : groundAt(room, i);
};
const searchKey = (g, ground) => `${g.depth}:${g.room}:${ground}`;
function findable(g) {
  const room = currentRoom(g);
  const { i } = here(g);
  for (const p of smallIn(room)) {
    if (p.found || p.n <= 0) continue;
    if (p.x != null ? chebyshev(p.x, p.y, g.x, g.y) <= 1 + (p.reach ?? 0) : covers(room, p, i) && (rowOf(p)?.on ?? []).includes(groundAt(room, i))) return p;
  }
  return null;
}
function search(g, ev) {
  const G = gs(g);
  (G.searched ??= {})[searchKey(g, groundHere(g))] = true;
  const p = findable(g);
  if (!p) return false;
  p.found = true;
  const row = rowOf(p);
  const name = T().small[p.kind] ?? p.kind;
  if (row.item && KINDS.items[row.item] && canCarry(g, row.item) && p.n > 0) {
    p.n--;
    gain(g, { key: row.item, alive: true }, T().log.found(name), 'good');
  } else tell(g, T().log.found(name), 'observe');
  if (row.rule === 'stay' && row.effect) land(g, g, row.effect, ev, null);
  emit('animals.foundSmall', g, currentRoom(g), p, ev);
  return true;
}
defineAbility({
  id: 'animals.search',
  color: 'light-green',
  order: 32,
  row: false,
  offered: (g) => {
    if (!g.level || g.depth === 0) return false;
    const ground = groundHere(g);
    return ground !== 'grass' && ground !== 'floor' && keptTo().has(ground) && !gs(g).searched?.[searchKey(g, ground)];
  },
  label: () => T().ability.search,
  run: (g, ev) => {
    if (!search(g, ev)) tell(g, T().log.foundNothing, 'plain');
    endTurn(g, ev);
  },
});
// inspecting the grass (life's) finds what keeps to the grass you stand in
on('afterAct', (g, a, ev) => {
  if (a?.type === 'ability' && a.id === 'inspect' && g.level && groundHere(g) === 'grass') search(g, ev ?? []);
});

// What the sense page may hear and feel of the small things in a room (environment reads it):
// mosquitoes over the water, hornets at a nest, cicadas in the light.
export const smallHeard = (room) => smallIn(room).filter((p) => p.n > 0 && ['swarm', 'nest'].includes(rowOf(p)?.rule)).map((p) => p.kind);
export const onYou = (g) => gs(g).on.slice();
