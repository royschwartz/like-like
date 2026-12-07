// The item kind table (ARCHITECTURE.md 4.3): every thing of part 07's catalogue (its tables A to M),
// one row a kind, the built rows among them. Its words are in text/items.js under the same key: its
// name in `thing`, what it is in `slot`. Numbers marked `~` in the spec are kept as guesses.
//
// kind: weapon ("torch counts as weapon"; a tool that strikes is a weapon drawn as a tool), armor,
// clothing, pack (packs, bags held in the hand, small holders), vessel, food, book, tool (rope,
// ladders, traps and dynamite are tools too), light, battery, material, none. The contract's kinds;
// how a thing lies on the ground is its glyph's character (part 07 rule 1): a weapon "↑", armour
// "[", clothing "c", a pack or a bag "(", a vessel "!", food "%", a book "?", a light "¤", a tool
// "/", the battery "±", a ladder drawing 33, a set trap "^".
// generic: one of many (December 4); the magic weapons, the golden key and the stained shirt are
// one of a kind. wears: it has a condition, good, fair, poor, then broken, or `ends: 'ruined'`.
// on: where it is worn, one thing to each place: head, face, body, over, arm, hands, waist, legs,
// feet, back. gives: what wearing it gives: { pockets, pocketSize, belt, holsters, pack, straps,
// open, feet, legs, cold, wet, gas, hands, falls, swim }. cover: blows turned, in a hundred (rule 29).
// blow: { kind, per }: a blow with it does your strength times `per`, rounded, at least 1; `shot`
// the same for what it shoots, and how often it lands; `throwBlow` thrown. use: the chance a blow
// that lands wears it a step; thrown: the chance a throw does (CONFIG.items.wears). tags: blade,
// point, blunt, reach, chops, clears, slow, thrown, ranged, magic. weight: rule 17. loud: rule 31.
// holster: false where a medium thing is too blocky for one; pocket: false where a small thing is
// too jagged; strap: false where a large thing never goes on a pack's strap. holds: what it holds,
// rule 11 and 12. glass: it breaks at once. burns: it burns. Sizes and numbers are part 07's.

import { defineKinds } from '../../core/hooks.js';

const ink = (char, i) => ({ char, ink: i });
const WEAPON = { kind: 'weapon', generic: true, wears: true };
const STEEL = ink('↑', 'steel');
const WOOD = ink('↑', 'wood');
const CHALK = ink('↑', 'chalk');
const ARMOUR = { kind: 'armor', generic: true, wears: true, size: 'large' };
const CLOTHING = { kind: 'clothing', generic: true, wears: true, ends: 'ruined', size: 'large', glyph: ink('c', 'chalk') };
const PACK = { kind: 'pack', generic: true, wears: true, ends: 'ruined', glyph: ink('(', 'wood') };
const VESSEL = { kind: 'vessel', generic: true, glyph: ink('!', 'chalk') };
const FOOD = { kind: 'food', generic: true, glyph: ink('%', 'chalk') };
const TOOL = { kind: 'tool', generic: true };
const BOOK = { kind: 'book', generic: true, wears: true, ends: 'ruined', burns: true, glyph: ink('?', 'chalk') };

