// The golden toad: the one animal (F2 makes the creature kind table and many animals to a room).
// A room holds one animal for now (`room.toad`). Asleep, walking into it opens its page and its
// song; awake and against you, it chases and bites, and walking into it is a blow. Woken by you
// (its song, a blow, noise) it is hostile, whatever it was about, and stays awake until it has not
// seen you for CONFIG.animals.toad.sleepsAfter turns ("it should take much longer for monsters to
// fall asleep again", decision 193). With a life of its own (life's day) it wakes by itself when it
// is hungry, calm, and reads "awake" or "eating".

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS, isStep } from '../../path.js';
import { chance, pick } from '../../rng.js';
import { defineOccupant, definePage, defineRun, emit, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say } from '../../core/log.js';
import { los } from '../../fov.js';
import { endTurn, checkDeath } from '../../core/turn.js';
import { currentRoom, masks, mayStand, nearestFree } from '../../core/world.js';
import { sightFrom } from '../../core/sight.js';
import { openEvent, prose, paragraphs } from '../../core/pages.js';
import { readout, groundWord } from '../../core/observe.js';
import { attack } from '../body/api.js';
import { wearWorn } from '../items/api.js';
import { lives, stirs, calmDown, liveOn } from '../life/api.js';
import { stepToward } from './move.js';

const T = () => CONFIG.animals.toad;

// The animals of a room, and the one on a square.
export const animalsIn = (room) => (room?.toad ? [room.toad] : []);
export const animalAt = (room, x, y) => {
  const t = room.toad;
  return t && t.x === x && t.y === y ? t : null;
};
// Awake and against you: a calm one, going about its day, is not.
export const isHostile = (t) => !t.asleep && !t.calm;
export const hostileIn = (g, room) => animalsIn(room).some(isHostile);

// What its food has made of it: its hp whole, and its chance to hit.
export const maxHpOf = (toad) => T().hp + (toad.vigour ?? 0) * CONFIG.life.day.hp;
const hitChance = (toad) => T().hits + (toad.vigour ?? 0) * CONFIG.life.day.hits;

// Woken by you: hostile, whatever it was about.
export function wakeAnimal(g, toad) {
  toad.asleep = false;
  toad.calm = false;
  toad.sawAt = g.turn;
}

// It takes dmg; at none left it dies, and its corpse keeps its key (the `kill` hooks).
export function woundAnimal(g, room, toad, dmg, ev) {
  toad.hp -= dmg;
  if (toad.hp > 0) return;
  room.toad = null;
  emit('kill', g, { kind: 'goldenToad', record: toad, room, x: toad.x, y: toad.y }, 'g', ev);
  say(g, TEXT.animals.log.toadDies, 'good');
  ev.push({ type: 'kill', x: toad.x, y: toad.y });
}

function bites(g, toad, ev) {
  const hit = chance(g.rng, hitChance(toad));
  const dmg = hit ? T().damage : 0;
  ev.push({ type: 'attack', by: 'toad', x: g.x, y: g.y, hit, dmg });
  if (!hit) {
    say(g, TEXT.animals.log.toadMisses, 'plain');
    return false;
  }
  g.hp -= dmg;
  // The blow that kills you says only that you die: two statuses at most.
  if (g.hp > 0) say(g, TEXT.animals.log.toadHits(dmg), 'bad');
  if (g.hp > 0) wearWorn(g, CONFIG.items.wears.struck);
  return true;
}

// The toad's turn, in whatever room it is. Asleep, it does nothing: only its page, a blow, noise
// or (with a life of its own) hunger wakes it. Returns true if it hit you.
function toadTurn(g, room, toad, ev) {
  const here = room === currentRoom(g);
  const alive = lives(g, toad);
  if (alive) stirs(g, toad);
  if (!toad.asleep && !toad.calm && g.turn - (toad.sawAt ?? g.turn) >= T().sleepsAfter) {
    toad.stirred = false;
    toad.lastSeen = null;
    if (alive) calmDown(toad);
    else toad.asleep = true;
  }
  if (toad.asleep) return false;
  if (toad.calm) {
    liveOn(g, room, toad);
    return false;
  }
  const m = masks(g, room);
  if (here && los(m.opaque, toad.x, toad.y, g.x, g.y)) {
    toad.lastSeen = { x: g.x, y: g.y };
    toad.sawAt = g.turn;
    if (isStep(m.corner, toad.x, toad.y, g.x, g.y)) return bites(g, toad, ev);
    stepToward(g, room, toad, g.x, g.y);
    return false;
  }
  if (toad.lastSeen) {
    const moved = stepToward(g, room, toad, toad.lastSeen.x, toad.lastSeen.y);
    if (!moved || (toad.x === toad.lastSeen.x && toad.y === toad.lastSeen.y)) toad.lastSeen = null;
    return false;
  }
  // in a room you are not in, from its own chances, so it changes none of yours
  const rng = here ? g.rng : rngOf(g, 'life');
  if (chance(rng, T().wander)) {
    const options = NEIGHBOURS.map(([dx, dy]) => [toad.x + dx, toad.y + dy]).filter(
      ([x, y]) => isStep(m.corner, toad.x, toad.y, x, y) && mayStand(g, room, x, y, toad),
    );
    if (options.length) [toad.x, toad.y] = pick(rng, options);
  }
  return false;
}

// Every animal on the floor acts, wherever you are. The first blow that kills you ends it.
on('turn.animals', (g, ev, t) => {
  for (const toad of g.level.rooms.map((r) => r.toad).filter(Boolean)) {
    const room = g.level.rooms.find((r) => r.toad === toad);
    if (!room) continue;
    if (toadTurn(g, room, toad, ev)) t.hit = true;
    if (checkDeath(g, ev)) return;
  }
});

