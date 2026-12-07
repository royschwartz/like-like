// Carrying (November 28, December 1): "there are extra large items, large, medium, and small ,
// and tiny", "small you can put in your pockets if you have them", "weapons are too big for
// pockets, you need to find a holster/scabbard + a belt or a backpack", "so you can only carry
// one weapon at a time. torch counts as weapon"; then "holsters can hold a medium size items like
// most weapons and a torch - so not spear", "the belt + holster allows you to carry a medium
// sized object. pockets allow you to hold certain small objects and many tiny". Each thing you
// carry is somewhere (`at`): in your hands, which hold one thing; in a pocket, one small thing or
// a few tiny ones each; in a holster, one medium thing, while you wear a belt; in a pack; or
// worn. What has nowhere to go stays where it is. The pockets, belt, holsters and pack come from
// what you wear (its row's `gives`). Claude's rules.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { gone } from './condition.js';
import { layDown } from './ground.js';

const C = () => CONFIG.items.carry;
export const rowOf = (key) => KINDS.items[key] ?? null;
export const sizeOf = (key) => rowOf(key)?.size ?? 'medium';
// What wearing it gives, or null: it is not worn.
const givesRow = (key) => rowOf(key)?.gives ?? null;
// What kind of thing it is: 'weapon', 'clothing', 'armor', ...; null for none.
export const kindOf = (key) => rowOf(key)?.kind ?? null;
export const isClothing = (key) => kindOf(key) === 'clothing';
// Items that can be held: the weapons, and the torch (November 28), one at a time.
export const isWeapon = (key) => kindOf(key) === 'weapon';
// Where on you a piece of clothing is worn: one thing to each place.
export const onOf = (key) => rowOf(key)?.on ?? key;
// Where a thing is; one without a place (made by a test) is kept.
export const atOf = (it) => it.at ?? (it.inHand ? 'hand' : 'kept');
// How many pockets a piece of clothing has: its own number, or its kind's (December 4: "amount
// of pocket and pocket size may differ").
export const pocketsOf = (it) => it.pockets ?? givesRow(it.key)?.pockets ?? 0;
// What a thing you wear gives: its kind's, with its own pockets; ruined, nothing at all.
function givesOf(it) {
  const base = givesRow(it.key);
  if (!base || gone(it)) return {};
  return { ...base, pockets: pocketsOf(it), pocketSize: it.pocketSize ?? 'plain' };
}
// What you wear gives, a record a thing.
export const worn = (g) => g.items.filter((it) => atOf(it) === 'worn').map(givesOf);

// Where each kind of thing may go, in the order it goes there. Clothing goes on, if you have
// nothing on there, or else is carried as anything else its size is (December 4: "clothing worn
// [or not]").
export function placesFor(key) {
  if (givesRow(key)) return ['worn', 'hand', 'pack'];
  const size = sizeOf(key);
  if (size === 'extra large') return [];
  if (size === 'tiny') return ['pocket', 'hand', 'pack'];
  if (size === 'small') return C().notInPockets.includes(key) ? ['hand', 'pack'] : ['pocket', 'hand', 'pack'];
  if (size === 'medium') return ['hand', 'holster', 'pack'];
  return ['hand', 'pack'];
}

// How much each place holds, by what you wear. Your pockets: how many small things they hold
// between them (`small`), and how many tiny ones the pockets too small for anything else hold
// (`tiny`), by each pocket's size.
export function capacity(g) {
  const on = worn(g);
  const sum = (k) => on.reduce((n, w) => n + (w[k] ?? 0), 0);
  const { pocketHolds, tinyInSmallPocket } = C();
  const pocket = { small: 0, tiny: 0 };
  for (const w of on) {
    const each = pocketHolds[w.pocketSize] ?? 1;
    pocket.small += (w.pockets ?? 0) * each;
    if (!each) pocket.tiny += (w.pockets ?? 0) * tinyInSmallPocket;
  }
  return {
    hand: C().hands,
    pocket,
    holster: on.some((w) => w.belt) ? sum('holsters') : 0,
    pack: sum('pack'),
    kept: Infinity,
  };
}

