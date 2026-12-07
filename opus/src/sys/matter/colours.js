// The eleven essences (part 04 rules 1, 2 and 5): one colour to a dose, a strength (slight, plain,
// heavy, and grave, only made), and one bane each. Siblings (rule 14) are the two shades lunaria
// turns between. Claude's on part 04's tables, provisional.

import { CONFIG } from '../../config.js';

export const COLOURS = ['red', 'flesh', 'deep-green', 'light-green', 'light-yellow', 'deep-yellow', 'deep-blue', 'light-blue', 'violet', 'black', 'white'];

// Rule 5: each undoes the other in the four pairs; in the ring of three, white undoes light green,
// light green black, black white.
export const BANE = {
  red: 'light-blue', 'light-blue': 'red',
  flesh: 'violet', violet: 'flesh',
  'deep-green': 'light-yellow', 'light-yellow': 'deep-green',
  'deep-yellow': 'deep-blue', 'deep-blue': 'deep-yellow',
  'light-green': 'white', black: 'light-green', white: 'black',
};
// Does colour a undo colour b, or b undo a (they meet and both are gone)?
export const undoes = (a, b) => BANE[a] === b || BANE[b] === a;

// Rule 14: the four pairs of siblings: lunaria at its full raises (deep to light, red to flesh), at
// its new lowers.
export const RAISE = { 'deep-yellow': 'light-yellow', 'deep-green': 'light-green', 'deep-blue': 'light-blue', red: 'flesh' };
export const LOWER = Object.fromEntries(Object.entries(RAISE).map(([a, b]) => [b, a]));

// Strength, a step at a time (rules 2, 15, 16, 17).
const S = () => CONFIG.matter.strengths;
export const stronger = (s) => S()[Math.min(S().length - 1, S().indexOf(s) + 1)] ?? s;
export const weaker = (s) => (S().indexOf(s) <= 0 ? null : S()[S().indexOf(s) - 1]);
export const weightOf = (s) => CONFIG.matter.weight[s] ?? 0;
export const isColour = (c) => COLOURS.includes(c);