// ---- A. ordinary weapons; the built sword, dagger, wooden spear and torch among them ------------
defineKinds('items', [
  { key: 'knife', ...WEAPON, size: 'small', tags: ['blade'], blow: { kind: 'sharp', per: 0.1 }, use: 0.02, thrown: 0.15, glyph: STEEL },
  { key: 'dagger', ...WEAPON, size: 'medium', tags: ['blade'], blow: { kind: 'sharp', per: 0.2 }, use: 0.02, thrown: 0.15, glyph: STEEL },
  { key: 'sword', ...WEAPON, size: 'medium', tags: ['blade'], blow: { kind: 'sharp', per: 0.2 }, handCover: 5, use: 0.01, thrown: 0.1, glyph: STEEL },
  { key: 'longSword', ...WEAPON, size: 'large', tags: ['blade'], blow: { kind: 'sharp', per: 0.4 }, handCover: 5, use: 0.01, thrown: 0.1, glyph: STEEL },
  { key: 'greatSword', ...WEAPON, size: 'large', tags: ['blade'], blow: { kind: 'sharp', per: 0.5 }, handCover: 5, weight: 1, use: 0.01, thrown: 0.1, glyph: STEEL },
  { key: 'hatchet', ...WEAPON, size: 'medium', tags: ['blade', 'chops'], blow: { kind: 'sharp', per: 0.2 }, use: 0.02, thrown: 0.15, glyph: STEEL },
  { key: 'axe', ...WEAPON, size: 'large', tags: ['blade', 'chops', 'smash'], blow: { kind: 'sharp', per: 0.35 }, use: 0.02, thrown: 0.15, glyph: STEEL },
  { key: 'club', ...WEAPON, size: 'medium', tags: ['blunt'], blow: { kind: 'blunt', per: 0.2 }, use: 0.01, thrown: 0.1, burns: true, stick: true, glyph: WOOD },
  { key: 'mace', ...WEAPON, size: 'medium', tags: ['blunt'], blow: { kind: 'blunt', per: 0.3 }, use: 0.01, thrown: 0.1, glyph: STEEL },
  { key: 'sledgehammer', ...WEAPON, size: 'large', tags: ['blunt', 'slow', 'smash'], blow: { kind: 'blunt', per: 0.4 }, weight: 1, use: 0.01, thrown: 0.1, glyph: STEEL },
  { key: 'machete', ...WEAPON, size: 'medium', tags: ['blade', 'clears'], blow: { kind: 'sharp', per: 0.25 }, use: 0.02, thrown: 0.15, glyph: STEEL },
  // HIS (November 28): the wooden spear (its key the built "spear")
  { key: 'spear', ...WEAPON, size: 'large', tags: ['point', 'reach'], blow: { kind: 'sharp', per: 0.25 }, use: 0.04, thrown: 0.25, burns: true, stick: true, glyph: WOOD },
  { key: 'steelSpear', ...WEAPON, size: 'large', tags: ['point', 'reach'], blow: { kind: 'sharp', per: 0.3 }, use: 0.02, thrown: 0.15, glyph: STEEL },
  // in the hand it lifts the slowing of a leg injury (part 08's to read: `staff`)
  { key: 'staff', ...WEAPON, size: 'large', tags: ['blunt', 'reach'], blow: { kind: 'blunt', per: 0.2 }, use: 0.01, thrown: 0.1, burns: true, stick: true, staff: true, glyph: WOOD },
  { key: 'throwingKnife', ...WEAPON, size: 'small', tags: ['blade', 'thrown'], blow: { kind: 'sharp', per: 0.1 }, throwBlow: { per: 0.2 }, use: 0.02, thrown: 0.05, glyph: STEEL },
  { key: 'sling', ...WEAPON, size: 'small', tags: ['ranged', 'blunt'], blow: { kind: 'blunt', per: 0.1 }, shot: { per: 0.2, lands: 0.7, missile: 'stone', kind: 'blunt' }, use: 0.02, thrown: 0.1, glyph: WOOD },
  { key: 'bow', ...WEAPON, size: 'large', tags: ['ranged'], blow: { kind: 'blunt', per: 0.1 }, shot: { per: 0.3, lands: 0.75, missile: 'arrow', kind: 'sharp' }, use: 0.02, thrown: 0.1, burns: true, glyph: WOOD },
  // a bundle of up to six (`count`); one shot breaks one time in three (CONFIG.items.shoot)
  { key: 'arrows', ...WEAPON, size: 'small', tags: ['point'], blow: { kind: 'sharp', per: 0.1 }, missile: 'arrow', count: 6, use: 0.02, thrown: 0.1, burns: true, glyph: WOOD },
  { key: 'boneClub', ...WEAPON, size: 'medium', tags: ['blunt'], blow: { kind: 'blunt', per: 0.2 }, use: 0.04, thrown: 0.1, glyph: CHALK },
  // made from a wine bottle broken on purpose; each blow that lands, it may shatter
  { key: 'brokenBottle', ...WEAPON, size: 'small', pocket: false, tags: ['blade'], blow: { kind: 'sharp', per: 0.2 }, use: 0.15, thrown: 0.5, glyph: CHALK },
  // held in the fist, it strikes as hands do, harder
  { key: 'brassKnuckles', ...WEAPON, size: 'small', tags: ['blunt'], blow: { kind: 'blunt', per: 0.2 }, use: 0.01, thrown: 0.1, glyph: STEEL },
  // HIS (November 28; December 2, "yes torch lights"): lit, it lights round you and burns down; it
  // lies in wood, since a torch on the ground is never alight (rule 4)
  { key: 'torch', ...WEAPON, size: 'medium', tags: ['blunt'], blow: { kind: 'blunt', per: 0.1 }, thrown: 0.3, burns: true, stick: true, light: { reach: 2.5, burns: 400, stays: false, flame: 'open' }, glyph: WOOD },
]);

