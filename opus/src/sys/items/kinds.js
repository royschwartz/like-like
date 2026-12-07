// The item kind table (ARCHITECTURE.md 4.3), from the built tables: what kind of thing each is
// and whether it is generic (December 4: "in terms of items we want to distinguish between
// generic items and non generic"), its size (December 1: "there are extra large items, large,
// medium, and small , and tiny"), what it gives you when you wear it, its blow, how a throw wears
// it, how a generic one varies, and how it is drawn where it lies. Its words are in
// text/items.js under the same key: its name in `thing`, what it is in `slot`.
//
// kind: weapon ("torch counts as weapon"), clothing, armor, pack, vessel, food, book, tool,
// light, battery, material, none. A weapon is held in your hands and drawn on the ground as the
// font's up arrow ("brogue type up arrow"); clothing is worn, one thing to each place (`on`),
// and drawn as c, a "pile of clothing"; armor "[" (none yet).
// wears: it has a condition, good, fair, poor, then broken (ruined, of clothing).
// gives: what wearing it gives: { pockets, belt, holsters, pack, feet, falls }.
// blow: { kind, per }: a blow with it does your strength times `per`, rounded, at least 1.
// thrown: the chance a throw wears it a step (CONFIG.items.wears).
// variety: how a generic one varies (December 4: "shirts will be shirts, pants will be pants,
// though amount of pocket and pocket size may differ"), each as likely as it is often listed.
// glyph: how it is drawn where it lies (ARCHITECTURE.md 5.1): his drawing where it has one, else
// its character, in its ink.
// Sizes and numbers are Claude's, provisional.

import { defineKinds } from '../../core/hooks.js';

const WEAPON = { kind: 'weapon', generic: true, wears: true };
const CLOTHING = { kind: 'clothing', generic: true, wears: true, size: 'large', glyph: { char: 'c', ink: 'chalk' } };

defineKinds('items', [
  { key: 'sword', ...WEAPON, size: 'medium', blow: { kind: 'sharp', per: 0.2 }, thrown: 0.1, glyph: { char: '↑', ink: 'steel' } },
  { key: 'dagger', ...WEAPON, size: 'medium', blow: { kind: 'sharp', per: 0.2 }, thrown: 0.15, glyph: { char: '↑', ink: 'steel' } },
  { key: 'spear', ...WEAPON, size: 'large', blow: { kind: 'sharp', per: 0.25 }, thrown: 0.25, glyph: { char: '↑', ink: 'wood' } },
  { key: 'torch', ...WEAPON, size: 'medium', blow: { kind: 'blunt', per: 0.1 }, thrown: 0.3, glyph: { char: '↑', ink: 'sulphur' } },
  { key: 'rope', kind: 'tool', generic: true, size: 'large', glyph: { char: '~', drawing: 'rope', ink: 'rope' } },
  { key: 'worms', kind: 'food', generic: true, alive: true, size: 'small', glyph: { char: ',', drawing: 'worms', ink: 'worm' } },
  { key: 'key', kind: 'tool', size: 'tiny', glyph: { char: '-', drawing: 'key', ink: 'sulphur' } },
  {
    key: 'shirt', ...CLOTHING, on: 'body', gives: {},
    variety: { pockets: [0, 0, 1, 1, 2], pocketSize: ['plain', 'plain', 'small'] },
  },
  {
    key: 'pants', ...CLOTHING, on: 'legs', gives: { pockets: 3 }, // December 3: "pants - 3 pockets"
    variety: { pockets: [2, 3, 3, 4], pocketSize: ['plain', 'plain', 'small', 'large'] },
  },
  // December 3: "sneakers don't help you with jumps but protect from foot injuries"
  { key: 'sneakers', ...CLOTHING, on: 'feet', gives: { feet: true } },
  { key: 'belt', ...CLOTHING, on: 'waist', gives: { belt: true, holsters: 1 } },
  // his, not generic: "pocket over the heart"
  { key: 'stainedShirt', ...CLOTHING, generic: false, on: 'body', gives: { pockets: 1 } },
]);
