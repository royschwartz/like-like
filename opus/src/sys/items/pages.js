// The inventory and an item's page (decisions 297, 306). The inventory is a page of what you
// carry, each thing followed by where it is, and broken or ruined if it is: "dagger [in hand,
// broken]" (December 4). Each opens its own page: its name, where it is, and what it is at once
// ("we are going to remove inspect option for items, they automatically get inspected but further
// details can be seen like this", December 3, "> inspect the stains"); then its choices: its
// details, equip or unequip if it can be held, put on or take off if it is worn, cut (a whole
// rope, with a blade), throw, drop.

import { TEXT } from '../../text.js';
import { definePage, defineRun, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { openEvent, prose, paragraphs, eventOptions } from '../../core/pages.js';
import { atOf, isWeapon, isClothing, onOf, held, putAwayTo, takeOffTo, pocketsOf, nameOf, hasItem, resettle } from './carry.js';
import { hasCondition, gone, goneWord, conditionOf, brokenWord } from './condition.js';
import { layDown } from './ground.js';
import { burnWord } from './torch.js';
import { canCut, cutRope, yardsOf } from './rope.js';
import { startAim } from './throw.js';

// Where a thing you carry is, in the inventory's words (December 1: "sneakers [worn]", "[in
// holster]", "[in pocket]", "this applies to all items and clothing"), or null.
const placeWord = (it) => TEXT.menu.at[atOf(it)] ?? null;
// What goes in a thing's brackets where it is listed: where it is, and broken or ruined if it is
// (December 4: "dagger [in hand, broken]"), or null.
export const stateWords = (it) => [placeWord(it), brokenWord(it)].filter(Boolean).join(', ') || null;

// The further details of a thing, by its key: each a choice on its page (TEXT.items.detail).
const DETAILS = { stainedShirt: ['stains'] };

// A shirt and a pair of pants are told apart by their pockets: how many, and their size when it
// is not the plain one (December 4; his "3 pockets").
const BY_POCKETS = new Set(['shirt', 'pants']);
function whatItIs(it) {
  const S = TEXT.items.slot;
  if (it.key === 'rope') return S.rope(yardsOf(it));
  if (BY_POCKETS.has(it.key)) {
    const size = S.pocketSize[it.pocketSize];
    return pocketsOf(it) ? S.pockets(pocketsOf(it), size ? `${size} ` : '') : S.noPockets;
  }
  const burn = it.key === 'torch' ? burnWord(it) : null;
  return burn ? `${S.torch}. ${burn}` : S[it.key];
}

// What it is, a paragraph a line: what it is, then the condition it is in, for what wears
// (December 4: "you'll see the details about and then what kind of condition it's in").
function described(it) {
  const how = hasCondition(it.key) ? [gone(it) ? goneWord(it) : TEXT.items.inCondition(conditionOf(it))] : [];
  return [whatItIs(it), ...how];
}

// An item's page's passages: its name, where it is (in brackets, which the screen puts round it),
// what it is, and what each detail looked at on this visit (`seen`) says.
function itemPassages(it, shown = true, seen = {}) {
  const place = placeWord(it);
  return [
    [prose(nameOf(it))],
    ...(place ? [[{ text: place, song: false, bracket: true }]] : []),
    ...(shown ? paragraphs(described(it)) : []),
    ...(DETAILS[it.key] ?? []).filter((d) => seen[d]).map((d) => [prose(TEXT.items.detail[d].says)]),
  ];
}

// ---- the inventory -----------------------------------------------------------------------------

export function openInventory(g, ev, cursor = 0) {
  openEvent(g, { id: 'inventory', passages: [[prose(TEXT.button.inventory)]] }, ev);
  g.event.cursor = cursor;
}
definePage('inventory', {
  options: (g) => g.items.map((it, i) => ({ label: nameOf(it), kind: 'item', run: 'item', arg: i, place: stateWords(it) })),
});
defineRun('item', (g, e, o, ev, i) => {
  e.cursor = i;
  openItem(g, o.arg, ev);
  g.event.parentEvent = e;
});

// Opening an item's page shows what it is at once (December 3).
export function openItem(g, i, ev) {
  const it = g.items[i];
  openEvent(g, { id: 'item', item: i, shown: true, seen: {}, passages: itemPassages(it) }, ev);
}

// The underlined name of a gained item, tapped in the log: its page. Nothing if you no longer
// have it.
export function openGained(g, key, ev) {
  const i = g.items.findIndex((it) => it.key === key);
  if (i < 0) return false;
  openItem(g, i, ev);
  return true;
}
// a gained thing's name in the log, underlined while you still have it
on('logLink', (g, key) => ({ key, name: TEXT.items.thing[key], held: hasItem(g, key) }));

// ---- an item's page ------------------------------------------------------------------------------

definePage('item', {
  options: (g, e) => {
    const it = g.items[e.item];
    const list = [];
    const I = TEXT.items.item;
    // its further details, each until it has been looked at on this visit
    for (const d of DETAILS[it?.key] ?? []) if (!e.seen?.[d]) list.push({ label: TEXT.items.detail[d].ask, kind: 'action', run: 'detail', arg: d });
    if (isWeapon(it?.key)) {
      // put away only where there is somewhere to put it (December 1)
      const inHands = atOf(it) === 'hand';
      if (!inHands || putAwayTo(g, it)) list.push({ label: inHands ? I.unequip : I.equip, kind: 'action', run: 'equip' });
    }
    // clothing goes on, and comes off where there is somewhere for it (December 4)
    if (isClothing(it?.key)) {
      const worn = atOf(it) === 'worn';
      if (!worn || takeOffTo(g, it)) list.push({ label: worn ? I.takeOff : I.putOn, kind: 'action', run: 'dress' });
    }
    // a whole rope, with a blade to cut it (December 3)
    if (canCut(g, it)) list.push({ label: I.cut, kind: 'action', run: 'cut' });
    // what you wear is not thrown, but is put down as anything is (December 4)
    if (it && atOf(it) !== 'worn') list.push({ label: I.throw, kind: 'action', run: 'throw' });
    if (it) list.push({ label: I.drop, kind: 'action', run: 'drop' });
    return list;
  },
});

defineRun('detail', (g, e, o) => {
  // what it says goes under what the thing is
  const before = e.passages.length;
  (e.seen ??= {})[o.arg] = true;
  e.passages = itemPassages(g.items[e.item], true, e.seen);
  e.now = before;
  e.cursor = Math.min(e.cursor, eventOptionsCount(g) - 1);
});
defineRun('equip', (g, e) => {
  const it = g.items[e.item];
  if (it && isWeapon(it.key)) wield(g, it);
  e.passages = itemPassages(it, true, e.seen);
  e.now = e.passages.length;
});
defineRun('dress', (g, e) => {
  const it = g.items[e.item];
  dress(g, it);
  e.passages = itemPassages(it, true, e.seen);
  e.now = e.passages.length;
  e.cursor = 0;
});
defineRun('throw', (g, e) => startAim(g, e.item));
defineRun('drop', (g, e, o, ev) => drop(g, e.item, ev));
defineRun('cut', (g, e, o, ev) => cutRope(g, e.item, ev));

// How many choices the open page has now (for keeping its cursor on one).
const eventOptionsCount = (g) => eventOptions(g).length;

// A weapon into your hands, what was there going where it was, or anywhere else it fits; or out of
// them, into a holster or the pack (or wherever it fits), if one has room. What it said, or null.
export function wield(g, it) {
  const name = nameOf(it);
  let line;
  if (atOf(it) === 'hand') {
    const to = putAwayTo(g, it);
    if (!to) return null;
    Object.assign(it, { at: to, inHand: false });
    delete it.lit; // a torch goes out when it leaves your hands
    line = TEXT.items.log.putAway(name);
  } else {
    const other = held(g);
    const from = atOf(it);
    if (other) {
      // what is in your hands goes where this was, or anywhere else it fits
      const to = from === 'kept' ? 'kept' : putAwayTo(g, other, it);
      if (!to) {
        say(g, TEXT.items.log.handsFull, 'plain');
        return TEXT.items.log.handsFull;
      }
      Object.assign(other, { at: to, inHand: false });
      delete other.lit;
    }
    Object.assign(it, { at: 'hand', inHand: true });
    line = TEXT.items.log.inHand(name);
  }
  say(g, line, 'plain');
  return line;
}

// Put it down where you stand, or as near as it may lie. What you wear comes off and goes down too
// (December 4: "clothing can be dropped on the ground"), and what was in its pockets goes where
// else it fits on you, or down as well.
function drop(g, i, ev) {
  const it = g.items[i];
  if (!it) return;
  g.items.splice(i, 1);
  const { inHand, at, lit, ...rest } = it;
  layDown(currentRoom(g), rest, g.x, g.y);
  say(g, TEXT.items.log.drops(nameOf(it)), 'plain');
  if (at === 'worn') resettle(g);
  g.event = null;
  endTurn(g, ev);
}

// Clothing on and off (December 4: "clothing worn [or not]"). Put on, it goes where it is worn,
// and what you had on there comes off into the place this was (your hands). Taken off, it goes
// into your hands, or a pack; with nowhere for it, it stays on. Either way what your pockets no
// longer hold goes elsewhere or down at your feet. No turn, as equip takes none. Claude's rules.
function dress(g, it) {
  if (!it || !isClothing(it.key)) return;
  const name = nameOf(it);
  if (atOf(it) === 'worn') {
    const to = takeOffTo(g, it);
    if (!to) return say(g, TEXT.items.log.handsFull, 'plain');
    Object.assign(it, { at: to, inHand: to === 'hand' });
    say(g, TEXT.items.log.takeOff(name), 'plain');
  } else {
    const from = atOf(it);
    const on = g.items.find((o) => o !== it && atOf(o) === 'worn' && onOf(o.key) === onOf(it.key));
    if (on) Object.assign(on, { at: from, inHand: from === 'hand' });
    Object.assign(it, { at: 'worn', inHand: false });
    say(g, TEXT.items.log.putOn(name), 'plain');
  }
  resettle(g);
}