// ---- B. the eleven magic weapons ------------------------------------------------------------------
// One of each colour, the same in every game (rule 28): its colour's shade on the ground, its
// colour in its name, one of a kind. Its element is its colour (rule 81, part 04's rule 44), and
// what a blow that lands also does is magic.js's table. `ordinary`: the weapon it is once broken,
// its power gone for good (rule 84).
const MAGIC = { ...WEAPON, generic: false };
const magic = (key, color, ordinary, size, tags, per, more = {}) => ({
  key, ...MAGIC, size, tags: [...tags, 'magic'], blow: { kind: tags.includes('blunt') ? 'blunt' : 'sharp', per }, magic: { color, ordinary },
  glyph: { char: '↑', color }, ...more,
});
defineKinds('items', [
  magic('redAxe', 'red', 'axe', 'large', ['blade', 'chops', 'smash'], 0.4, { use: 0.02, thrown: 0.15 }),
  magic('whiteSpear', 'white', 'steelSpear', 'large', ['point', 'reach'], 0.4, { use: 0.02, thrown: 0.15 }),
  magic('lightBlueBow', 'light-blue', 'bow', 'large', ['ranged'], 0.1, { shot: { per: 0.4, lands: 0.75, missile: 'arrow', kind: 'sharp' }, use: 0.02, thrown: 0.1 }),
  magic('deepBlueHammer', 'deep-blue', 'mace', 'medium', ['blunt'], 0.4, { use: 0.01, thrown: 0.1 }),
  magic('violetDagger', 'violet', 'dagger', 'medium', ['blade'], 0.3, { use: 0.02, thrown: 0.15 }),
  magic('blackKnife', 'black', 'knife', 'small', ['blade'], 0.2, { use: 0.02, thrown: 0.15 }),
  magic('deepGreenStaff', 'deep-green', 'staff', 'large', ['blunt', 'reach'], 0.3, { use: 0.01, thrown: 0.1, staff: true }),
  magic('lightGreenSickle', 'light-green', 'sickle', 'medium', ['blade', 'clears'], 0.3, { use: 0.02, thrown: 0.15 }),
  magic('deepYellowSling', 'deep-yellow', 'sling', 'small', ['ranged', 'blunt'], 0.1, { shot: { per: 0.3, lands: 0.7, missile: 'stone', kind: 'blunt' }, use: 0.02, thrown: 0.1 }),
  magic('lightYellowSword', 'light-yellow', 'sword', 'medium', ['blade'], 0.3, { handCover: 5, use: 0.01, thrown: 0.1 }),
  magic('fleshMace', 'flesh', 'mace', 'medium', ['blunt'], 0.4, { use: 0.01, thrown: 0.1 }),
]);

// ---- C. armour: worn against blows, `[`; not worn, large ------------------------------------------
defineKinds('items', [
  { key: 'lid', ...ARMOUR, on: 'arm', gives: {}, cover: 10, glyph: ink('[', 'steel') },
  { key: 'woodenShield', ...ARMOUR, on: 'arm', gives: {}, cover: 15, burns: true, glyph: ink('[', 'wood') },
  { key: 'steelShield', ...ARMOUR, on: 'arm', gives: {}, cover: 20, weight: 1, loud: true, glyph: ink('[', 'steel') },
  { key: 'hardHat', ...ARMOUR, on: 'head', gives: { falls: true }, cover: 5, glyph: ink('[', 'chalk') },
  { key: 'helmet', ...ARMOUR, on: 'head', gives: {}, cover: 10, glyph: ink('[', 'steel') },
  { key: 'leatherArmour', ...ARMOUR, on: 'over', gives: {}, cover: 15, dress: 5, burns: true, glyph: ink('[', 'wood') },
  { key: 'mailShirt', ...ARMOUR, on: 'over', gives: {}, cover: 25, weight: 2, loud: true, dress: 5, turnWear: 0.1, glyph: ink('[', 'steel') },
  { key: 'breastplate', ...ARMOUR, on: 'over', gives: {}, cover: 35, weight: 3, loud: true, dress: 5, turnWear: 0.1, glyph: ink('[', 'steel') },
  { key: 'gauntlets', ...ARMOUR, on: 'hands', gives: { hands: true }, cover: 5, glyph: ink('[', 'steel') },
]);

