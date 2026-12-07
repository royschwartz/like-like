// Part 07's catalogue (its tables A to M) as KINDS.items: every thing spec/opus-levels.md places has
// a kind, a name, a description (his, a stand-in of Claude's, or a slot for his), a sign on the
// ground by its kind, and a size; the generic and the one of a kind; the magic weapons.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, view, currentRoom } from '../src/game.js';
import { TEXT, isSlot } from '../src/text.js';
import { KINDS, COLOURS } from '../src/core/hooks.js';
import { magicOf, BANE, POWERS } from '../src/sys/items/api.js';

// Every name of part 07 that opus-levels' section 4.2 deals, by its key.
const DEALT = [
  'knife', 'dagger', 'sword', 'longSword', 'greatSword', 'hatchet', 'axe', 'club', 'mace', 'sledgehammer', 'machete',
  'spear', 'steelSpear', 'staff', 'throwingKnife', 'sling', 'bow', 'arrows', 'brassKnuckles',
  'lid', 'woodenShield', 'steelShield', 'hardHat', 'helmet', 'leatherArmour', 'mailShirt', 'breastplate', 'gauntlets',
  'shirt', 'pants', 'sneakers', 'belt', 'jacket', 'coat', 'raincoat', 'vest', 'lifeVest', 'boots', 'rubberBoots',
  'workGloves', 'clothMask', 'gasMask', 'toolBelt', 'blanket',
  'satchel', 'backpack', 'largeBackpack', 'sack', 'plasticBag', 'box', 'pouch', 'cooler', 'bucket',
  'torch', 'candle', 'matches', 'lantern', 'lampOil', 'safetyLamp',
  'vial', 'flask', 'jar', 'bottle', 'wineBottle', 'canister', 'tank', 'pot',
  'shovel', 'pickaxe', 'crowbar', 'sickle', 'whetstone', 'sewingKit', 'tape', 'fishingLine', 'handNet', 'bandage', 'rag',
  'pills', 'alcohol', 'ball', 'steelKey', 'key', 'salt', 'filter', 'flute', 'snare', 'jawTrap',
  'rope', 'hook', 'woodenLadder', 'ropeLadder', 'aluminiumLadder', 'dynamite', 'battery',
  'canOfBeans', 'canOfFish', 'crackers', 'chocolate', 'jarOfHoney', 'driedMeat', 'soda', 'bread', 'cheese', 'sandwich', 'leftovers', 'milk',
  'pamphlet', 'book', 'largeBook',
  'fleshMace', 'lightBlueBow', 'redAxe', 'deepGreenStaff', 'lightGreenSickle',
];

test('every thing the levels deal has a kind: a name, what it is, a sign, a size', () => {
  for (const key of DEALT) {
    const row = KINDS.items[key];
    assert.ok(row, `${key}: a row`);
    assert.ok(TEXT.items.thing[key], `${key}: a name`);
    assert.ok(TEXT.items.slot[key] != null || ['shirt', 'pants'].includes(key), `${key}: what it is`);
    assert.ok(row.glyph?.char, `${key}: a sign`);
  }
  // 127 kinds of part 07 (its 126, and the golden key back: join ruling 31), the built worms, a pit
  assert.ok(Object.keys(KINDS.items).length >= 125, `${Object.keys(KINDS.items).length} kinds`);
});

