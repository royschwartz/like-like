// Carrying (November 28, December 1): "there are extra large items, large, medium, and small ,
// and tiny", "small you can put in your pockets if you have them", "weapons are too big for
// pockets, you need to find a holster/scabbard + a belt or a backpack", "so you can only carry
// one weapon at a time. torch counts as weapon"; then "holsters can hold a medium size items like
// most weapons and a torch - so not spear", "the belt + holster allows you to carry a medium
// sized object. pockets allow you to hold certain small objects and many tiny". Each thing you
// carry is somewhere (`at`): in your hands, which hold one thing; in a pocket, one small thing or
// a few tiny ones each; in a holster, one medium thing that fits one, while you wear a belt; in the
// pack on your back, up to medium, six tiny counting as one, or on its outside straps, large; in
// the bag in your hand (a sack, a plastic bag, a cooler, a bucket), as its `inside`; or worn. What
// has nowhere to go stays where it is. The pockets, belt, holsters, pack and straps come from what
// you wear (its row's `gives`). Part 07 rules 8 to 13; Claude's rules where they leave a choice.
//
// Load (rule 17): the weights of all you carry and wear, added up. At strength times 0.4 you are
// burdened, and a step takes two turns; at strength times 0.8 you cannot walk until you put
// something down.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineAttribute, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { strength } from '../body/api.js';
import { gone } from './condition.js';
import { layDown } from './ground.js';

const C = () => CONFIG.items.carry;
export const rowOf = (key) => KINDS.items[key] ?? null;
export const sizeOf = (key) => rowOf(key)?.size ?? 'medium';
const SIZES = ['tiny', 'small', 'medium', 'large', 'extra large'];
const sizeRank = (s) => SIZES.indexOf(s);
// What wearing it gives, or null: it is not worn.
const givesRow = (key) => rowOf(key)?.gives ?? null;
// What kind of thing it is: 'weapon', 'clothing', 'armor', ...; null for none.
export const kindOf = (key) => rowOf(key)?.kind ?? null;
export const isClothing = (key) => kindOf(key) === 'clothing';
// Items that can be held: the weapons, and the torch (November 28), one at a time.
export const isWeapon = (key) => kindOf(key) === 'weapon';
// What is worn: clothing, armour and packs, each in its place.
export const isWearable = (key) => !!rowOf(key)?.on;
export const isPack = (key) => rowOf(key)?.on === 'back';
export const isBag = (key) => !!rowOf(key)?.bag;
// What holds things inside it (`inside`): a pack off your back, a bag, a box, a pouch, a jar.
export const isHolder = (key) => !!rowOf(key)?.holds || isPack(key);
export const tagsOf = (key) => rowOf(key)?.tags ?? [];
export const hasTag = (key, tag) => tagsOf(key).includes(tag);
// Where on you a piece of clothing is worn: one thing to each place.
export const onOf = (key) => rowOf(key)?.on ?? key;
// Where a thing is; one without a place (made by a test) is kept.
export const atOf = (it) => it.at ?? (it.inHand ? 'hand' : 'kept');
// How many pockets a piece of clothing has: its own number, or its kind's (December 4: "amount
// of pocket and pocket size may differ").
export const pocketsOf = (it) => it.pockets ?? givesRow(it.key)?.pockets ?? 0;
// What a thing you wear gives: its kind's, with its own pockets and holsters; ruined, nothing.
function givesOf(it) {
  const base = givesRow(it.key);
  if (!base || gone(it)) return {};
  return { ...base, pockets: pocketsOf(it), pocketSize: it.pocketSize ?? base.pocketSize ?? 'plain', holsters: it.holsters ?? base.holsters ?? 0, key: it.key };
}
// What you wear gives, a record a thing.
export const worn = (g) => g.items.filter((it) => atOf(it) === 'worn').map(givesOf);
// The pack on your back, or null.
export const packWorn = (g) => g.items.find((it) => atOf(it) === 'worn' && isPack(it.key)) ?? null;

// How big a thing is where it goes: clothing not worn folds into a pack or a bag as a medium thing;
// armour not worn is large (rule 11).
const foldedSize = (key) => (isClothing(key) ? 'medium' : sizeOf(key));

// Where each kind of thing may go, in the order it goes there. Clothing and a pack go on, if you
// have nothing on there (December 4: "clothing worn [or not]"); armour is put on by choosing to.
// Then the hands, a pocket or a holster by its size, the pack (up to medium) or a strap (large),
// and last the bag in your hand.
export function placesFor(key) {
  const row = rowOf(key);
  const size = sizeOf(key);
  if (size === 'extra large') return [];
  const out = [];
  if (row?.on && row.kind !== 'armor') out.push('worn');
  if (size === 'tiny' || size === 'small') {
    if (row?.pocket !== false && !C().notInPockets.includes(key)) out.push('pocket');
    out.push('hand');
  } else if (size === 'medium') {
    out.push('hand');
    if (row?.holster !== false) out.push('holster');
  } else out.push('hand');
  // never a pack in a pack or a bag (rule 11)
  if (!isPack(key) && !isBag(key)) {
    if (sizeRank(foldedSize(key)) <= sizeRank('medium')) out.push('pack');
    else if (row?.strap !== false) out.push('strap');
    out.push('bag');
  }
  return out;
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
    strap: sum('straps'),
    kept: Infinity,
  };
}