// ---- D. clothing: worn, `c`; the built shirt, pants, sneakers, belt + holster and stained shirt ----
defineKinds('items', [
  {
    key: 'shirt', ...CLOTHING, on: 'body', gives: {}, burns: true,
    variety: { pockets: [0, 0, 1, 1, 2], pocketSize: ['plain', 'plain', 'small'] },
  },
  {
    key: 'pants', ...CLOTHING, on: 'legs', gives: { pockets: 3, legs: true }, burns: true, // December 3: "pants - 3 pockets"
    variety: { pockets: [2, 3, 3, 4], pocketSize: ['plain', 'plain', 'small', 'large'], thick: [false, false, false, true] },
  },
  // December 3: "sneakers don't help you with jumps but protect from foot injuries"
  { key: 'sneakers', ...CLOTHING, on: 'feet', gives: { feet: true } },
  { key: 'belt', ...CLOTHING, on: 'waist', gives: { belt: true, holsters: 1 }, variety: { holsters: [1, 1, 1, 2] } },
  // his, not generic: "pocket over the heart"
  { key: 'stainedShirt', ...CLOTHING, generic: false, on: 'body', gives: { pockets: 1 }, burns: true },
  { key: 'jacket', ...CLOTHING, on: 'over', gives: { pockets: 2 }, cover: 5, burns: true, variety: { pockets: [1, 2, 2, 3] } },
  { key: 'coat', ...CLOTHING, on: 'over', gives: { pockets: 2, pocketSize: 'large', cold: true }, cover: 5, burns: true },
  { key: 'raincoat', ...CLOTHING, on: 'over', gives: { pockets: 2, wet: true } },
  { key: 'vest', ...CLOTHING, on: 'over', gives: { pockets: 6, pocketSize: 'small' }, burns: true },
  { key: 'lifeVest', ...CLOTHING, on: 'over', gives: { swim: true }, cover: 5 },
  { key: 'boots', ...CLOTHING, on: 'feet', gives: { feet: true, legs: true }, loud: true },
  { key: 'rubberBoots', ...CLOTHING, on: 'feet', gives: { feet: true, legs: true, shallows: true } },
  { key: 'workGloves', ...CLOTHING, on: 'hands', gives: { hands: true } },
  { key: 'clothMask', ...CLOTHING, on: 'face', gives: { gas: 0.5 }, burns: true },
  // its filter lasts `filter` turns in gas, then it takes half (rule 80)
  { key: 'gasMask', ...CLOTHING, on: 'face', gives: { gas: 1 }, filter: 200 },
  { key: 'toolBelt', ...CLOTHING, on: 'waist', gives: { belt: true, holsters: 1, pockets: 2 } },
  { key: 'blanket', ...CLOTHING, on: 'over', gives: { cold: true }, burns: true, holster: false },
]);