// From another room, back to its own, if nothing else is in it; where it slept, or the nearest
// free square to it.
function goesHome(g, room) {
  const t = room.toad;
  t.lastSeen = null;
  const home = g.level.rooms[t.homeRoom ?? room.id] ?? room;
  if (home !== room && !home.toad) {
    room.toad = null;
    home.toad = t;
    t.x = -1; // nowhere yet: put where it slept, below
    room = home;
  }
  t.goal = null;
  if (t.x === t.home.x && t.y === t.home.y) return;
  const best = mayStand(g, room, t.home.x, t.home.y, t) ? [t.home.x, t.home.y] : nearestFree(g, room, t.home.x, t.home.y, t);
  if (best) [t.x, t.y] = best;
  else if (t.x < 0) [t.x, t.y] = [t.home.x, t.home.y];
}

// When you die, the toad goes back to where it slept, still awake and bloodthirsty: "the toad
// should be awake and bloodthirsty when you come back" (decision 191). One going about its own
// day, calm or asleep, stays as it is. (Before you wake, as built.)
on('died', (g) => {
  const tr = g.level.toadRoom;
  for (const room of g.level.rooms) {
    const t = room.toad;
    if (!t) continue;
    if (lives(g, t) ? isHostile(t) : room.id === tr) goesHome(g, room);
  }
}, { order: -10 });

// Noise: a sleeping animal in the room may wake.
on('heard', (g, noise) => {
  const room = currentRoom(g);
  const toad = room.toad;
  if (!toad || !toad.asleep || !chance(g.rng, CONFIG.noiseWakes)) return;
  wakeAnimal(g, toad);
  if (sightFrom(g, room)[terrainGrid(room.t).idx(toad.x, toad.y)]) say(g, TEXT.animals.log.toadWakes, 'plain');
});

// Holding on it: "toad", "wounded" once it has lost any hp, "weakened" or "grown" by what it has
// found to eat; sleeping, hostile, or, woken by itself, "awake" or "eating"; its ground. Never what
// it carries ("you only see the locket on the toad when you walk into it, never through
// observation").
function toadReadout(g, room, i) {
  const t = room.toad;
  const r = TEXT.readout;
  let who = TEXT.animals.who.toad;
  if (t.vigour) who = r.modified(t.vigour < 0 ? r.modifier.weakened : r.modifier.grown, who);
  if (t.hp < maxHpOf(t)) who = r.modified(r.modifier.wounded, who);
  const doing = t.asleep ? r.doing.asleep : !t.calm ? r.doing.hostile : t.eating ? r.doing.eating : r.doing.awake;
  return { key: 'toad', unit: null, list: [readout('readout.toad', [who, doing, groundWord(room, i)])] };
}

defineOccupant({
  layer: 'animal',
  order: 20,
  blocks: true,
  at: (g, room, x, y) => animalAt(room, x, y),
  all: (g, room) => animalsIn(room),
  // drawn only in true sight
  seen: (g, room, i, vis, shown, rec) => !!rec && !!vis[i],
  view: (g, room, toad) => ({ kind: 'toad', asleep: toad.asleep, glyph: { char: 't', ink: 'toad', size: 'medium' } }),
  readout: (g, room, i) => toadReadout(g, room, i),
  hostile: (g, room, toad) => isHostile(toad),
  // walking into it asleep opens its page: a travel takes its last step into it
  meet: (g, room, toad) => !!toad?.asleep,
  // Into the toad asleep: its page, and no turn (decision 155). Awake: a blow, and a turn.
  bump: (g, room, toad, ev) => {
    if (toad.asleep) return openToad(g, ev);
    attack(g, room, toad, ev);
    endTurn(g, ev);
  },
});

// Its page: its song is not heard yet: "listen more" brings it (December 2). "you cannot talk to
// it"; you can listen, and attack it.
export function openToad(g, ev) {
  openEvent(g, { id: 'toad', title: TEXT.animals.title.toad, passages: paragraphs(TEXT.animals.toad.opening), heard: 0, over: false }, ev);
}
definePage('toad', {
  fright: CONFIG.body.mood.pages.toad,
  options: (g, e) => (e.over ? [] : [
    { label: TEXT.animals.toad.listen, kind: 'action', run: 'listen' },
    { label: TEXT.animals.toad.attack, kind: 'action', run: 'attack' },
  ]),
});

// The first listen: you get closer, and its first verse. Then the old song, a verse a listen, and
// the listen after the last wakes it ("bring back the old song", December 2). A verse is one
// paragraph, in quotation marks, its lines close together.
defineRun('listen', (g, e) => {
  const W = TEXT.animals.toad;
  const toad = currentRoom(g).toad;
  e.heard++;
  e.now = 0;
  const verse = (n) => W.verses[n].map((t) => ({ ...prose(t), look: 'close' }));
  if (e.heard === 1) e.passages = [[prose(W.closer)], verse(0)];
  else if (e.heard === 2) {
    e.passages = [verse(1), [prose(W.stirs)]];
    if (toad) toad.stirred = true;
  } else if (e.heard === 3) e.passages = [[prose(W.growls)], verse(2)];
  else {
    e.passages = paragraphs(W.wakes);
    if (toad) wakeAnimal(g, toad);
    e.over = true;
  }
});

// The page closes and you strike it.
defineRun('attack', (g, e, o, ev) => {
  const room = currentRoom(g);
  g.event = null;
  if (room.toad) attack(g, room, room.toad, ev);
  endTurn(g, ev);
});
