// The thirty-three acts and the fifteen books (part 02 sections 3.1 to 3.4): the acts as rows of
// KINDS.acts, the books as rows of the items' table (ARCHITECTURE.md 6.2 rule 1: books are magic's
// to add), their names and descriptions given over to TEXT.items here, as the creatures and daily
// life do theirs.
//
// An act's row: { key, school, color, love, time, target, book, god, lasts, ... }
//   school:  'vital' (the wand, by breath) | 'prayer' (the cup, by voice) | 'divination' (the sword, by gaze)
//   color:   one of the eleven; a prayer's is its god's (rule 1)
//   love:    what it costs (rule 2); time: 'breath' | 'moment' | 'hour' | 'night' (rule 4)
//   target:  'you' | 'touch' (a living thing beside you, or you) | 'sight' (a living thing you see)
//            | 'lord' (a lord you see) | 'hand' (the thing in your hands) | 'edge' (water beside you)
//            | 'bed' (a bed beside you) | 'rope' (a rope you carry or that hangs beside you)
//            | 'carried' (what you carry) | 'seed' (a square beside you that bears) | 'ill' | 'level'
//   book:    'pamphlet' | 'first' | 'second' | 'third'
//   god:     'ophiel' | 'phul' | 'aratron' (prayers)
//   mood:    divination's second price, 'slight' | 'plain' | 'heavy' (rule 9)
//   lasts:   turns what it sets lasts (rule 5), where it lasts
// The rest are each act's own numbers, read by works.js.

import { TEXT } from '../../text.js';
import { defineKinds } from '../../core/hooks.js';

const V = 'vital';
const P = 'prayer';
const D = 'divination';

