// Part 04's catalogue (its section 3) as data: KINDS.materials, one row a thing of matter (each
// plant, fungus, handful of a ground, stone, special thing and small creature), and the rows of
// KINDS.items for what you carry of them (ARCHITECTURE 4.3: "matter: materials carried").
//
// A material row: { key, sort: 'plant'|'fungus'|'ground'|'stone'|'special'|'creature', color (its
// liquid's, the colour it is drawn in), vapour (its gas's, where it differs), strength, shape (rule
// 31: G grass, S sprout, B bulb herb, T tall herb, C cluster, R reed, H hanging, K cap), gather
// ('pick'|'dig'|'cut'|'scrape'), keeps (turns fresh, then as long again wilted, then dry; a fungus
// rots), food (meals, where it is food: eaten, not chewed, rule 43), needs (rule 32: 'dark',
// 'unseen', 'covered', 'neverGround', 'ladder', 'shriek', 'blade', 'effort'), flowers, glows,
// pace (a small creature's, rule 26), levels }. Numbers are part 04's `~`, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineKinds } from '../../core/hooks.js';

// Rule 31: a plant's shape is one of his drawings, in its colour (join section 6).
export const SHAPE = {
  G: { char: '"' }, S: { char: ',', drawing: 43 }, B: { char: '*', drawing: 8 }, T: { char: 'y', drawing: 5 },
  C: { char: '&', drawing: 40 }, R: { char: '|', drawing: 9 }, H: { char: 'y', drawing: 36 }, K: { char: 'o', drawing: 44 },
  stone: { char: 'o', drawing: 4 },
};

// [key, shape, colour, strength, keeps, gather, more]
const PLANTS = [
  ['glowingGrass', 'G', 'light-green', 'slight', 100, 'pick', { glows: 1.5, grass: 'glowing' }],
  ['purplishGrass', 'G', 'deep-green', 'slight', 200, 'pick', { grass: 'purple' }],
  ['redGrass', 'G', 'red', 'plain', 200, 'pick', { food: 1 / 6, catches: 'sacredFire' }],
  ['fortuneHerb', 'S', 'deep-yellow', 'plain', 300, 'pick', { food: 1 / 6, needs: ['dark'], flowers: true }],
  ['solarDrop', 'S', 'red', 'slight', 800, 'pick', { vapour: 'white', neverWilts: true }],
  ['ditimo', 'S', 'flesh', 'plain', 300, 'pick', {}],
  ['desertHerb', 'S', 'light-yellow', 'heavy', 600, 'pick', {}],
  ['deadFlower', 'S', 'violet', 'slight', 1000, 'dig', { food: 0.25, flowers: true }],
  ['lastStem', 'S', 'white', 'whole', 300, 'cut', { turns: 20 }],
  ['birdFlower', 'B', 'light-yellow', 'plain', 200, 'pick', { flowers: true }],
  ['foolsSeed', 'B', 'deep-yellow', 'heavy', 600, 'pick', { flowers: true }],
  ['lupana', 'B', 'violet', 'heavy', 300, 'pick', { needs: ['covered'], flowers: true }],
  ['lunaria', 'B', 'white', 'plain', 300, 'pick', { moons: true }],
  ['zinziana', 'T', 'light-yellow', 'plain', 1000, 'dig', {}],
  ['illioris', 'T', 'deep-blue', 'plain', 1000, 'dig', { needs: ['unseen'] }],
  ['fullRoot', 'T', 'deep-green', 'heavy', 1000, 'dig', { chewings: 3 }],
  ['hangedRoot', 'T', 'violet', 'heavy', 1000, 'dig', { vapour: 'deep-green', needs: ['shriek'], glows: 0 }],
  ['lionHerb', 'T', 'red', 'heavy', 300, 'pick', {}],
  ['moly', 'T', 'white', 'heavy', 1000, 'dig', { vapour: 'black', needs: ['effort'] }],
  ['kingHerb', 'C', 'deep-yellow', 'slight', 300, 'pick', { food: 1 / 6, flowers: true }],
  ['tedorixe', 'C', 'deep-blue', 'plain', 300, 'pick', { glows: 0 }],
  ['nightEye', 'C', 'black', 'plain', 500, 'pick', { scratches: true }],
  ['starFlower', 'C', 'white', 'plain', 200, 'pick', { needs: ['unlit'], flowers: true }],
  ['caspetres', 'C', 'violet', 'plain', 200, 'pick', { loud: true }],
  ['breathMoss', 'C', 'light-blue', 'slight', 600, 'scrape', {}],
  ['greenWand', 'R', 'light-green', 'slight', 200, 'cut', { holds: 1 }],
  ['highBranch', 'H', 'flesh', 'heavy', 400, 'cut', { needs: ['ladder', 'neverGround'] }],
  ['luminousCap', 'K', 'white', 'plain', 150, 'scrape', { food: 1 / 6, fungus: true, glows: 0 }],
  ['kingCap', 'K', 'deep-green', 'slight', 150, 'scrape', { food: 1 / 3, fungus: true }],
  ['falseKing', 'K', 'deep-green', 'slight', 150, 'scrape', { food: 1 / 3, fungus: true, vapour: 'violet', vapourStrength: 'heavy' }],
  ['hiddenFruit', 'K', 'deep-green', 'slight', 300, 'dig', { food: 1 / 3, fungus: true, hidden: true }],
  ['mirrorCap', 'K', null, 'plain', 150, 'scrape', { fungus: true, mirror: true }],
  ['blackCap', 'K', 'black', 'heavy', 150, 'scrape', { fungus: true }],
  // the grounds' handfuls (3.2): scenery, picked by the handful, never gone
  ['straw', 'G', 'light-yellow', 'slight', 0, 'pick', { ground: 'straw', dry: true }],
  ['villi', 'G', 'violet', 'slight', 200, 'pick', { ground: 'villi' }],
  ['brambleShoots', 'C', null, 'slight', 200, 'pick', { ground: 'brambles', scratches: true }],
  ['seedlings', 'S', 'light-green', 'slight', 200, 'pick', { ground: 'seedlings' }],
];

