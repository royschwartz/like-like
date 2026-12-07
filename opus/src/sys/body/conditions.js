// The words of the body and the mind (KINDS.conditions, ARCHITECTURE.md 4.3), and the lines they
// make on the attributes page (part 08 O2). Roy asked that the page give a rough idea, in words,
// of how tired you are and of your state of mind, and that the mind's words come from The Way of
// Tarot ("this is very important", December 6). So, under the stats:
//
//   1. how tired you are (B12): rested or tired, then spent, failing, winded or weak; exhausted
//      alone. Plain, no colour.
//   2. your state of mind (J11): one word from the mood, calm, anxious, afraid or anguish, in its
//      colour from table 3.8.
//   3. what ails you: empty (no love left), then the needs (hungry or starving, and the steps of
//      vigour lost), then the afflictions (afflictions.js).
//
// A row: { color: one of the eleven or null (plain), family, weakness: points it counts (B6), order:
// its place in table 3.8 for the mind's words }. Its word is TEXT.body.condition[key]. The colours
// are part 08's table 3.8; the rest Claude's, provisional.

import { TEXT } from '../../text.js';
import { KINDS, defineAttribute, defineKinds } from '../../core/hooks.js';
import { hungerWord, mindWord, tirednessWords, vigourWord } from './sheet.js';

defineKinds('conditions', [
  // how tired you are: sleep, breath, the sum (B12)
  { key: 'rested', color: null, family: 'sleep', weakness: 0, order: 0 },
  { key: 'tired', color: null, family: 'sleep', weakness: 0, order: 0 },
  { key: 'winded', color: null, family: 'breath', weakness: 0, order: 0 },
  { key: 'spent', color: null, family: 'breath', weakness: 0, order: 0 },
  { key: 'weak', color: null, family: 'sum', weakness: 0, order: 0 },
  { key: 'failing', color: null, family: 'sum', weakness: 0, order: 0 },
  { key: 'exhausted', color: null, family: 'sum', weakness: 0, order: 0 },
  // the state of mind, in the order of table 3.8, each in its colour
  { key: 'anguish', color: 'white', family: 'mind', weakness: 0, order: 2 }, // mortal chill
  { key: 'afraid', color: 'white', family: 'mind', weakness: 0, order: 4 }, // white's bad face, fear
  { key: 'anxious', color: 'white', family: 'mind', weakness: 0, order: 19 }, // white, short of fear
  { key: 'calm', color: 'deep-yellow', family: 'mind', weakness: 0, order: 23 }, // receptive intelligence
  // the needs (D2, D3; A4)
  { key: 'full', color: null, family: 'needs', weakness: 0, order: 0 },
  { key: 'hungry', color: null, family: 'needs', weakness: 0, order: 0 },
  { key: 'starving', color: null, family: 'needs', weakness: 0, order: 0 },
  { key: 'weakened', color: null, family: 'vigour', weakness: 2, order: 0 },
  { key: 'starved', color: null, family: 'vigour', weakness: 4, order: 0 },
  { key: 'wasted', color: null, family: 'vigour', weakness: 6, order: 0 },
  // love at 0 (L8)
  { key: 'empty', color: null, family: 'love', weakness: 0, order: 0 },
  // a body at a third of its hp or less (3.2, 3.10)
  { key: 'dying', color: null, family: 'hp', weakness: 0, order: 0 },
]);

const word = (key) => TEXT.body.condition[key];
const line = (key) => ({ text: word(key), ...(KINDS.conditions[key]?.color && { color: KINDS.conditions[key].color }) });

// 1. how tired you are
defineAttribute({ order: 10, lines: (g) => (g.body ? [{ text: TEXT.body.words(tirednessWords(g).map(word)) }] : []) });
// 2. your state of mind
defineAttribute({ order: 20, lines: (g) => (g.body ? [line(mindWord(g))] : []) });
// 3. what ails you: what is ending you, then the needs (O2)
defineAttribute({ order: 40, lines: (g) => (g.love <= 0 ? [line('empty')] : []) });
defineAttribute({ order: 42, lines: (g) => (g.body ? [hungerWord(g), vigourWord(g)].filter(Boolean).map(line) : []) });
