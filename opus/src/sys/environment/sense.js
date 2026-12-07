// Sense (December 3): "I want to have a sense ability that opens up a subpage when you use it": a
// page of four paragraphs, "sight / sounds / smell / feel of air". Later that day: "we should
// change things when you sense you get ambient details not so much descriptions of what is the
// room": each paragraph is what the place is like to that sense, the room's own line and what
// carries in from next door (a sound and moving air, with their side; smells, with none), and
// never what stands in the room. A sentence he has not written yet, a slot in the text, is left
// off the page, and so is a paragraph with nothing in it.
//
// Part 01 rule 74: the lines are layered, and each shows the first that is written: what is in the
// room now (fire the sight, smoke or fume the smell, steam, dust or dead air the feel, marsh air in
// the dark the sight, a flood the sound); the room kind's own four; then the four of its level's
// first tendency. What carries in: the sound of what is next door, with its side (the young river
// is his rumble; the falls, a rift, the athanor, the echo, a machine running, something asleep are
// his to write); the draught, from its side (his breeze); a smell carried on it, with no side; what
// is heard from below an open hole.
//
// "sensing should also create a screen of different color. rooms project a color which can clue
// you into things": the page is the colour its room projects (rule 72), worked out from the room as
// it is when you sense (senseColor), so every room has one, and it changes as the room does.

import { CONFIG } from '../../config.js';
import { TEXT, isSlot } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineAbility, definePage } from '../../core/hooks.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { animalsIn, isHostile } from '../animals/api.js';
import { joined, levelOf, idx } from './state.js';
import { lets } from './passages.js';
import { burningIn } from './fire.js';
import { gasColor, puffs } from './gas.js';
import { roomLit } from './light.js';

// His "room/passage": a room whose open ground is one square wide all along, nowhere two squares
// across both ways, is a passage.
function spaceOf(room) {
  const { size, idx: at } = terrainGrid(room.t);
  const open = (x, y) => room.t[at(x, y)] !== 'wall' && room.t[at(x, y)] !== 'void' && !KINDS.terrain[room.t[at(x, y)]]?.solid;
  for (let y = 1; y + 1 < size - 1; y++) {
    for (let x = 1; x + 1 < size - 1; x++) {
      if (open(x, y) && open(x + 1, y) && open(x, y + 1) && open(x + 1, y + 1)) return 'room';
    }
  }
  return 'passage';
}

// The first of these that is written (not a slot), else the first (a slot, left off), else null.
const firstWritten = (...lines) => lines.find((l) => l && !isSlot(l)) ?? lines.find(Boolean) ?? null;

// What carries in from next door: sounds with their side, the draught's side, carried smells.
function fromNextDoor(g, room) {
  const S = TEXT.environment.sense;
  const level = levelOf(g, room);
  const sounds = [];
  for (const { d, pass, other } of joined(level, room)) {
    if (lets(pass, 'sound') === false || pass.kind === 'flooded') continue;
    const side = S.side[d];
    const heard = KINDS.rooms[other.kind]?.heard;
    if (heard === 'youngRiver') sounds.push(S.rumble(side));
    else if (heard && S.heard[heard]) sounds.push(S.heard[heard](side));
    if (animalsIn(other).some((a) => a.asleep)) sounds.push(S.heard.asleep(side));
  }
  const D = level.sys?.environment?.draught;
  const breeze = D?.through?.[room.id]?.from ?? null;
  const carried = [];
  if (D && D.path.includes(room.id)) {
    for (const id of D.path.slice(0, D.path.indexOf(room.id))) {
      const up = level.places[id];
      if (puffs(up, 'smoke') > 0) carried.push(S.carried.smoke);
      if (puffs(up, 'fume') > 0) carried.push(S.carried.fume);
      const smells = KINDS.rooms[up.kind]?.smells;
      if (smells && S.carried[smells]) carried.push(S.carried[smells]);
    }
  }
  return { sounds, breeze, carried };
}