// Stones (3.3): tiny, for good, drawn 4 in their colour; never squeezed. [key, colour, more]
const STONES = [
  ['pebble', null, { ink: 'steel' }],
  ['moonMilk', 'white', { strength: 'slight', chewed: true }],
  ['fireStone', 'deep-yellow', {}],
  ['moonStone', 'white', {}],
  ['perpetualStone', 'red', {}],
  ['magneticStone', 'black', {}],
  ['darkStone', 'deep-blue', {}],
  ['wineStone', 'violet', {}],
  ['tearStone', 'light-blue', {}],
  ['nightmareStone', 'flesh', {}],
  ['pregnantStone', 'deep-green', {}],
  ['guardianStone', 'light-yellow', {}],
  ['redBranch', 'red', {}],
  ['toadStone', 'deep-yellow', {}],
];

// Special things (3.4) this part makes rows for (honey and pulp are daily life's, the toad's bones
// the creatures', salt the items' bag): [key, size, char, ink or colour]
const SPECIAL = [
  ['cobweb', 'tiny', '%'], ['thread', 'tiny', '~'], ['starDrop', 'tiny', '*'], ['slough', 'small', '&'],
  ['crystalShard', 'tiny', "'"], ['ash', 'tiny', '.'], ['cocoon', 'tiny', 'o'],
];

// The small creatures (3.1): their essence, and how fast a helping leaves a pocket (rule 26). The
// rows that are carried are the creatures' (sys/animals/things.js) and daily life's (worms, fish,
// eel); those with no row yet are made here.
const CREATURES = [
  // [key, colour, strength, pace, more]
  ['worms', 'deep-green', 'slight', 'slow'],
  ['leeches', 'red', 'slight', 'water'],
  ['mosquitoes', 'white', 'slight', 'flier'],
  ['fleas', 'flesh', 'slight', 'flier'],
  ['flies', 'violet', 'slight', 'flier'],
  ['bees', 'light-yellow', 'plain', 'flier'],
  ['hornets', 'red', 'plain', 'flier'],
  ['beetles', 'black', 'plain', 'steady'],
  ['ants', 'deep-blue', 'slight', 'quick'],
  ['scorpions', 'deep-yellow', 'plain', 'quick', { stings: true }],
  ['livingSparks', 'red', 'heavy', 'flier', { make: true }],
  ['eel', 'light-blue', 'slight', 'water'],
  ['fish', 'light-blue', 'slight', 'water'],
  ['lanternWorms', 'light-yellow', 'slight', 'steady'],
  ['amorousBeetles', 'flesh', 'heavy', 'quick', { vapour: 'red', burns: true, make: true }],
  ['leafWorms', 'light-green', 'plain', 'slow', { make: true }],
  ['cicadas', 'light-blue', 'plain', 'flier'],
  ['ephemeralFlies', 'white', 'plain', 'flier', { make: true }],
  ['nakedSnails', 'black', 'slight', 'slow'],
  ['poorMoths', 'flesh', 'slight', 'flier'],
  ['treeWorms', 'deep-green', 'slight', 'slow', { make: true }],
  ['hangedSpiders', 'violet', 'slight', 'steady', { bites: true }],
  ['danceSpiders', 'deep-yellow', 'heavy', 'quick', { bites: true }],
  ['circleWorms', 'white', 'slight', 'steady'],
  ['roundFish', 'light-yellow', 'heavy', 'water', { burns: true }],
  ['constantFish', 'light-blue', 'heavy', 'water'],
  ['coldWorms', 'white', 'heavy', 'slow'],
  ['smallLions', 'red', 'plain', 'steady', { make: true }],
  ['lovers', 'violet', 'plain', 'steady'],
];

