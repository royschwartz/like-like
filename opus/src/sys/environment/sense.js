// Sense (December 3): "I want to have a sense ability that opens up a subpage when you use it": a
// page of four paragraphs, "sight / sounds / smell / feel of air". Later that day: "we should
// change things when you sense you get ambient details not so much descriptions of what is the
// room": each paragraph is what the place is like to that sense, the room's own line and what
// carries in from next door (a sound and moving air, with their side; smells, with none), and
// never what stands in the room. A sentence he has not written yet, a slot in the text, is left
// off the page, and so is a paragraph with nothing in it.
//
// "sensing should also create a screen of different color. rooms project a color which can clue
// you into things": the page is the colour its room projects, worked out from the room as it is
// when you sense (senseColor), so every room has one, and it changes as the room does.

import { CONFIG } from '../../config.js';
import { TEXT, isSlot } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { defineAbility, definePage } from '../../core/hooks.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, grassOf } from '../../core/world.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { animalsIn, isHostile } from '../animals/api.js';
import { wormsIn } from '../life/api.js';

// His "room/passage": a room whose open ground is one square wide all along, nowhere two squares
// across both ways, is a passage.
function spaceOf(room) {
  const { size, idx } = terrainGrid(room.t);
  const open = (x, y) => room.t[idx(x, y)] !== 'wall' && room.t[idx(x, y)] !== 'void';
  for (let y = 1; y + 1 < size - 1; y++) {
    for (let x = 1; x + 1 < size - 1; x++) {
      if (open(x, y) && open(x + 1, y) && open(x, y + 1) && open(x + 1, y + 1)) return 'room';
    }
  }
  return 'passage';
}

// The four paragraphs of the room you are in: each a list of sentences, in order, slots and all
// (sensePage leaves those off). Which sounds, smells and air carry into a room, and from which
// side, is set where the floor is made (room.sense), until what makes them is in the game ("at
// some point in the dungeon there will be a vent and air flows from room to room").
function senseParts(g) {
  const S = TEXT.environment.sense;
  const room = currentRoom(g);
  const { id, rumble, faint, breeze } = room.sense ?? {};
  const own = S.room[id] ?? (room.style === 'tiled' ? S.room.top : S.room.cave);
  const sight = own.sight && !isSlot(own.sight) ? own.sight : null;
  const space = S.space[spaceOf(room)];
  // his line for a room below stands in for a cave's own sight until it has one; a built (tiled)
  // room is not blasted out of rock, so it has none until its own is written
  const rock = room.style === 'tiled' ? null : S.rock(space);
  return {
    sight: [sight ?? rock],
    sounds: rumble ? [S.rumble(S.side[rumble])] : [own.silence],
    smell: [own.smell, faint ? S.faint : null],
    feel: [own.feel, breeze ? S.breeze(S.side[breeze]) : null],
  };
}

// What can be true of a room, by the names CONFIG.environment.sense.projects puts in order and
// gives a colour: the first that is true of the room now is its colour, else `bare`. So the
// colour is a clue to what is there, seen or not.
const PROJECTS = {
  hostile: (room) => animalsIn(room).some(isHostile),
  animal: (room) => animalsIn(room).length > 0,
  glowing: (room) => room.t.some((t, i) => t === 'grass' && grassOf(room, i) === 'glowing'),
  worms: (room) => wormsIn(room) > 0 && room.t.includes('grass'),
  built: (room) => room.style === 'tiled',
  down: (room) => room.t.includes('stairs') || room.t.includes('hole'),
  up: (room) => room.t.includes('upstairs') || room.t.includes('rope') || !!room.holesAbove?.length,
  grass: (room) => room.t.includes('grass'),
  lantern: (room) => !!room.lanterns?.length,
};
export function senseColor(room) {
  const S = CONFIG.environment.sense;
  return S.projects.find(([what]) => PROJECTS[what]?.(room))?.[1] ?? S.bare;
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
export const worthSensing = (g) => currentRoom(g).sensedAs !== senseNow(g);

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