// The four paragraphs of the room you are in: each a list of sentences, in order, slots and all
// (sensePage leaves those off).
function senseParts(g) {
  const S = TEXT.environment.sense;
  const room = currentRoom(g);
  const { id, rumble, faint, breeze } = room.sense ?? {};
  const own = S.room[id] ?? (room.style === 'tiled' ? S.room.top : S.room.cave);
  const tend = S.tendency[levelOf(g, room).tendency?.[0]] ?? {};
  const space = S.space[spaceOf(room)];
  // his line for the room under the chamber stands in for a plain cave's own sight until it has
  // one: that room's, and a room of no kind of its own. A kind with its own slots (the lake of
  // fire, deep water, the throne room...) waits for its own line, left off (review fixes: every
  // cave read as rock); a built (tiled) room is not blasted out of rock
  const rock = room.style !== 'tiled' && (id === 'first' || !S.room[id]) ? S.rock(space) : null;
  // what is in the room now
  const now = S.now;
  const dark = !roomLit(g, room);
  const fire = burningIn(room) > 0;
  const nowSight = fire ? now.fire.sight : puffs(room, 'marshAir') > 0 && dark ? now.marshAir.sight : null;
  const nowSmell = puffs(room, 'smoke') > 0 ? now.smoke.smell : puffs(room, 'fume') > 0 ? now.fume.smell : null;
  const nowFeel = puffs(room, 'steam') > 0 ? now.steam.feel : puffs(room, 'dust') > 0 ? now.dust.feel : puffs(room, 'deadAir') > 0 ? now.deadAir.feel : null;
  const nowSound = room.water?.trend ? now.flood.silence : null;
  const next = fromNextDoor(g, room);
  const sounds = [...(rumble ? [S.rumble(S.side[rumble])] : []), ...next.sounds].filter((l, k, all) => all.indexOf(l) === k);
  const below = room.hole && room.t[idx(room.hole.x, room.hole.y)] === 'hole' ? S.below : null;
  const air = [breeze, next.breeze].filter(Boolean).filter((s, k, all) => all.indexOf(s) === k).map((s) => S.breeze(S.side[s]));
  // the built sight line: his rock where nothing nearer is written
  const sight = nowSight && !isSlot(nowSight) ? nowSight : firstWritten(own.sight, tend.sight) ?? rock;
  return {
    sight: [isSlot(sight) ? rock ?? sight : sight],
    // what is heard from next door takes the place of the room's silence, once any of it is written
    sounds: nowSound ? [nowSound, ...sounds, below] : sounds.some((l) => !isSlot(l)) ? [...sounds, below] : [firstWritten(own.silence, tend.silence), ...sounds, below],
    smell: [firstWritten(nowSmell, own.smell, tend.smell), ...next.carried, faint ? S.faint : null],
    feel: [firstWritten(nowFeel, own.feel, tend.feel), ...air],
  };
}

// ---- the colour a room projects (rule 72) -----------------------------------------------------------
// What can be true of a room, by the names CONFIG.environment.sense.projects gives a colour: the first
// true of the room now, in rule 72's order, is its colour: a lord (the lords' to say, through
// `projectedBy`), something hostile, fire, a thick gas (its colour), an animal asleep or calm, the
// room kind's own colour, then the built fall-backs (a way down, a way up, grass, a lantern), else
// `bare`. So the colour is a clue to what is there, seen or not.
const PROJECTS = {
  hostile: (room) => animalsIn(room).some(isHostile),
  fire: (room) => burningIn(room) > 0,
  animal: (room) => animalsIn(room).length > 0,
  down: (room) => room.t.includes('stairs') || room.t.includes('hole') || room.t.includes('hatch') || room.t.includes('abyss'),
  up: (room) => room.t.includes('upstairs') || room.t.includes('rope') || !!room.holesAbove?.length,
  grass: (room) => room.t.includes('grass'),
  lantern: (room) => !!room.lanterns?.length,
};
const BY = [];
// Another system's colour for a room, first of all (part 06 rule 38: a lord in it, in a room joined
// to it, or about to appear in it): fn(room) => a colour name or null.
export function projectedBy(fn) {
  BY.push(fn);
}
export function senseColor(room) {
  const S = CONFIG.environment.sense;
  for (const fn of BY) {
    const c = fn(room);
    if (c) return c;
  }
  const colour = (what) => S.projects.find(([w]) => w === what)?.[1];
  for (const what of ['hostile', 'fire']) if (PROJECTS[what](room)) return colour(what);
  const gas = gasColor(room);
  if (gas) return gas;
  if (PROJECTS.animal(room)) return colour('animal');
  const kind = KINDS.rooms[room.kind]?.color;
  if (kind) return kind;
  return S.projects.find(([what]) => PROJECTS[what]?.(room) && !['hostile', 'fire', 'animal'].includes(what))?.[1] ?? S.bare;
}

// The page: a paragraph for each sense that has something written, its sentences together with
// full stops between them and none at the end.
function sensePage(g) {
  const parts = senseParts(g);
  return ['sight', 'sounds', 'smell', 'feel'].map((k) => parts[k].filter((s) => s && !isSlot(s)).join('. ')).filter(Boolean);
}

// What sensing here would show now: the page's colour and its paragraphs.
const senseNow = (g) => JSON.stringify([senseColor(currentRoom(g)), sensePage(g)]);

// Would sensing show you anything you haven't had from it here (December 5: "hide sense if sense
// would reveal nothing new")? Until you have sensed the room, and again when the page would not
// be the one you had.
// A page with no line written on it is nothing to sense (review fixes: a blank page in every
// built room).
export const worthSensing = (g) => sensePage(g).length > 0 && currentRoom(g).sensedAs !== senseNow(g);

// Sensing: a turn, quietly, then the page, unless the turn killed you or opened another page. The
// room keeps what its page was, so sense is offered only when it would show something new.
function senseRoom(g, ev) {
  const t = endTurn(g, ev, null, false);
  if (t.died || g.event) return;
  openEvent(g, { id: 'sense', color: senseColor(currentRoom(g)), passages: paragraphs(sensePage(g)) }, ev);
  currentRoom(g).sensedAs = senseNow(g);
}

// First in the star's list, and on the map at the start of wait's line (December 3), when it
// would show something new.
defineAbility({
  id: 'sense',
  color: 'deep-yellow', // receptive intelligence: taking in what the place gives
  order: 0,
  row: false,
  offered: worthSensing,
  label: () => TEXT.context.sense,
  run: (g, ev) => senseRoom(g, ev),
});
definePage('sense', {});