// Whether these things go together in a place that holds `cap`: one each, but in pockets tiny
// things go many to the room of one small thing, and into pockets too small for anything else;
// in a pack six tiny things count as one.
export function holds(cap, at, keys) {
  if (at === 'pocket') {
    const tiny = keys.filter((k) => sizeOf(k) === 'tiny').length;
    const small = keys.length - tiny;
    return small <= cap.pocket.small && tiny <= cap.pocket.tiny + (cap.pocket.small - small) * C().tinyPerPocket;
  }
  if (at === 'pack') {
    const tiny = keys.filter((k) => sizeOf(k) === 'tiny').length;
    return keys.length - tiny + Math.ceil(tiny / C().tinyPerPlace) <= cap.pack;
  }
  return keys.length <= (cap[at] ?? 0);
}

// ---- holders: what a bag, a box, a pouch, a jar or a pack off your back holds -----------------

// The room a thing takes in a holder: a tiny one a share of one small thing's, a medium one
// `big` (a plastic bag: two small or one medium).
function unitIn(h, key) {
  const size = foldedSize(key);
  if (size === 'tiny') return h.tiny ? h.count / h.tiny : h.upTo === 'tiny' ? 1 : 1 / C().tinyPerPlace;
  if (size === 'medium') return h.big ?? 1;
  return 1;
}
export const holdsOf = (key) => rowOf(key)?.holds ?? (isPack(key) ? { count: givesRow(key).pack, upTo: 'medium', open: !!givesRow(key).open } : null);
// Whether holder `box` (a thing you carry, or one lying) has room for one more `key`.
export function roomIn(box, key) {
  const h = holdsOf(box.key);
  if (!h || box.liquid?.doses || gone(box)) return false;
  if (isPack(key) || isBag(key) || key === box.key) return false;
  if (sizeRank(foldedSize(key)) > sizeRank(h.upTo ?? 'medium')) return false;
  const used = (box.inside ?? []).reduce((n, t) => n + unitIn(h, t.key), 0);
  return used + unitIn(h, key) <= h.count + 1e-9;
}
// The bag in your hand, if it is one.
export const bagHeld = (g) => {
  const it = held(g);
  return it && isBag(it.key) ? it : null;
};

// Whether `key` fits in place `at` beside what is there now, `but` aside. Worn: with nothing
// else on in the same place (one shirt, one pair of pants).
export function fits(g, at, key, but = null) {
  if (at === 'worn') return !g.items.some((it) => it !== but && atOf(it) === 'worn' && onOf(it.key) === onOf(key));
  if (at === 'bag') {
    const bag = bagHeld(g);
    return !!bag && bag !== but && roomIn(bag, key);
  }
  const there = g.items.filter((it) => it !== but && atOf(it) === at).map((it) => it.key);
  return holds(capacity(g), at, [...there, key]);
}

// Where a thing would go if you took it now, or null: nowhere.
export const placeFor = (g, key) => placesFor(key).find((at) => fits(g, at, key)) ?? null;
export const canCarry = (g, key) => !!placeFor(g, key);
export const held = (g) => g.items.find((it) => atOf(it) === 'hand') ?? null;
// Everything you carry, what is inside what you carry too.
export function everything(g) {
  const out = [];
  const walk = (list) => {
    for (const it of list) {
      out.push(it);
      if (it.inside?.length) walk(it.inside);
    }
  };
  walk(g.items);
  return out;
}
export const hasItem = (g, key) => everything(g).some((it) => it.key === key);
// The rope you carry: the first, or null.
export const ropeCarried = (g) => g.items.find((it) => it.key === 'rope') ?? null;
// Where what is in your hands could go out of them, `free` (a place it might leave) aside, or
// null. Never onto you: clothing is put on by choosing to.
export const putAwayTo = (g, it, free = null) => placesFor(it.key).find((at) => at !== 'hand' && at !== 'worn' && (at !== 'bag' || it !== bagHeld(g)) && fits(g, at, it.key, free)) ?? null;
// Where a thing you wear goes when it comes off, or null.
export const takeOffTo = (g, it) => placesFor(it.key).find((at) => at !== 'worn' && fits(g, at, it.key)) ?? null;

// A thing's name: what kind of thing it is, plainly ("shirts will be shirts, pants will be
// pants", December 4). How it is is not in its name.
export const nameOf = (it) => TEXT.items.thing[it.key];

