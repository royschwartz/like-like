// The chest and the closet (November 28, December 1): walked into, each opens its page, what it
// holds listed to take, and "put items back" (December 3: "you should have the option to put
// items back in a closet/ chest as well as take them"). The closet stays open once you have walked
// into it.
//
// Pushing and pulling (November 28): "you can also pull and push objects like the chest". Beside a
// thing that moves, straight on (not from a corner), you can push it and pull it, only the way you
// stand to it ("you should only be able to push pull things in the direction you are", December
// 3). Pushing moves it one square straight away from you, and you step into the square it was in
// ("when you push you move into the space the object was in"). Pulling, you step straight back and
// it comes after you, into the square you were in. It goes only onto open ground with nothing on
// it, never into a wall; and over the hole, which it covers and never falls down (December 6: "I
// should be able to push large objects over holes, they will cover the hole. not fall in"). A
// covered hole is the thing's square, and the hole again once the thing is off it; pushed on from
// over the hole, the thing goes and you stay, the open hole before you (Claude's ruling). Each is
// offered only while it can go. Each push or pull spends energy ("with effort").

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { OCCUPANTS, defineAbility, defineBump, definePage, defineRun, on } from '../../core/hooks.js';
import { say, canSay, statusLines } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, around, terrainKind, blockerAt, fxAt, moveFx, backTo } from '../../core/world.js';
import { openEvent, paragraphs, eventOptions } from '../../core/pages.js';
import { energyOf, spend } from '../body/api.js';
import { atOf, canCarry, gain, held, placesFor, nameOf, resettle, isPack, packUp } from './carry.js';
import { meetLock } from './keys.js';
import { brokenWord } from './condition.js';
import { pickUp } from './ground.js';
import { stateWords } from './pages.js';

const who = (what) => TEXT.readout.who[what];

// ---- their pages ---------------------------------------------------------------------------------

// The page of the chest or the closet on square (x, y) of the room you are in; it keeps which.
export function openChest(g, ev, x, y) {
  openEvent(g, { id: 'chest', title: who('chest'), passages: [], at: { x, y } }, ev);
}

// The closet (December 1: "add a closet to the chamber"): walked into, it opens, and stays open.
export function openCloset(g, ev, x, y) {
  const closet = fxAt(currentRoom(g), x, y);
  if (closet) closet.open = true;
  openEvent(g, { id: 'closet', title: who('closet'), passages: [], at: { x, y } }, ev);
}
// Locked (keys.js), its lock first: a key, a crowbar, an axe; with none, a line.
defineBump('chest', (g, room, x, y, ev) => (fxAt(room, x, y)?.locked ? meetLock(g, ev, { fx: true, x, y }, who('chest')) : openChest(g, ev, x, y))); // its page, no turn
defineBump('closet', (g, room, x, y, ev) => (fxAt(room, x, y)?.locked ? meetLock(g, ev, { fx: true, x, y }, who('closet')) : openCloset(g, ev, x, y))); // open, and its page, no turn

// The chest or closet a page is about.
const boxOf = (g, e) => (e?.at ? fxAt(currentRoom(g), e.at.x, e.at.y) : null);

// What it holds, listed, and blank if it is empty ("remove nothing. it should just be blank",
// December 3); and back the other way whenever you carry anything, what you wear too.
// A chest or a closet holds 8 things (part 07 rule 16).
const hasRoom = (g, e) => (boxOf(g, e)?.items ?? []).length < CONFIG.items.holderHolds;
const boxOptions = (g, e) => [
  ...(boxOf(g, e)?.items ?? []).map((it, i) => ({ label: nameOf(it), kind: 'item', run: 'fromChest', arg: i, place: brokenWord(it) })),
  ...(g.items.length && hasRoom(g, e) ? [{ label: TEXT.menu.putBack, kind: 'action', run: 'putBack' }] : []),
];
definePage('chest', { options: boxOptions });
definePage('closet', { options: boxOptions });

// What you carry, what you wear too, to put in it; it says what the page is for, under the name
// ("this should say something like put which back", December 4).
definePage('putBack', {
  options: (g) => g.items.map((it, i) => ({ label: nameOf(it), kind: 'item', run: 'intoBox', arg: i, place: stateWords(it) })),
});
defineRun('putBack', (g, e, o, ev, i) => {
  e.cursor = i;
  openEvent(g, { id: 'putBack', box: e.id, at: e.at, title: e.title, passages: paragraphs([TEXT.menu.putWhich]) }, ev);
  g.event.parentEvent = e;
});
defineRun('intoBox', (g, e, o) => {
  intoBox(g, e, o.arg);
  e.cursor = Math.min(e.cursor ?? 0, eventOptions(g).length - 1);
});
defineRun('fromChest', (g, e, o) => {
  fromBox(g, boxOf(g, e), who(e.id), o.arg);
  e.passages = [];
  e.cursor = Math.min(e.cursor, eventOptions(g).length - 1);
});

// Putting thing i you carry into the chest or the closet the page `e` is about: as it came, unlit,
// not in your hands. What you wear comes off and goes in too (December 3), and what was in its
// pockets or its holster goes where else it fits on you, or down at your feet.
function intoBox(g, e, i) {
  const it = g.items[i];
  const box = boxOf(g, e);
  const what = e.box;
  if (!it || !box || box.items.length >= CONFIG.items.holderHolds) return;
  if (isPack(it.key) && atOf(it) === 'worn') packUp(g, it);
  g.items.splice(g.items.indexOf(it), 1);
  const { inHand, at, lit, ...put } = it;
  box.items.push(put);
  say(g, TEXT.items.log.putIn(nameOf(it), who(what)), 'plain');
  if (atOf(it) === 'worn') resettle(g);
}