// ---- E. packs, bags and small holders: `(` -----------------------------------------------------
// A pack is worn on the back and holds `pack` things up to medium, six tiny as one, and large things
// on its `straps`; one that is `open` lets live things crawl out. A bag is held in the hand and
// takes it up; a small holder goes in a pocket. `holds`: { count, upTo, big (a medium thing
// counts this many), open, closed, airless, live, water, liquid }.
defineKinds('items', [
  { key: 'satchel', ...PACK, size: 'large', on: 'back', gives: { pack: 4, straps: 0, open: true }, burns: true },
  { key: 'backpack', ...PACK, size: 'large', on: 'back', gives: { pack: 8, straps: 1 } },
  { key: 'largeBackpack', ...PACK, size: 'large', on: 'back', gives: { pack: 12, straps: 2 }, burns: true },
  { key: 'sack', ...PACK, size: 'large', bag: true, holds: { count: 10, upTo: 'medium', open: true }, burns: true },
  { key: 'plasticBag', ...PACK, size: 'large', bag: true, holds: { count: 2, upTo: 'medium', big: 2, closed: true, airless: true }, glyph: ink('(', 'chalk') },
  { key: 'box', kind: 'pack', generic: true, size: 'small', holds: { count: 6, upTo: 'tiny', closed: true, airless: true }, glyph: ink('(', 'steel') },
  { key: 'pouch', ...PACK, size: 'small', holds: { count: 1, upTo: 'small', tiny: 6, live: true } },
  { key: 'cooler', kind: 'pack', generic: true, size: 'large', bag: true, holds: { count: 4, upTo: 'medium', closed: true, cool: true }, glyph: ink('(', 'chalk') },
  { key: 'bucket', kind: 'vessel', generic: true, size: 'large', bag: true, holds: { count: 4, upTo: 'medium', open: true, water: true }, doses: 6, open: true, glyph: ink('!', 'steel') },
]);

// ---- F. rope, the hook, ladders and dynamite ----------------------------------------------------
defineKinds('items', [
  // HIS (November 28): "there will also be a rope in the hole"; it wears by climbs (rule 35)
  { key: 'rope', ...TOOL, size: 'large', wears: true, climbs: true, burns: true, glyph: { char: '~', drawing: 'rope', ink: 'rope' } },
  { key: 'hook', ...TOOL, size: 'small', glyph: ink('/', 'steel') },
  // drawing 33, turned a quarter where it stands at a hole (rule 78); hands only, never a strap
  { key: 'woodenLadder', ...TOOL, size: 'large', wears: true, weight: 4, strap: false, burns: true, ladder: { up: true }, glyph: { char: 'H', drawing: 33, ink: 'wood' } },
  { key: 'aluminiumLadder', ...TOOL, size: 'large', wears: true, weight: 3, strap: false, ladder: { up: true }, glyph: { char: 'H', drawing: 33, ink: 'steel' } },
  // hung from above only, it wears as a rope of 16 climbs
  { key: 'ropeLadder', ...TOOL, size: 'large', wears: true, weight: 1, burns: true, climbs: true, ladder: { up: false }, glyph: { char: 'H', drawing: 33, ink: 'wood' } },
  // a stick of waxed paper; flame ink while its fuse burns (rule 87)
  { key: 'dynamite', ...TOOL, size: 'small', fuse: true, glyph: ink('/', 'chalk') },
]);

// ---- G. light and fuel -------------------------------------------------------------------------
// light: { reach, burns (turns in all: a candle), fuel (turns a fill: a lamp), stays (lit when put
// down), flame: 'open' | 'closed' }.
defineKinds('items', [
  { key: 'candle', kind: 'light', generic: true, size: 'small', burns: true, light: { reach: 1.5, burns: 300, stays: true, flame: 'open' }, glyph: ink('¤', 'chalk') },
  { key: 'matches', ...TOOL, size: 'tiny', count: 10, soaks: true, burns: true, glyph: ink('/', 'chalk') },
  { key: 'lantern', kind: 'light', generic: true, size: 'medium', holster: false, glass: true, light: { reach: 3.5, fuel: 400, stays: true, flame: 'open' }, glyph: ink('¤', 'steel') },
  { key: 'lampOil', ...VESSEL, size: 'small', fills: 2, burns: true, glyph: ink('!', 'steel') },
  { key: 'safetyLamp', kind: 'light', generic: true, size: 'medium', holster: false, glass: true, light: { reach: 2.5, fuel: 400, stays: true, flame: 'closed' }, glyph: ink('¤', 'steel') },
]);

// ---- H. the battery (the machines are fixtures: machines.js) ------------------------------------
defineKinds('items', [
  { key: 'battery', kind: 'battery', generic: true, size: 'medium', holster: false, weight: 1, charges: 8, glyph: ink('±', 'flame') },
]);