defineKinds('materials', [
  ...PLANTS.map(([key, shape, color, strength, keeps, gather, more]) => ({
    key, sort: more.ground ? 'ground' : more.fungus ? 'fungus' : 'plant', shape, color, strength, keeps, gather, ...more,
    vapour: more.vapour ?? color,
  })),
  ...STONES.map(([key, color, more]) => ({ key, sort: 'stone', shape: 'stone', color, vapour: color, strength: more.strength ?? null, ...more })),
  ...SPECIAL.map(([key]) => ({ key, sort: 'special', color: null, vapour: null, strength: null })),
  ...CREATURES.map(([key, color, strength, pace, more = {}]) => ({ key, sort: 'creature', color, strength, pace, ...more, vapour: more.vapour ?? color })),
]);
export const material = (key) => KINDS.materials[key] ?? null;
// The essence a thing gives, liquid or vapour: { color, strength } or null.
export function essenceOf(key, gas = false) {
  const m = material(key);
  if (!m || !['plant', 'fungus', 'ground', 'creature'].includes(m.sort)) return null;
  const color = gas ? m.vapour : m.color;
  const strength = gas && m.vapourStrength ? m.vapourStrength : m.strength;
  return color ? { color, strength } : null;
}

// What you carry of them: KINDS.items rows (kind 'material', or food where it is food).
// A thing lying or carried is drawn in the ink of an ordinary thing on its row (the items keep the
// eleven for magic weapons on their rows); its own colour is the thing's `color`, which the items
// draw (set as it is gathered, placed or found: `colourThing`).
const plantGlyph = (shape) => ({ ...SHAPE[shape], ink: 'chalk' });
defineKinds('items', [
  ...PLANTS.map(([key, shape, color, , , , more]) => ({
    key, kind: 'material', generic: true, size: 'small', burns: true, glyph: plantGlyph(shape),
    ...(more.food && { food: { meals: more.food, keeps: null, color: color ?? 'deep-green', weight: 'slight', ...(more.catches && { catches: [{ key: more.catches }] }) } }),
  })),
  ...STONES.map(([key, color, more]) => ({ key, kind: 'material', generic: true, size: 'tiny', stone: true, glyph: { ...SHAPE.stone, ink: more.ink ?? 'chalk' } })),
  ...SPECIAL.map(([key, size, char]) => ({ key, kind: 'material', generic: true, size, glyph: { char, ink: 'chalk' } })),
  // the small creatures that had no row (alive: they go into a jar, a pouch or a pocket)
  ...CREATURES.filter(([, , , , more]) => more?.make).map(([key]) => ({ key, kind: 'none', generic: true, alive: true, size: 'tiny', glyph: { char: ',', ink: 'worm' } })),
]);

// Their words are the items' (where every item's name and description are read): written in
// text/matter.js and given over here, as daily life and the creatures give theirs.
const MADE = new Set([...PLANTS, ...STONES, ...SPECIAL].map(([key]) => key).concat(CREATURES.filter(([, , , , m]) => m?.make).map(([key]) => key)));
for (const key of MADE) {
  for (const [part, words] of [['thing', TEXT.matter.name], ['slot', TEXT.matter.slot]]) {
    const text = words[key];
    if (text == null) throw new Error(`matter: no ${part} for ${key}`);
    if (TEXT.items[part][key] != null && TEXT.items[part][key] !== text) throw new Error(`items.${part}.${key} is worded twice`);
    TEXT.items[part][key] = text;
  }
}

// Rule 26: each kind leaves a pocket at its own pace (the items' `crawl`, turns on average).
for (const [key, , , pace] of CREATURES) {
  const row = KINDS.items[key];
  if (row && row.alive && CONFIG.matter.pace[pace]) row.crawl = CONFIG.matter.pace[pace];
}

// The colour a thing of matter is drawn in (rule 31): its liquid's, unless the thing has its own.
export function colourThing(it) {
  if (!it || it.color) return it;
  const row = KINDS.materials[it.key];
  if (row && row.sort !== 'creature' && row.color) it.color = row.color;
  return it;
}

// The small creatures this part adds as stocks (3.1 B) are rows of the creatures' table of small
// things too (KINDS.small), so a level places them as any other (`{ small: 'treeWorms', n: 2 }`)
// and they are found by daily life's searches. They do nothing to you but be found.
defineKinds('small', [
  { key: 'livingSparks', color: 'red', rule: 'stay', on: ['embers', 'hotGround'], item: 'livingSparks' },
  { key: 'amorousBeetles', color: 'flesh', rule: 'stay', on: ['gardenPlants'], item: 'amorousBeetles' },
  { key: 'leafWorms', color: 'light-green', rule: 'stay', on: ['gardenPlants', 'roots'], item: 'leafWorms' },
  { key: 'ephemeralFlies', color: 'white', rule: 'stay', on: ['shallowWater', 'deepWater', 'runningWater'], item: 'ephemeralFlies', flier: true },
  { key: 'treeWorms', color: 'deep-green', rule: 'stay', on: ['roots'], item: 'treeWorms' },
  { key: 'smallLions', color: 'red', rule: 'stay', on: ['sand'], item: 'smallLions' },
]);