export const ACTS = [
  // ---- vital magic, the wand: done by breath (3.2) ----------------------------------------------
  { key: 'innerFire', school: V, color: 'red', love: 1, time: 'moment', target: 'you', book: 'pamphlet', belly: 0.1 },
  { key: 'vitalForce', school: V, color: 'flesh', love: 1, time: 'breath', target: 'you', book: 'pamphlet', energy: 4, rest: 60 },
  { key: 'animalStep', school: V, color: 'red', love: 2, time: 'breath', target: 'you', book: 'first', speed: 3, lasts: 30, after: 30, slipSlow: 60 },
  { key: 'longBreath', school: V, color: 'light-blue', love: 2, time: 'breath', target: 'you', book: 'first', lasts: 20, after: 2, slipHeld: 3 },
  { key: 'stableBone', school: V, color: 'flesh', love: 2, time: 'moment', target: 'you', book: 'first', lasts: 150, after: 50 },
  { key: 'wholeFlesh', school: V, color: 'light-green', love: 2, time: 'moment', target: 'you', book: 'second', lasts: 100, belly: 0.5 },
  { key: 'birthOfSeed', school: V, color: 'deep-green', love: 2, time: 'moment', target: 'seed', book: 'second', barren: 1000, bears: 3 },
  { key: 'openEssence', school: V, color: 'light-green', thingColor: true, love: 1, time: 'breath', target: 'hand', book: 'second', lasts: 10 },
  { key: 'wildHeart', school: V, color: 'red', love: 3, time: 'breath', target: 'touch', book: 'third', lasts: 50, rest: 100 },
  { key: 'giftOfWound', school: V, color: 'violet', love: 3, time: 'hour', target: 'ill', book: 'third', graveLove: 5 },
  { key: 'deadFace', school: V, color: 'white', love: 3, time: 'breath', target: 'you', book: 'third', lasts: 30, after: 60, slipSleep: 100 },
  // ---- prayer, the cup: done by voice, heard by a god (3.3) -------------------------------------
  { key: 'smallFortune', school: P, god: 'ophiel', color: 'violet', love: 1, time: 'moment', target: 'you', book: 'pamphlet' },
  { key: 'openEarth', school: P, god: 'aratron', color: 'deep-blue', love: 1, time: 'moment', target: 'you', book: 'pamphlet', lasts: 100 },
  { key: 'voiceOfPeace', school: P, god: 'ophiel', color: 'violet', love: 1, time: 'moment', target: 'sight', book: 'first', lasts: 50 },
  { key: 'solidWater', school: P, god: 'phul', color: 'white', love: 2, time: 'moment', target: 'edge', book: 'first', lasts: 30, slipLasts: 3 },
  { key: 'purityOfFlesh', school: P, god: 'phul', color: 'white', love: 1, time: 'moment', target: 'hand', book: 'first', lasts: 100 },
  { key: 'constantKnot', school: P, god: 'ophiel', color: 'violet', love: 1, time: 'moment', target: 'rope', book: 'second', lasts: 200, climbs: 4 },
  { key: 'houseOfReturn', school: P, god: 'ophiel', color: 'violet', love: 2, time: 'hour', target: 'bed', book: 'second' },
  { key: 'dreamOfHealth', school: P, god: 'phul', color: 'white', love: 3, time: 'moment', target: 'bed', book: 'second', residue: 3, slipBelly: 0.66 },
  { key: 'greatHelp', school: P, god: 'phul', color: 'white', love: 3, time: 'breath', target: 'you', book: 'third' },
  { key: 'eternalMoment', school: P, god: 'aratron', color: 'deep-blue', love: 5, time: 'breath', target: 'sight', book: 'third', lasts: 10, lord: 3, slipLasts: 1 },
  { key: 'returnOfShadow', school: P, god: 'aratron', color: 'deep-blue', love: 3, time: 'breath', target: 'lord', book: 'third' },
  // ---- divination, the sword: done by gaze; what it gives is words (3.4) -------------------------
  { key: 'awareGaze', school: D, color: 'light-yellow', love: 1, time: 'breath', target: 'you', book: 'pamphlet', mood: 'slight', looks: 3, lasts: 50 },
  { key: 'secretTaste', school: D, color: 'deep-yellow', love: 1, time: 'moment', target: 'you', book: 'pamphlet', mood: 'slight', looks: 3, lasts: 50 },
  { key: 'meaningOfLetter', school: D, color: 'light-yellow', love: 1, time: 'moment', target: 'you', book: 'first', mood: 'slight', lasts: 100 },
  { key: 'mirrorOfSelf', school: D, color: 'flesh', love: 1, time: 'moment', target: 'you', book: 'first', mood: 'slight', lasts: 100 },
  { key: 'resultOfUnion', school: D, color: 'deep-yellow', love: 2, time: 'moment', target: 'carried', book: 'first', mood: 'slight' },
  { key: 'darkGaze', school: D, color: 'deep-yellow', love: 2, time: 'breath', target: 'you', book: 'second', mood: 'slight', lasts: 100, reach: 5, perception: 2, slipBlind: 30 },
  { key: 'planOfGround', school: D, color: 'deep-blue', love: 2, time: 'hour', target: 'level', book: 'second', mood: 'slight', lasts: 300 },
  { key: 'verticalGaze', school: D, color: 'light-blue', love: 2, time: 'moment', target: 'level', book: 'second', mood: 'slight', lasts: 300, warns: 5 },
  { key: 'senseOfLiving', school: D, color: 'flesh', love: 3, time: 'moment', target: 'level', book: 'third', mood: 'plain', lasts: 100 },
  { key: 'truthOfShadow', school: D, color: 'violet', love: 3, time: 'moment', target: 'sight', book: 'third', mood: 'heavy', wakes: 1 / 3 },
  { key: 'gazeOfJustice', school: D, color: 'light-yellow', love: 3, time: 'breath', target: 'sight', book: 'third', mood: 'slight', lasts: 20, more: 1 },
];
defineKinds('acts', ACTS);

// Each school's mark, manner, cover colour and seat in the body (rule 7, rule 18's seats).
export const SCHOOLS = {
  vital: { mark: 'wand', manner: 'breath', cover: 'red', seat: 'tartar' },
  prayer: { mark: 'cup', manner: 'voice', cover: 'light-blue', seat: 'gall' },
  divination: { mark: 'sword', manner: 'gaze', cover: 'light-yellow', seat: 'vapour' },
};