// ---- I. vessels: `!` in the colour of what they hold (empty, chalk) --------------------------------
// doses: liquid it holds; gas: doses of gas; open: it spills in a fall; holds: dry things.
defineKinds('items', [
  { key: 'vial', ...VESSEL, size: 'tiny', doses: 1, glass: true },
  { key: 'flask', ...VESSEL, size: 'small', doses: 3, glass: true },
  // one jar in three has a lid with holes (`holes`): live things stay alive in it, a liquid leaks
  { key: 'jar', ...VESSEL, size: 'small', doses: 2, glass: true, holds: { count: 1, upTo: 'small', tiny: 6, closed: true, airless: true }, variety: { holes: [false, false, true] } },
  { key: 'bottle', ...VESSEL, size: 'small', doses: 3 },
  { key: 'wineBottle', ...VESSEL, size: 'medium', doses: 3, glass: true },
  { key: 'canister', ...VESSEL, size: 'medium', holster: false, gas: 1, glyph: ink('!', 'steel') },
  { key: 'tank', ...VESSEL, size: 'large', gas: 4, weight: 2, glyph: ink('!', 'steel') },
  { key: 'pot', ...VESSEL, size: 'medium', holster: false, doses: 3, open: true, glyph: ink('!', 'steel') },
  // three doses of alcohol (table L): it washes, burns as lamp oil does, and can be drunk
  { key: 'alcohol', ...VESSEL, size: 'small', doses: 3, glass: true, full: { what: 'alcohol', doses: 3 }, burns: true },
]);

// ---- J. books as bodies (part 02 says what is in them): `?` in its cover's colour ------------------
defineKinds('items', [
  { key: 'pamphlet', ...BOOK, size: 'tiny' },
  { key: 'book', ...BOOK, size: 'small' },
  { key: 'largeBook', ...BOOK, size: 'medium', holster: false },
]);

// ---- K. food: `%`. food: { meals, keeps: 'keeps' | 'slow' | 'fast' | 'milk', dry (it soaks),
// can: 'tab' | 'key' (how it opens; a can with no tab needs a blade), sittings } -------------------
defineKinds('items', [
  { key: 'canOfBeans', ...FOOD, size: 'small', food: { meals: 1, keeps: 'keeps', can: 'tab' }, variety: { tab: [true, false] } },
  { key: 'canOfFish', ...FOOD, size: 'small', food: { meals: 1, keeps: 'keeps', can: 'key' } },
  { key: 'crackers', ...FOOD, size: 'small', soaks: true, food: { meals: 0.5, keeps: 'keeps' } },
  { key: 'chocolate', ...FOOD, size: 'tiny', food: { meals: 0.25, keeps: 'keeps' } },
  { key: 'jarOfHoney', ...FOOD, size: 'small', glass: true, food: { meals: 2, keeps: 'keeps', color: 'light-yellow' } },
  { key: 'driedMeat', ...FOOD, size: 'small', soaks: true, food: { meals: 0.5, keeps: 'keeps' } },
  // takes 50 turns off the count of waking (part 08)
  { key: 'soda', ...FOOD, size: 'small', food: { meals: 0.25, keeps: 'keeps', rest: 50 } },
  { key: 'bread', ...FOOD, size: 'medium', holster: false, soaks: true, food: { meals: 2, keeps: 'slow', sittings: 2 } },
  { key: 'cheese', ...FOOD, size: 'small', food: { meals: 1, keeps: 'slow' } },
  { key: 'sandwich', ...FOOD, size: 'small', soaks: true, food: { meals: 0.5, keeps: 'fast' } },
  { key: 'leftovers', ...FOOD, size: 'small', food: { meals: 1, keeps: 'fast' } },
  { key: 'milk', ...FOOD, size: 'small', food: { meals: 0.5, keeps: 'milk' } },
  // HIS, the worms: alive, a helping (built); they crawl out of what is open (rule 14)
  { key: 'worms', kind: 'food', generic: true, alive: true, size: 'small', crawl: 40, glyph: { char: ',', drawing: 'worms', ink: 'worm' } },
]);

