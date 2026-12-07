// The inventory and an item's page (decisions 297, 306). The inventory is a page of what you
// carry, each thing followed by where it is, and broken or ruined if it is: "dagger [in hand,
// broken]" (December 4). Each opens its own page: its name, where it is, and what it is at once
// ("we are going to remove inspect option for items, they automatically get inspected but further
// details can be seen like this", December 3, "> inspect the stains"); one more line where a thing
// holds something or runs down (part 07 rule 6: how far a light has burned, a battery's lights, the
// doses in a vessel, food half eaten, stale or spoiled); then its condition. Then its choices: its
// details; what a bag or a box holds, each taken out by pressing it, and putting a thing in; equip
// or unequip if it is held; put on or take off if it is worn; each module's own (lights, the rope,
// vessels, food, tools: `addItemChoices`); throw; drop.

import { TEXT } from '../../text.js';
import { definePage, defineRun, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { openEvent, prose, paragraphs, eventOptions } from '../../core/pages.js';
import {
  rowOf, atOf, isWeapon, isWearable, isPack, isBag, isHolder, onOf, held, putAwayTo, takeOffTo, pocketsOf,
  nameOf, hasItem, resettle, roomIn, gain, placeFor, placeOn, packUp, unpack, fits,
} from './carry.js';
import { hasCondition, gone, goneWord, conditionOf, brokenWord } from './condition.js';
import { layDown } from './ground.js';
import { yardsOf } from './rope.js';
import { ITEM_CHOICES, MORE_LINES, STATE_WORDS, BURN_WORDS, STARTS } from './registry.js';

// ---- words ------------------------------------------------------------------------------------

// Where a thing you carry is, in the inventory's words (December 1: "sneakers [worn]", "[in
// holster]", "[in pocket]", "this applies to all items and clothing"), or null.
const placeWord = (it) => TEXT.items.at[atOf(it)] ?? TEXT.menu.at[atOf(it)] ?? null;
// What goes in a thing's brackets where it is listed: where it is, broken or ruined if it is
// (December 4: "dagger [in hand, broken]"), and its other states; or null.
export const stateWords = (it) => [placeWord(it), brokenWord(it), ...STATE_WORDS.map((fn) => fn(it))].filter(Boolean).join(', ') || null;

// The further details of a thing, by its key: each a choice on its page (TEXT.items.detail).
const DETAILS = { stainedShirt: ['stains'] };

// A shirt and a pair of pants are told apart by their pockets: how many, and their size when it
// is not the plain one (December 4; his "3 pockets").
const BY_POCKETS = new Set(['shirt', 'pants']);
export function whatItIs(it) {
  const S = TEXT.items.slot;
  if (it.key === 'rope') return S.rope(yardsOf(it));
  if (BY_POCKETS.has(it.key)) {
    const size = S.pocketSize[it.pocketSize];
    const line = pocketsOf(it) ? S.pockets(pocketsOf(it), size ? `${size} ` : '') : S.noPockets;
    return it.thick ? `${line}. ${S.thick}` : line;
  }
  if (it.key === 'belt' && (it.holsters ?? 1) > 1) return S.twoHolsters;
  const own = typeof S[it.key] === 'function' ? S[it.key](it) : S[it.key];
  const burn = burnWordOf(it);
  return burn ? `${own}. ${burn}` : own;
}
// How far a light has burned or food been eaten (light.js, food.js), or null.
const burnWordOf = (it) => BURN_WORDS.map((fn) => fn(it)).find(Boolean) ?? null;

// What it is, a paragraph a line: what it is, the lines a thing that holds or runs down adds,
// then the condition it is in, for what wears (December 4: "you'll see the details about and then
// what kind of condition it's in").
function described(it) {
  const how = hasCondition(it.key) || (rowOf(it.key)?.glass && gone(it)) ? [gone(it) ? goneWord(it) : TEXT.items.inCondition(conditionOf(it))] : [];
  return [{ text: whatItIs(it), color: it.color ?? null }, ...MORE_LINES.flatMap((fn) => fn(it) ?? []), ...how.map((text) => ({ text }))];
}

// An item's page's passages: its name, where it is (in brackets, which the screen puts round it),
// what it is, and what each detail looked at on this visit (`seen`) says.
export function itemPassages(it, shown = true, seen = {}) {
  if (!it) return [];
  const place = placeWord(it);
  return [
    [prose(nameOf(it))],
    ...(place ? [[{ text: place, song: false, bracket: true }]] : []),
    ...(shown ? described(it).map((l) => [{ text: l.text, song: false, ...(l.color && { color: l.color }) }]) : []),
    ...(DETAILS[it.key] ?? []).filter((d) => seen[d]).map((d) => [prose(TEXT.items.detail[d].says)]),
  ];
}

// The colour a thing's name is written in where it is listed: a magic weapon's (rule 83), a book's
// cover, a vessel's contents.
export const colorOf = (it) => rowOf(it.key)?.magic?.color ?? it.color ?? (it.liquid?.doses ? it.liquid.color : null) ?? null;

// ---- the inventory -----------------------------------------------------------------------------

export function openInventory(g, ev, cursor = 0) {
  openEvent(g, { id: 'inventory', passages: [[prose(TEXT.button.inventory)]] }, ev);
  g.event.cursor = cursor;
}
const listItem = (it, run, arg) => {
  const color = colorOf(it);
  return { label: nameOf(it), kind: 'item', run, arg, place: stateWords(it), ...(color && { color }) };
};
definePage('inventory', {
  options: (g) => g.items.map((it, i) => listItem(it, 'item', i)),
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
// have it (in a bag, its bag's).
export function openGained(g, key, ev) {
  let i = g.items.findIndex((it) => it.key === key);
  if (i < 0) i = g.items.findIndex((it) => it.inside?.some((t) => t.key === key));
  if (i < 0) return false;
  openItem(g, i, ev);
  return true;
}
// a gained thing's name in the log, underlined while you still have it
on('logLink', (g, key) => ({ key, name: TEXT.items.thing[key], held: hasItem(g, key) }));

// ---- an item's page ------------------------------------------------------------------------------

// What may be held in the hands to be used: weapons, and lights, dynamite, bags, ladders, books.
export const holdable = (key) => isWeapon(key) || !!rowOf(key)?.light || !!rowOf(key)?.fuse || isBag(key) || !!rowOf(key)?.ladder || rowOf(key)?.kind === 'book';

definePage('item', {
  options: (g, e) => {
    const it = g.items[e.item];
    if (!it) return [];
    const list = [];
    const I = TEXT.items.item;
    // its further details, each until it has been looked at on this visit
    for (const d of DETAILS[it.key] ?? []) if (!e.seen?.[d]) list.push({ label: TEXT.items.detail[d].ask, kind: 'action', run: 'detail', arg: d });
    // what a holder holds, each taken out by pressing it; and putting a thing in (rule 11)
    if (isHolder(it.key) && !(isPack(it.key) && atOf(it) === 'worn')) {
      (it.inside ?? []).forEach((t, k) => list.push(listItem(t, 'fromHolder', k)));
      if (g.items.some((t) => t !== it && atOf(t) !== 'worn' && roomIn(it, t.key))) list.push({ label: I.putIn, kind: 'action', run: 'putInWhich' });
    }
    // the pack on your back: what is in it and on its straps, and putting a thing in
    if (isPack(it.key) && atOf(it) === 'worn') {
      g.items.forEach((t, k) => {
        if (atOf(t) === 'pack' || atOf(t) === 'strap') list.push(listItem(t, 'item', k));
      });
      if (g.items.some((t) => intoPackTo(g, t))) list.push({ label: I.putIn, kind: 'action', run: 'putInWhich' });
    }
    // a lit stick of dynamite is never put away (rule 87)
    if (holdable(it.key) && atOf(it) !== 'worn' && !(it.lit && rowOf(it.key)?.fuse && atOf(it) === 'hand')) {
      // put away only where there is somewhere to put it (December 1)
      const inHands = atOf(it) === 'hand';
      if (!inHands || putAwayTo(g, it)) list.push({ label: inHands ? I.unequip : I.equip, kind: 'action', run: 'equip' });
    }
    // clothing, armour and a pack go on, and come off where there is somewhere for it (December 4)
    if (isWearable(it.key)) {
      const worn = atOf(it) === 'worn';
      if (!worn || takeOffTo(g, it)) list.push({ label: worn ? I.takeOff : I.putOn, kind: 'action', run: 'dress' });
    }
    for (const c of ITEM_CHOICES) list.push(...(c.fn(g, e, it) ?? []));
    // what you wear is not thrown, but is put down as anything is (December 4)
    if (atOf(it) !== 'worn') list.push({ label: I.throw, kind: 'action', run: 'throw' });
    list.push({ label: I.drop, kind: 'action', run: 'drop' });
    return list;
  },
});

// The page of the item you are on is shown again, as it is now; gone, back to the inventory.
export function refreshItem(g, e) {
  if (g.event !== e) return;
  const it = g.items[e.item];
  if (!it) {
    g.event = e.parentEvent ?? null;
    return;
  }
  e.passages = itemPassages(it, true, e.seen);
  e.now = e.passages.length;
  e.cursor = Math.min(e.cursor ?? 0, Math.max(0, eventOptions(g).length - 1));
}

defineRun('detail', (g, e, o) => {
  // what it says goes under what the thing is
  const before = e.passages.length;
  (e.seen ??= {})[o.arg] = true;
  e.passages = itemPassages(g.items[e.item], true, e.seen);
  e.now = before;
  e.cursor = Math.min(e.cursor, eventOptionsCount(g) - 1);
});
defineRun('equip', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it || !holdable(it.key)) return;
  const from = atOf(it);
  wield(g, it);
  // out of a pack takes a turn (rule 13); the page stays, as it is now
  if (from === 'pack' && atOf(it) === 'hand') endTurn(g, ev);
  e.passages = itemPassages(it, true, e.seen);
  e.now = e.passages.length;
});
defineRun('dress', (g, e, o, ev) => {
  const it = g.items[e.item];
  dress(g, it, ev);
  if (g.event !== e) return;
  e.item = g.items.indexOf(it);
  refreshItem(g, e);
  e.cursor = 0;
});
defineRun('throw', (g, e) => STARTS.throw(g, e.item));
defineRun('drop', (g, e, o, ev) => drop(g, e.item, ev));


// How many choices the open page has now (for keeping its cursor on one).
const eventOptionsCount = (g) => eventOptions(g).length;

// ---- holders: taking out, putting in --------------------------------------------------------------

// Reaching into a bag takes a turn; a box, a pouch or a jar in your pocket is at hand (rule 13).
const reaches = (holder) => isBag(holder.key) || isPack(holder.key);

defineRun('fromHolder', (g, e, o, ev) => {
  const holder = g.items[e.item];
  const t = holder?.inside?.[o.arg];
  if (!t) return;
  holder.inside.splice(o.arg, 1);
  // the holder in your hand: what comes out goes anywhere else on you, never back into it
  const place = placeFor(g, t.key);
  if (!place || (place === 'bag' && holder === held(g))) {
    holder.inside.splice(o.arg, 0, t);
    say(g, TEXT.items.log.handsFull, 'plain');
    return;
  }
  gain(g, t, TEXT.items.log.take(nameOf(t)));
  if (reaches(holder)) endTurn(g, ev);
  e.item = g.items.indexOf(holder);
  refreshItem(g, e);
});

// Where a thing you carry would go into the pack on your back: the pack, or a strap; or null.
function intoPackTo(g, t) {
  if (atOf(t) === 'pack' || atOf(t) === 'strap' || atOf(t) === 'worn') return null;
  if (isPack(t.key) || isBag(t.key)) return null;
  const at = ['pack', 'strap'].find((p) => placeFor(g, t.key) === p || fitsThere(g, p, t));
  return at ?? null;
}
// carry.js's fits, for a place, the thing itself aside
const fitsThere = (g, at, t) => fits(g, at, t.key, t);

definePage('putIn', {
  options: (g, e) => {
    const holder = e.holder != null ? g.items[e.holder] : null;
    if (!holder) return [];
    const worn = isPack(holder.key) && atOf(holder) === 'worn';
    return g.items.flatMap((t, k) => {
      if (t === holder || atOf(t) === 'worn') return [];
      if (worn ? !intoPackTo(g, t) : !roomIn(holder, t.key)) return [];
      return [listItem(t, 'putInto', k)];
    });
  },
});
defineRun('putInWhich', (g, e, o, ev) => {
  openEvent(g, { id: 'putIn', holder: e.item, title: nameOf(g.items[e.item]), passages: paragraphs([TEXT.items.which.putIn]) }, ev);
  g.event.parentEvent = e;
});
defineRun('putInto', (g, e, o, ev) => {
  const holder = g.items[e.holder];
  const t = g.items[o.arg];
  if (!holder || !t) return;
  const worn = isPack(holder.key) && atOf(holder) === 'worn';
  if (worn) {
    const to = intoPackTo(g, t);
    if (!to) return;
    Object.assign(t, { at: to, inHand: false });
    delete t.lit;
  } else {
    if (!roomIn(holder, t.key)) return;
    g.items.splice(o.arg, 1);
    const { inHand, at, lit, ...rest } = t;
    (holder.inside ??= []).push(rest);
  }
  say(g, TEXT.items.log.putIn(nameOf(t), nameOf(holder)), 'plain');
  if (worn || reaches(holder)) endTurn(g, ev);
  // back to the holder's page, as it is now
  const parent = e.parentEvent;
  g.event = parent ?? null;
  if (parent?.id === 'item') {
    parent.item = g.items.indexOf(holder);
    refreshItem(g, parent);
  }
});

// ---- holding, wearing, putting down ---------------------------------------------------------------

// A thing into your hands, what was there going where it was, or anywhere else it fits; or out of
// them, into a holster or the pack (or wherever it fits), if one has room. What it said, or null.
export function wield(g, it) {
  const name = nameOf(it);
  let line;
  if (atOf(it) === 'hand') {
    const to = putAwayTo(g, it);
    if (!to) return null;
    if (to === 'bag') {
      removeFrom(g, it);
      placeOn(g, stripped(it), 'bag');
    } else Object.assign(it, { at: to, inHand: false });
    delete it.lit; // a light goes out when it is put away
    line = TEXT.items.log.putAway(name);
  } else {
    const other = held(g);
    const from = atOf(it);
    if (other) {
      // what is in your hands goes where this was, or anywhere else it fits
      const to = from === 'kept' ? 'kept' : putAwayTo(g, other, it);
      if (!to || to === 'bag') {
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
const removeFrom = (g, it) => {
  const k = g.items.indexOf(it);
  if (k >= 0) g.items.splice(k, 1);
};
const stripped = ({ inHand, at, lit, ...rest }) => rest;

// Put it down where you stand, or as near as it may lie. What you wear comes off and goes down too
// (December 4: "clothing can be dropped on the ground"), and what was in its pockets goes where
// else it fits on you, or down as well; a pack takes what is in it with it. A light that stays lit
// put down stays lit (rule 39).
export function drop(g, i, ev) {
  const it = g.items[i];
  if (!it) return;
  if (isPack(it.key) && atOf(it) === 'worn') packUp(g, it);
  g.items.splice(g.items.indexOf(it), 1);
  const { inHand, at, lit, ...rest } = it;
  const keepLit = lit && (rowOf(it.key)?.light?.stays || rowOf(it.key)?.fuse);
  layDown(currentRoom(g), keepLit ? { ...rest, lit } : rest, g.x, g.y);
  say(g, TEXT.items.log.drops(nameOf(it)), 'plain');
  if (at === 'worn') resettle(g);
  g.event = null;
  endTurn(g, ev);
}

// Clothing, armour and a pack on and off (December 4: "clothing worn [or not]"). Put on, it goes
// where it is worn, and what you had on there comes off into the place this was (your hands).
// Taken off, it goes into your hands, or a pack; with nowhere for it, it stays on. Either way what
// your pockets no longer hold goes elsewhere or down at your feet. No turn, as equip takes none;
// but leather armour, a mail shirt and a breastplate take their turns each way (rule 32). A pack
// put on brings out what it held; taken off, it keeps it. Claude's rules.
export function dress(g, it, ev = []) {
  if (!it || !isWearable(it.key)) return;
  const name = nameOf(it);
  const turns = rowOf(it.key)?.dress ?? 0;
  if (atOf(it) === 'worn') {
    const to = takeOffTo(g, it);
    if (!to) return say(g, TEXT.items.log.handsFull, 'plain');
    if (isPack(it.key)) packUp(g, it);
    if (to === 'bag') {
      removeFrom(g, it);
      placeOn(g, stripped(it), 'bag');
    } else Object.assign(it, { at: to, inHand: to === 'hand' });
    say(g, TEXT.items.log.takeOff(name), 'plain');
  } else {
    const from = atOf(it);
    const on = g.items.find((o) => o !== it && atOf(o) === 'worn' && onOf(o.key) === onOf(it.key));
    if (on) {
      if (isPack(on.key)) packUp(g, on);
      Object.assign(on, { at: from, inHand: from === 'hand' });
    }
    Object.assign(it, { at: 'worn', inHand: false });
    if (isPack(it.key)) unpack(g, it);
    say(g, TEXT.items.log.putOn(name), 'plain');
  }
  resettle(g);
  for (let k = 0; k < turns; k++) if (endTurn(g, ev).died) break;
}
