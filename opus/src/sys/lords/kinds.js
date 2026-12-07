// The eleven kinds of lord (part 06's catalogue, tables 3.1 and 3.2, its records in 3.3), as rows of
// KINDS.lords. A game holds three of them (the plan's LORDS: the Aware Lantern, the Nameless Shell,
// the Impersonal Guide); the other eight are rows only, so every kind's numbers are in one place
// and the shared rules read them alike. Every number is part 06's guess (its `~`).
//
// A row: sign (his drawing on the lords' sheet, 'lord-N'), color, squares [across, down] (rule 4:
// the upper row is the crown's), char (the font's fallback), rise (a sign taller than its square:
// it rises over the square behind it), hp, blow { much, kind, lands (in a hundred; 1 sure), reach
// (squares) }, depth (of sleep; null: never sleeps), fill (in love; null: never full), pull (its
// taking's weight against your will; null: sure or none), force (its top), falls (away from the
// domain its force falls a point in so many turns), sleeps (its level), moves ('never', 'walks',
// 'swims', 'flies'), places (where it may appear: rule 60), kin, bane (the colour that undoes it),
// resists (colours that do it half), light ({ asleep, awake }: the reach of its own light),
// faces ({ good, bad }: the conditions its giving leaves, part 04's faces of its colour), minds
// (what raises its regard beyond the table), feint (its middle word while it sleeps, when it lies).
// Its words (names, what it is seen as, its temple) are TEXT.lords under the same key.
//
// The signs (Claude's pick, the join's section 6 and part 06's table 3.1, which agree): each sign
// is the lord whose colour and nature it draws. 7, the tall ribbed cage narrow at the waist, is a
// lantern's frame: the Aware Lantern. 3, the tall closed oval split and barred down the middle, is a
// beetle's back and a shut double door: the Nameless Shell, which lies before the great door. 11,
// the shaft with a pierced diamond at each end, is a key with two bits, a staff pointing both ways:
// the Impersonal Guide, who goes between. The rest as the join numbers them.

import { defineKinds } from '../../core/hooks.js';

const lord = (key, row) => ({ key, rise: 0, ...row, glyph: { char: row.char, drawing: `lord-${row.sign}`, color: row.color, span: row.squares } });