// ---- L. tools and medicine -----------------------------------------------------------------------
// work: what it is for (digging, cutting, opening...); uses: how many times before it is used up;
// mends: what it lifts a step (rule 23); tend: what it does to you, in the effect form (part 08's
// lines; one not defined yet does nothing, and nothing is used up).
const TOOLHIT = { ...WEAPON };
defineKinds('items', [
  // tools that strike too (table L: "also a weapon"), drawn as tools
  { key: 'shovel', ...TOOLHIT, size: 'large', tags: ['blunt'], blow: { kind: 'blunt', per: 0.2 }, work: ['dig', 'pit', 'bury'], use: 0.02, thrown: 0.1, glyph: ink('/', 'steel') },
  { key: 'pickaxe', ...TOOLHIT, size: 'large', tags: ['point', 'slow', 'pick'], blow: { kind: 'sharp', per: 0.3 }, weight: 1, work: ['pick'], use: 0.02, thrown: 0.1, glyph: ink('/', 'steel') },
  { key: 'crowbar', ...TOOLHIT, size: 'medium', tags: ['blunt'], blow: { kind: 'blunt', per: 0.2 }, work: ['force'], use: 0.01, thrown: 0.1, glyph: ink('/', 'steel') },
  { key: 'sickle', ...TOOLHIT, size: 'medium', tags: ['blade', 'clears'], blow: { kind: 'sharp', per: 0.2 }, work: ['clear'], use: 0.03, thrown: 0.15, glyph: ink('/', 'steel') },
  { key: 'whetstone', ...TOOL, size: 'small', uses: 4, mends: 'whetstone', glyph: ink('/', 'steel') },
  { key: 'sewingKit', ...TOOL, size: 'tiny', uses: 4, mends: 'sewingKit', glyph: ink('/', 'chalk') },
  { key: 'tape', ...TOOL, size: 'small', uses: 4, mends: 'tape', glyph: ink('/', 'chalk') },
  { key: 'fishingLine', ...TOOL, size: 'tiny', work: ['fish'], glyph: ink('/', 'chalk') },
  { key: 'handNet', ...TOOL, size: 'medium', wears: true, work: ['net'], glyph: ink('/', 'wood') },
  { key: 'bandage', ...TOOL, size: 'tiny', tend: [{ line: 'bleeding', does: 'lifts' }], glyph: ink('/', 'chalk') },
  { key: 'rag', ...TOOL, size: 'tiny', burns: true, tend: [{ line: 'bleeding', does: 'lifts' }], glyph: ink('/', 'chalk') },
  // a pill lifts the slowing and the weakness of an injury for 200 turns (part 08)
  { key: 'pills', ...TOOL, size: 'tiny', count: 4, tend: [{ line: 'weakness', does: 'takes', much: 2, long: { dose: 200 }, source: 'pill' }], glyph: ink('/', 'chalk') },
  { key: 'ball', ...TOOL, size: 'small', bounce: 1, glyph: ink('/', 'chalk') },
  // HIS: the golden key (built: its key "key"), inside the golden toad; it opens the golden door
  { key: 'key', kind: 'tool', size: 'tiny', glyph: { char: '-', drawing: 'key', ink: 'sulphur' } },
  // a small steel key: it opens the one lock named by its `opens` (rule 65)
  { key: 'steelKey', ...TOOL, size: 'tiny', glyph: ink('/', 'steel') },
  { key: 'salt', ...TOOL, size: 'small', count: 6, glyph: ink('/', 'chalk') },
  { key: 'filter', ...TOOL, size: 'small', glyph: ink('/', 'steel') },
  { key: 'flute', ...TOOL, size: 'small', work: ['play'], glyph: ink('/', 'wood') },
]);

// ---- M. hunting traps: `/` carried, `^` set (traps.js) -------------------------------------------
// trap: { hold, takes (the sizes of body it holds), you (it takes you), harm (sharp, on the leg),
// setTurns, setEnergy }.
defineKinds('items', [
  { key: 'snare', ...TOOL, size: 'small', wears: true, trap: { hold: 8, takes: ['tiny', 'small'], setTurns: 3, setEnergy: 0 }, glyph: ink('/', 'steel') },
  { key: 'jawTrap', ...TOOL, size: 'medium', holster: false, wears: true, weight: 1, trap: { hold: 14, takes: ['medium', 'large'], you: true, harm: 3, setTurns: 5, setEnergy: 1 }, glyph: ink('/', 'steel') },
]);