test('the sign on the ground is the kind\'s (part 07 rule 1), in an ink; magic weapons in their colour', () => {
  const SIGN = { weapon: '↑', armor: '[', clothing: 'c', light: '¤', battery: '±', book: '?', food: '%' };
  for (const [key, row] of Object.entries(KINDS.items)) {
    if (SIGN[row.kind] && !['key', 'worms', 'shovel', 'pickaxe', 'crowbar', 'sickle'].includes(key)) assert.equal(row.glyph.char, SIGN[row.kind], key);
    if (row.magic) {
      assert.equal(row.glyph.color, row.magic.color, `${key}: in its colour`);
      assert.ok(COLOURS.includes(row.magic.color));
    } else if (row.book) {
      // a book is drawn in its cover's colour (join section 6; part 02's books, wave B magic)
      assert.equal(row.glyph.color, row.book.color, `${key}: in its cover's colour`);
    } else if (row.glyph.color) assert.fail(`${key}: an ordinary thing has no colour of the eleven`);
  }
  for (const key of ['sack', 'backpack', 'pouch']) assert.equal(KINDS.items[key].glyph.char, '(');
  for (const key of ['vial', 'jar', 'canister', 'alcohol']) assert.equal(KINDS.items[key].glyph.char, '!');
  for (const key of ['hook', 'matches', 'dynamite', 'snare', 'steelKey']) assert.equal(KINDS.items[key].glyph.char, '/');
  assert.equal(KINDS.items.torch.glyph.ink, 'wood', 'the torch lies in wood (rule 4)');
  assert.equal(KINDS.items.woodenLadder.glyph.drawing, 33);
});

test('the eleven magic weapons: one of each colour, one of a kind, each the bane of one colour, his to describe', () => {
  const magic = Object.entries(KINDS.items).filter(([, r]) => r.magic);
  assert.equal(magic.length, 11);
  assert.deepEqual(new Set(magic.map(([, r]) => r.magic.color)).size, 11);
  for (const [key, row] of magic) {
    assert.equal(row.generic, false, key);
    assert.ok(row.tags.includes('magic'));
    assert.ok(isSlot(TEXT.items.slot[key]), `${key}: his to write`);
    assert.ok(TEXT.items.thing[key].includes(row.magic.color.replace('-', ' ')), `${key}: a colour in its name`);
    assert.ok(KINDS.items[row.magic.ordinary], `${key}: the ordinary weapon it looks like`);
    assert.ok(POWERS[row.magic.color], `${key}: its power`);
    assert.ok(magicOf({ key }), key);
  }
  // each colour has a bane, each bane a weapon
  assert.equal(new Set(Object.values(BANE)).size, 11);
  // the levels' five (opus-levels 1.2)
  for (const key of ['fleshMace', 'lightBlueBow', 'redAxe', 'deepGreenStaff', 'lightGreenSickle']) assert.ok(KINDS.items[key].magic);
  // no ordinary thing has a colour in its name
  const colours = COLOURS.map((c) => c.replace('-', ' '));
  for (const [key, name] of Object.entries(TEXT.items.thing)) {
    if (KINDS.items[key]?.magic) continue;
    assert.ok(!colours.some((c) => name.split(' ').includes(c) || name.startsWith(`${c} `)), `${key}: ${name}`);
  }
});

test('generic descriptions: a few plain words, no "it", no "you" (design principle 18)', () => {
  for (const [key, d] of Object.entries(TEXT.items.slot)) {
    if (['rope', 'pockets', 'worms', 'pocketSize'].includes(key)) continue; // his, or a count
    const text = typeof d === 'function' ? d({ key }) : d;
    if (typeof text !== 'string' || isSlot(text)) continue;
    assert.ok(!/\b(it|you|your)\b/.test(text), `${key}: ${text}`);
    assert.ok(text.split(' ').length <= 14, `${key}: a few words`);
    assert.equal(text, text.toLowerCase(), `${key}: lower case`);
  }
});

test('things laid on level 1 by its file are drawn by their signs where they lie', () => {
  const g = newGame({ seed: 4 });
  const tower = g.levels[1].places[2];
  for (const it of tower.loose) assert.ok(KINDS.items[it.key]);
  // a thing on the ground in view gives the map its glyph
  currentRoom(g).loose.push({ key: 'candle', x: g.x + 1, y: g.y, lit: true }, { key: 'vial', x: g.x - 1, y: g.y, liquid: { what: 'x', color: 'violet', doses: 1 } });
  const cells = view(g).cells;
  assert.equal(cells[g.y * 7 + g.x + 1].thing.glyph.ink, 'flame', 'a light alight: flame ink');
  assert.equal(cells[g.y * 7 + g.x - 1].thing.glyph.color, 'violet', 'through glass, the colour of what it holds');
});