// The three gods (rule 34, table 3.10): their colour and what they take.
export const GODS = {
  ophiel: { color: 'violet', share: 'thing' },
  phul: { color: 'white', share: 'warmth' },
  aratron: { color: 'deep-blue', share: 'food' },
};

// The fifteen books (table 3.1): what each holds, the same in every game. A book's body is part
// 07's (pamphlet tiny, book small, large book medium); its `?` is in its school's cover colour.
export const BOOKS = {
  pamphletInnerFire: { body: 'pamphlet', school: V, grade: 'pamphlet', acts: ['innerFire'] },
  pamphletVitalForce: { body: 'pamphlet', school: V, grade: 'pamphlet', acts: ['vitalForce'] },
  pamphletSmallFortune: { body: 'pamphlet', school: P, grade: 'pamphlet', acts: ['smallFortune'] },
  pamphletOpenEarth: { body: 'pamphlet', school: P, grade: 'pamphlet', acts: ['openEarth'] },
  pamphletAwareGaze: { body: 'pamphlet', school: D, grade: 'pamphlet', acts: ['awareGaze'] },
  pamphletSecretTaste: { body: 'pamphlet', school: D, grade: 'pamphlet', acts: ['secretTaste'] },
  firstVitalBook: { body: 'book', school: V, grade: 'first', acts: ['animalStep', 'longBreath', 'stableBone'] },
  firstPrayerBook: { body: 'book', school: P, grade: 'first', acts: ['voiceOfPeace', 'solidWater', 'purityOfFlesh'] },
  firstDivinationBook: { body: 'book', school: D, grade: 'first', acts: ['meaningOfLetter', 'mirrorOfSelf', 'resultOfUnion'] },
  secondVitalBook: { body: 'book', school: V, grade: 'second', acts: ['wholeFlesh', 'birthOfSeed', 'openEssence'] },
  secondPrayerBook: { body: 'book', school: P, grade: 'second', acts: ['constantKnot', 'houseOfReturn', 'dreamOfHealth'] },
  secondDivinationBook: { body: 'book', school: D, grade: 'second', acts: ['darkGaze', 'planOfGround', 'verticalGaze'] },
  largeVitalBook: { body: 'largeBook', school: V, grade: 'third', acts: ['wildHeart', 'giftOfWound', 'deadFace'] },
  largePrayerBook: { body: 'largeBook', school: P, grade: 'third', acts: ['greatHelp', 'eternalMoment', 'returnOfShadow'] },
  largeDivinationBook: { body: 'largeBook', school: D, grade: 'third', acts: ['senseOfLiving', 'truthOfShadow', 'gazeOfJustice'] },
};

// Each book a row of the items' table, as its body is (items' table J), its sign in its cover's
// colour, and what it holds in `book`.
const SIZE = { pamphlet: 'tiny', book: 'small', largeBook: 'medium' };
defineKinds('items', Object.entries(BOOKS).map(([key, b]) => ({
  key,
  kind: 'book',
  generic: true, // as its body is (items' table J): a pamphlet is a pamphlet; what is in it differs
  wears: true,
  ends: 'ruined',
  burns: true,
  soaks: true,
  size: SIZE[b.body],
  ...(b.body === 'largeBook' && { holster: false }),
  glyph: { char: '?', color: SCHOOLS[b.school].cover },
  book: { ...b, color: SCHOOLS[b.school].cover },
})));

// Their names and what they are: the body's (a book shows its school and nothing more until it is
// read: rule 11), given over to TEXT.items, where every thing's words are read.
for (const [key, b] of Object.entries(BOOKS)) {
  for (const part of ['thing', 'slot']) {
    const text = TEXT.items[part][b.body];
    if (TEXT.items[part][key] != null && TEXT.items[part][key] !== text) throw new Error(`items.${part}.${key} is worded twice`);
    TEXT.items[part][key] = text;
  }
}

export const bookOf = (key) => BOOKS[key] ?? null;
// The book an act is in, and its grade.
export const BOOK_OF_ACT = Object.fromEntries(Object.entries(BOOKS).flatMap(([key, b]) => b.acts.map((a) => [a, key])));