// Whether these things go together in a place that holds `cap`: one each, but in pockets tiny
// things go many to the room of one small thing, and into pockets too small for anything else.
export function holds(cap, at, keys) {
  if (at !== 'pocket') return keys.length <= cap[at];
  const tiny = keys.filter((k) => sizeOf(k) === 'tiny').length;
  const small = keys.length - tiny;
  return small <= cap.pocket.small && tiny <= cap.pocket.tiny + (cap.pocket.small - small) * C().tinyPerPocket;
}

// Whether `key` fits in place `at` beside what is there now, `but` aside. Worn: with nothing
// else on in the same place (one shirt, one pair of pants).
export function fits(g, at, key, but = null) {
  if (at === 'worn') return !g.items.some((it) => it !== but && atOf(it) === 'worn' && onOf(it.key) === onOf(key));
  const there = g.items.filter((it) => it !== but && atOf(it) === at).map((it) => it.key);
  return holds(capacity(g), at, [...there, key]);
}

// Where a thing would go if you took it now, or null: nowhere.
export const placeFor = (g, key) => placesFor(key).find((at) => fits(g, at, key)) ?? null;
export const canCarry = (g, key) => !!placeFor(g, key);
export const held = (g) => g.items.find((it) => atOf(it) === 'hand') ?? null;
export const hasItem = (g, key) => g.items.some((it) => it.key === key);
// The rope you carry: the first, or null.
export const ropeCarried = (g) => g.items.find((it) => it.key === 'rope') ?? null;
// Where what is in your hands could go out of them, `free` (a place it might leave) aside, or
// null. Never onto you: clothing is put on by choosing to.
export const putAwayTo = (g, it, free = null) => placesFor(it.key).find((at) => at !== 'hand' && at !== 'worn' && fits(g, at, it.key, free)) ?? null;
// Where a thing you wear goes when it comes off, or null.
export const takeOffTo = (g, it) => placesFor(it.key).find((at) => at !== 'worn' && fits(g, at, it.key)) ?? null;

// A thing's name: what kind of thing it is, plainly ("shirts will be shirts, pants will be
// pants", December 4). How it is is not in its name.
export const nameOf = (it) => TEXT.items.thing[it.key];

// You gain an item: it goes with what you carry, and the log says so, its name underlined, which
// opens its page (November 23: "objects that you gain that are noted in the status should be
// underlined"). Whatever you gain comes unlit, and where it goes.
export function gain(g, it, text, kind = 'plain') {
  const { inHand, x, y, at, lit, ...rest } = it;
  const place = placeFor(g, rest.key) ?? 'kept';
  g.items.push({ ...rest, at: place, inHand: place === 'hand' });
  say(g, text, kind).item = it.key;
}

// A thing you carry, out of what you carry.
export function removeItem(g, it) {
  const k = g.items.indexOf(it);
  if (k >= 0) g.items.splice(k, 1);
}

// After something worn comes off: what no longer fits where it is (a pocket, a holster, a pack
// that went with it) goes to the first other place it fits, or is put down where you stand.
export function resettle(g) {
  const cap = capacity(g);
  for (const at of ['pocket', 'holster', 'pack']) {
    const stay = [];
    for (const it of g.items.filter((x) => atOf(x) === at)) {
      if (holds(cap, at, [...stay, it.key])) {
        stay.push(it.key);
        continue;
      }
      const to = placesFor(it.key).find((p) => p !== at && p !== 'worn' && fits(g, p, it.key));
      if (to) {
        Object.assign(it, { at: to, inHand: to === 'hand' });
        continue;
      }
      g.items.splice(g.items.indexOf(it), 1);
      const { inHand, at: _, lit, ...rest } = it;
      layDown(currentRoom(g), rest, g.x, g.y);
      // two lines an action at most: what took it off has said its own
      if (canSay(g, TEXT.items.log.drops(nameOf(it)))) say(g, TEXT.items.log.drops(nameOf(it)), 'plain');
    }
  }
}