// Put a thing (a record off you) at place `at` of yours: into the bag in your hand, or with what
// you carry. A pack put on brings out what it held.
export function placeOn(g, rest, at) {
  if (at === 'bag') {
    (bagHeld(g).inside ??= []).push(rest);
    return rest;
  }
  const it = { ...rest, at, inHand: at === 'hand' };
  g.items.push(it);
  if (at === 'worn' && isPack(it.key)) unpack(g, it);
  return it;
}

// You gain an item: it goes with what you carry, and the log says so, its name underlined, which
// opens its page (November 23: "objects that you gain that are noted in the status should be
// underlined"). Whatever you gain comes unlit but into your hands, and where it goes.
// With no `text`, nothing is said (a pile picked up says one line for all: ground.js).
export function gain(g, it, text, kind = 'plain') {
  const { inHand, x, y, at, lit, ...rest } = it;
  const place = placeFor(g, rest.key) ?? 'kept';
  const put = placeOn(g, rest, place);
  if (lit && place === 'hand') put.lit = lit;
  if (text != null) say(g, text, kind).item = it.key;
}

// A thing you carry, out of what you carry.
export function removeItem(g, it) {
  const k = g.items.indexOf(it);
  if (k >= 0) g.items.splice(k, 1);
}

// ---- the pack on your back -------------------------------------------------------------------

// A pack put on: what it held comes out onto you, in it or on its straps.
export function unpack(g, pack) {
  for (const t of pack.inside ?? []) {
    const { strap, ...rest } = t;
    g.items.push({ ...rest, at: strap ? 'strap' : 'pack', inHand: false });
  }
  delete pack.inside;
}
// A pack coming off: what is in it and on its straps goes with it (rule 11: a pack keeps what is
// in it when it is put down).
export function packUp(g, pack) {
  const going = g.items.filter((it) => atOf(it) === 'pack' || atOf(it) === 'strap');
  if (!going.length) return;
  pack.inside = going.map(({ at, inHand, lit, ...rest }) => (at === 'strap' ? { ...rest, strap: true } : rest));
  g.items = g.items.filter((it) => !going.includes(it));
}

// After something worn comes off: what no longer fits where it is (a pocket, a holster, a pack that
// went with it) goes to the first other place it fits, or is put down where you stand.
export function resettle(g) {
  const cap = capacity(g);
  for (const at of ['pocket', 'holster', 'pack', 'strap']) {
    const stay = [];
    for (const it of g.items.filter((x) => atOf(x) === at)) {
      if (holds(cap, at, [...stay, it.key])) {
        stay.push(it.key);
        continue;
      }
      const to = placesFor(it.key).find((p) => p !== at && p !== 'worn' && fits(g, p, it.key));
      if (to && to !== 'bag') {
        Object.assign(it, { at: to, inHand: to === 'hand' });
        continue;
      }
      g.items.splice(g.items.indexOf(it), 1);
      const { inHand, at: _, lit, ...rest } = it;
      if (to === 'bag') {
        placeOn(g, rest, 'bag');
        continue;
      }
      layDown(currentRoom(g), rest, g.x, g.y);
      // two lines an action at most: what took it off has said its own
      if (canSay(g, TEXT.items.log.drops(nameOf(it)))) say(g, TEXT.items.log.drops(nameOf(it)), 'plain');
    }
  }
}

// ---- load -------------------------------------------------------------------------------------

// What a thing weighs, with what is inside it: its row's weight, a bucket full of liquid more.
export function weightOf(it) {
  const row = rowOf(it.key);
  let w = row?.weight ?? 0;
  if (it.key === 'bucket' && it.liquid?.doses) w += CONFIG.items.load.fullBucket;
  for (const t of it.inside ?? []) w += weightOf(t);
  return w;
}
export const loadOf = (g) => g.items.reduce((n, it) => n + weightOf(it), 0);
const strengthOf = (g) => (g.body ? strength(g) : g.str ?? 10);
export const isBurdened = (g) => loadOf(g) >= strengthOf(g) * CONFIG.items.load.burdened - 1e-9;
export const isStuck = (g) => loadOf(g) >= strengthOf(g) * CONFIG.items.load.stuck - 1e-9;

// Burdened, a step takes two turns; too heavy, you cannot walk (said once in the action you try).
on('stepTurns', (g) => (isBurdened(g) ? CONFIG.items.load.burdenedTurns : 1));
// The body asks whether a step is hard for its energy (part 08 B2): burdened, it is (wave A merge).
on('burdened', (g) => (isBurdened(g) ? true : null));
on('blocks', (g, room, x, y, who) => {
  if (who !== g || !isStuck(g)) return false;
  (g.sys.items ??= {}).triedHeavy = true;
  return true;
});
on('afterAct', (g) => {
  if (!g.sys.items?.triedHeavy) return;
  g.sys.items.triedHeavy = false;
  if (canSay(g, TEXT.items.log.tooHeavy)) say(g, TEXT.items.log.tooHeavy, 'plain');
});
// "burdened" on the attributes page, with what ails you (rule 78)
defineAttribute({ order: 85, lines: (g) => (isBurdened(g) ? [{ text: TEXT.items.state.burdened }] : []) });