export const LORD_ROWS = [
  lord('perfectMirror', {
    sign: 1, color: 'white', squares: [1, 1], char: 'O', hp: 16, blow: { much: 1, kind: 'burning', lands: 1, reach: 6 },
    depth: 30, fill: 9, pull: 14, force: 10, reach: 6, falls: 25, sleeps: 11, moves: 'never', places: 'stillWater',
    kin: null, bane: 'black', resists: ['white'], light: { asleep: 0, awake: 0 }, faces: { good: 'pure', bad: 'afraid' },
    minds: { light: true, sound: false, steps: false }, feint: null, takes: { much: 1, every: 6 },
  }),
  lord('waterOfHeaven', {
    sign: 4, color: 'light-blue', squares: [2, 2], char: 'W', hp: 14, blow: { much: 5, kind: 'sharp', lands: 0.75, reach: 1 },
    depth: 10, fill: 6, pull: 14, force: 6, reach: 10, falls: 25, sleeps: 11, moves: 'swims', places: 'water',
    kin: 'pillarOfOrder', bane: 'red', resists: ['light-blue', 'deep-blue'], light: { asleep: 1, awake: 1 }, faces: { good: 'light', bad: 'still' },
    minds: { light: false, sound: true, steps: true }, feint: null, takes: { much: 1, every: 2 },
  }),
  lord('pillarOfOrder', {
    sign: 5, color: 'deep-blue', squares: [1, 2], char: 'I', hp: 18, blow: { much: 12, kind: 'blunt', lands: 0.8, reach: 1 },
    depth: 30, fill: 6, pull: 16, force: 6, reach: 10, falls: 25, sleeps: 11, moves: 'never', places: 'way',
    kin: 'waterOfHeaven', bane: 'deep-yellow', resists: ['light-blue', 'deep-blue'], light: { asleep: 1, awake: 1 }, faces: { good: null, bad: 'ruled' },
    minds: { light: false, sound: false, steps: true }, feint: null, takes: { much: 1, every: 3 },
  }),
  lord('awareLantern', {
    sign: 7, color: 'light-yellow', squares: [1, 2], char: 'L', hp: 12, blow: { much: 3, kind: 'burning', lands: 1, reach: 6 },
    depth: 20, fill: 6, pull: 13, force: 8, reach: 8, falls: 25, sleeps: 11, moves: 'never', places: 'dark',
    kin: 'numerousMind', bane: 'deep-green', resists: ['light-yellow', 'deep-yellow'], light: { asleep: 1.5, awake: 8 }, faces: { good: 'sharp', bad: 'dry' },
    minds: { light: true, sound: true, steps: true, glow: true }, feint: 'lantern', takes: { much: 1, every: 6, narrowed: 2, narrowsAfter: 30 },
  }),
  lord('numerousMind', {
    sign: 10, color: 'deep-yellow', squares: [1, 1], char: 'M', hp: 6, blow: { much: 1, kind: 'sharp', lands: 1, reach: 6 },
    depth: 20, fill: null, pull: 12, force: 10, reach: 6, falls: 25, sleeps: 11, moves: 'never', places: 'small',
    kin: 'awareLantern', bane: 'deep-blue', resists: ['light-yellow', 'deep-yellow'], light: { asleep: 1.5, awake: 1.5 }, faces: { good: 'calm', bad: 'confused' },
    minds: { light: false, sound: true, steps: true }, feint: null, takes: { much: 1, every: 20 },
  }),
  lord('impersonalGuide', {
    sign: 11, color: 'violet', squares: [1, 1], rise: 1, char: 'G', hp: 18, blow: { much: 5, kind: 'sharp', lands: 0.7, reach: 1 },
    depth: null, fill: null, pull: null, force: 12, reach: 4, falls: 50, sleeps: 11, moves: 'walks', places: 'crossing',
    kin: null, bane: 'flesh', resists: ['violet'], light: { asleep: 1, awake: 1 }, faces: { good: 'unnoticed', bad: 'poisoned' },
    minds: { light: false, sound: false, steps: false }, feint: null, takes: null, round: true,
  }),
  lord('doubleHeart', {
    sign: 6, color: 'flesh', squares: [1, 1], rise: 1, char: 'H', hp: 10, blow: { much: 3, kind: 'sharp', lands: 0.6, reach: 1 },
    depth: 20, fill: 8, pull: 15, force: 12, reach: 5, falls: 25, sleeps: 12, moves: 'walks', places: 'bed',
    kin: 'instinctiveEagle', bane: 'violet', resists: ['flesh', 'red'], light: { asleep: 1, awake: 1 }, faces: { good: 'healing', bad: 'repressed' },
    minds: { light: false, sound: true, steps: true }, feint: 'dying', takes: { much: 1, every: 2 },
  }),
  lord('instinctiveEagle', {
    sign: 8, color: 'red', squares: [2, 2], char: 'E', hp: 14, blow: { much: 8, kind: 'sharp', lands: 0.8, reach: 1 },
    depth: 10, fill: 8, pull: null, force: 10, reach: 7, falls: 25, sleeps: 12, moves: 'flies', places: 'blood',
    kin: 'doubleHeart', bane: 'light-blue', resists: ['red', 'flesh'], light: { asleep: 1, awake: 1 }, faces: { good: null, bad: 'enraged' },
    minds: { light: false, sound: true, steps: true }, feint: 'wounded', takes: { much: 1, every: 5 },
  }),
  lord('celestialRoot', {
    sign: 2, color: 'light-green', squares: [1, 2], char: 'R', hp: 14, blow: { much: 1, kind: 'sharp', lands: 0.8, reach: 1 },
    depth: 20, fill: null, pull: null, force: 12, reach: 5, falls: 25, sleeps: 12, moves: 'never', places: 'growing',
    kin: 'generousTree', bane: 'white', resists: ['light-green', 'deep-green'], light: { asleep: 1, awake: 1 }, faces: { good: null, bad: 'dependent' },
    minds: { light: false, sound: false, steps: false }, feint: null, takes: { much: 1, every: 10 },
  }),
  lord('generousTree', {
    sign: 9, color: 'deep-green', squares: [2, 2], char: 'T', hp: 16, blow: { much: 3, kind: 'blunt', lands: 1, reach: 1 },
    depth: null, fill: null, pull: null, force: 6, reach: 11, falls: 25, sleeps: 12, moves: 'never', places: 'fertile',
    kin: 'celestialRoot', bane: 'light-yellow', resists: ['light-green', 'deep-green'], light: { asleep: 1.5, awake: 1.5 }, faces: { good: 'fed', bad: 'swallowed' },
    minds: { light: false, sound: false, steps: false }, feint: null, takes: { much: 1, every: 2 },
  }),
  lord('namelessShell', {
    sign: 3, color: 'black', squares: [1, 2], char: 'S', hp: 20, blow: { much: 8, kind: 'sharp', lands: 0.7, reach: 2 },
    depth: 30, fill: 8, pull: null, force: 6, reach: 11, falls: 25, sleeps: 12, moves: 'never', places: 'dead',
    kin: null, bane: 'light-green', resists: ['black'], light: { asleep: 0, awake: 0 }, faces: { good: 'nightEyed', bad: 'sick' },
    minds: { light: false, sound: false, steps: true, ash: true }, feint: 'dead', takes: null, near: 3, eats: true,
  }),
];

defineKinds('lords', LORD_ROWS);