// Taking thing i from a chest or closet (box). With nowhere to carry it, what is in your hands
// goes in its place, if that frees your hands for it.
function fromBox(g, box, name, i) {
  if (!box) return;
  const items = box.items;
  const it = items[i];
  if (!it) return;
  if (!canCarry(g, it.key)) {
    const other = held(g);
    if (!other || !placesFor(it.key).includes('hand')) return say(g, TEXT.items.log.handsFull, 'plain');
    g.items.splice(g.items.indexOf(other), 1);
    const { inHand, at, lit, ...put } = other;
    items.splice(i, 1, put);
    // said with the taking only where the two fit in an action's two lines; else the taking alone
    const swap = TEXT.items.log.putIn(nameOf(other), name);
    if (canSay(g, swap) && g.said + statusLines(swap) + statusLines(TEXT.items.log.take(nameOf(it))) <= CONFIG.saysAtMost) say(g, swap, 'plain');
  } else items.splice(i, 1);
  gain(g, it, TEXT.items.log.take(nameOf(it)));
}

// The closet drawn open once walked into; each turned with its back to the wall (December 3).
on('cell', (g, room, i, cell) => {
  const t = room.t[i];
  if (t === 'closet') cell.open = !!room.fx?.[i]?.open;
  if (t === 'closet' || t === 'chest') cell.back = room.fx?.[i]?.back ?? 'n';
});

// ---- pushing and pulling -------------------------------------------------------------------------

// What can be pushed and pulled (December 3: "chest, closet, can be pushed pulled with effort"):
// the top room's chest and closet only; below it nothing heavy moves (part 01 rule 17, join ruling
// 32).
const MOVABLE = new Set(['chest', 'closet']);
const heavyMoves = (room) => room.depth === 0;

// The things that move beside you, straight on: [{ what, x, y }]. And the one of a kind, or null.
const movablesBeside = (g) => (heavyMoves(currentRoom(g)) ? around(currentRoom(g), g.x, g.y).filter((n) => n.straight && MOVABLE.has(n.t)).map((c) => ({ what: c.t, x: c.x, y: c.y })) : []);
const movableBeside = (g, what) => movablesBeside(g).find((m) => m.what === what) ?? null;

// Can a thing be moved onto (x, y)? `you`: your square counts as free (you are leaving it).
function openForThing(g, room, x, y, you = false) {
  const { idx, size } = terrainGrid(room.t);
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  const t = room.t[idx(x, y)];
  if (t !== 'floor' && t !== 'grass' && t !== 'hole') return false; // not a wall; the hole it covers
  if (x === g.x && y === g.y && !you) return false;
  // nothing on it: no animal, nothing lying there, no corpse
  return !OCCUPANTS.some((occ) => occ.layer !== 'you' && occ.at(g, room, x, y));
}

// Where a push or a pull would take it, and you: null if it can't go. Always the way you stand to
// it: a push straight away from you, a pull straight back toward you.
function shovePlan(g, mode, what) {
  const room = currentRoom(g);
  const thing = movableBeside(g, what);
  if (!thing) return null;
  const [dx, dy] = [thing.x - g.x, thing.y - g.y];
  if (mode === 'push') {
    // you step into its square as it goes, unless that is the hole it was covering
    const to = { x: thing.x + dx, y: thing.y + dy };
    if (!openForThing(g, room, to.x, to.y)) return null;
    const overHole = fxAt(room, thing.x, thing.y)?.under === 'hole';
    return { thing, to, you: overHole ? { x: g.x, y: g.y } : { x: thing.x, y: thing.y } };
  }
  const you = { x: g.x - dx, y: g.y - dy };
  const { idx, size } = terrainGrid(room.t);
  if (you.x < 0 || you.y < 0 || you.x >= size || you.y >= size) return null;
  const ground = terrainKind(room.t[idx(you.x, you.y)]);
  if (!ground.walk || ground.bump || ground.passage) return null;
  if (blockerAt(g, room, you.x, you.y)) return null;
  const to = { x: g.x, y: g.y };
  if (!openForThing(g, room, to.x, to.y, true)) return null;
  return { thing, to, you };
}

function shove(g, mode, what, ev) {
  const plan = shovePlan(g, mode, what);
  if (!plan) return;
  // "with effort": too little energy left, and it doesn't move
  if (energyOf(g, g) < CONFIG.items.shove) return say(g, TEXT.items.log.spent, 'plain');
  spend(g, g, CONFIG.items.shove, mode);
  const room = currentRoom(g);
  const { thing, to, you } = plan;
  const box = fxAt(room, thing.x, thing.y); // the chest or the closet
  [g.x, g.y] = [you.x, you.y];
  say(g, (mode === 'push' ? TEXT.items.log.push : TEXT.items.log.pull)(who(thing.what)), 'plain');
  ev.push({ type: mode, x: to.x, y: to.y });
  moveFx(room, box, to.x, to.y);
  backTo(room, box); // its back to the wall it is against now, if any
  pickUp(g, room);
  endTurn(g, ev);
}

// Each thing beside you, each way it can go now: a pull in the first place of the row and a push
// in the second, whichever comes first (December 6).
for (const [mode, color] of [['push', 'red'], ['pull', 'flesh']]) {
  defineAbility({
    id: mode,
    color, // a push: activity, the animal, effort away from you; a pull: the human, the living body
    order: 60,
    slot: mode === 'push' ? 'second' : 'first',
    offered: (g) => movablesBeside(g).map((t) => (shovePlan(g, mode, t.what) ? t.what : null)),
    label: (g, what) => TEXT.items.ability[mode](who(what)),
    run: (g, ev, what) => shove(g, mode, what, ev),
  });
}
