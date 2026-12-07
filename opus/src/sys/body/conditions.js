// The words of the body and the mind (KINDS.conditions, ARCHITECTURE.md 4.3), and the lines they
// make on the attributes page (part 08 O2). Roy asked that the page give a rough idea, in words,
// of how tired you are and of your state of mind, and that the mind's words come from The Way of
// Tarot ("this is very important", December 6). So, under the stats:
//
//   1. how tired you are (B12): rested, tired, weary or sleepless, then spent, failing, winded or
//      weak; exhausted alone. Plain, no colour.
//   2. your state of mind (J11): one word, the first true of table 3.8, in its colour.
//   3. the price of your next waking (O3): "waking 1", under love, its number when you can read
//      your love.
//   4. what ails you, a word or two to a line (O2): what is ending you (empty, bleeding, choking,
//      burning, poisoned, putrid); the needs (starving and its steps, hungry); injuries, gravest
//      first, in flesh; sicknesses; skin and blood; the rest of the mind (the words of the heart and
//      head not on line 2, narcissistic, mourning, indifferent, each dread, nightmares); then the
//      belly's residue words and part 04's faces on the body. At the head's last grade, fool, the
//      mind reads calm and nothing at all is listed: the page reads as if you were well (3.7).
//
// A row: { color: one of the eleven or null (plain), family, weakness: points it counts (B6), order:
// its place in table 3.8 for the mind's words }. Its word is TEXT.body.condition[key]. The colours
// are part 08's table 3.8 and O9; the rest Claude's, provisional. A condition as it comes and goes
// is said in the log, a slot of his (O6), where the action has room for it.

import { TEXT } from '../../text.js';
import { KINDS, defineAttribute, defineKinds, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { perceived } from '../../core/attributes.js';
import { hungerWord, mindWord, tirednessWords, vigourWord, sleepWord } from './sheet.js';
import { injuryList, injuryWord, injuryHow } from './injuries.js';
import { residueWords, SEAT_WORDS, SEAT_COLOR } from './residues.js';
import { mindWords, lastingWords, isFool } from './mind.js';
import { sicknessWords } from './sickness.js';
import { has, isCold, isHot } from './skin.js';
import { bleedingNow } from './blood.js';
import { wakingPrice } from './love.js';
import { lies } from './madness.js';

const MIND = [
  // the state of mind, in the order of table 3.8, each in its colour
  ['crisis', 'black'], ['anguish', 'white'], ['enraged', 'red'], ['afraid', 'white'], ['ruled', 'deep-blue'],
  ['dependent', 'light-green'], ['repressed', 'flesh'], ['confused', 'deep-yellow'], ['unloved', 'deep-green'],
  ['demented', 'deep-blue'], ['bitter', 'deep-green'], ['lunatic', 'deep-blue'], ['depressed', 'deep-green'],
  ['indifferent', 'light-blue'], ['narcissistic', 'white'], ['mourning', 'violet'], ['visionary', 'deep-blue'],
  ['unsatisfied', 'deep-green'], ['anxious', 'white'], ['aware', 'light-yellow'], ['triumphant', 'red'],
  ['content', 'deep-green'], ['calm', 'deep-yellow'],
];
const row = (key, color, family, weakness = 0, order = 0) => ({ key, color, family, weakness, order });

defineKinds('conditions', [
  // how tired you are: sleep, breath, the sum (B12, K1)
  row('rested', null, 'sleep'), row('tired', null, 'sleep'), row('weary', null, 'sleep', 1), row('sleepless', null, 'sleep', 2),
  row('winded', null, 'breath'), row('spent', null, 'breath'),
  row('weak', null, 'sum'), row('failing', null, 'sum'), row('exhausted', null, 'sum'),
  ...MIND.map(([key, color], k) => row(key, color, 'mind', ['bitter', 'unloved'].includes(key) ? 1 : 0, k + 1)),
  // the head's last grade, and the traumas listed under (3.7, 3.8)
  row('fool', 'deep-blue', 'mind'), row('dread', null, 'trauma'), row('nightmares', null, 'trauma'),
  // the needs (D2, D3; A4)
  row('full', null, 'needs'), row('hungry', null, 'needs'), row('starving', null, 'needs'),
  row('weakened', null, 'vigour', 2), row('starved', null, 'vigour', 4), row('wasted', null, 'vigour', 6),
  row('grown', null, 'vigour'), row('fat', null, 'vigour'),
  // love at 0 (L8); a body at a third of its hp or less (3.2, 3.10)
  row('empty', null, 'love'), row('dying', null, 'hp'),
  // the belly's residue, in red (3.6, O9)
  row('impure', 'red', 'residue'), row('polluted', 'red', 'residue', 1), row('toxic', 'red', 'residue', 2), row('putrid', 'red', 'residue', 3),
  // the skin, the air and the blood (3.3)
  row('wet', null, 'skin'), row('cold', null, 'skin', 1), row('hot', null, 'skin'), row('burning', null, 'skin'),
  row('choking', null, 'skin'), row('bleeding', null, 'blood'), row('pale', null, 'blood', 1), row('poisoned', null, 'blood'),
  row('slowed', null, 'skin'), row('blind', null, 'skin'), row('held', null, 'skin'),
  // helpless, and after (A11, E8)
  row('knockedOut', null, 'helpless'), row('stunned', null, 'helpless'), row('fainted', null, 'helpless'),
  row('asleep', null, 'helpless'), row('cowed', null, 'animal'),
  // part 04's faces of the colours on the body (3.3), each in its colour
  row('healing', 'flesh', 'face'), row('fed', 'deep-green', 'face'), row('swallowed', 'deep-green', 'face'), row('light', 'light-blue', 'face'),
  row('still', 'light-blue', 'face'), row('unnoticed', 'violet', 'face'), row('nightEyed', 'black', 'face'), row('pure', 'white', 'face'),
  row('dry', 'light-yellow', 'face'), row('sick', 'black', 'face'),
  // sicknesses and parasites, as they show (3.5)
  row('queasy', null, 'sickness', 1), row('fevered', null, 'sickness', 2), row('ague', null, 'sickness'), row('shaking', null, 'sickness', 2),
  row('flux', null, 'sickness', 1), row('worms', null, 'sickness', 1), row('coughing', null, 'sickness', 1), row('lousy', null, 'sickness'),
  row('dance', null, 'sickness'), row('sacredFire', null, 'sickness'),
  // an animal's worst injury as one word (3.10), and a stat far from ordinary (O5)
  row('lame', 'flesh', 'injury'), row('grounded', 'flesh', 'injury'), row('halfBlind', 'flesh', 'injury'),
  ...['strong', 'feeble', 'quick', 'slow', 'keen', 'unaware', 'stubborn', 'timid', 'solitary'].map((k) => row(k, null, 'stat')),
]);

// An observed body's words in front of its name (core's readout reads TEXT.readout.modifier): the
// body's words for it, from text/body.js, wherever core has none of its own.
for (const key of Object.keys(KINDS.conditions)) TEXT.readout.modifier[key] ??= TEXT.body.condition[key];

const word = (key) => TEXT.body.condition[key];
const colorOf = (key) => KINDS.conditions[key]?.color ?? null;
const line = (key, how = []) => ({ text: how.length ? TEXT.body.how(word(key), how) : word(key), ...(colorOf(key) && { color: colorOf(key) }) });

// ---- the page --------------------------------------------------------------------------------------

// 1. how tired you are (the body speaks: it never lies, not even to a fool)
defineAttribute({ order: 10, lines: (g) => (g.body ? [{ text: TEXT.body.words(tirednessWords(g).map(word)) }] : []) });
// 2. your state of mind
defineAttribute({ order: 20, lines: (g) => (g.body ? [line(lies(g, 'mind') ?? mindWord(g))] : []) });
// 3. the price of your next waking, under love: its number while you can read your love
defineAttribute({
  order: 30,
  lines: (g) => (g.body ? [{ text: TEXT.body.waking(perceived(g, 'love') == null ? TEXT.stat.unknown : wakingPrice(g)) }] : []),
});

// 4. what ails you, in the order of O2.
export function ailLines(g) {
  if (!g.body || isFool(g)) return [];
  const out = [];
  const one = (key, how) => out.push(line(key, how));
  // what is ending you
  if (g.love <= 0) one('empty');
  if (bleedingNow(g, g)) one('bleeding');
  for (const k of ['choking', 'burning', 'poisoned']) if (has(g, g, k)) one(k);
  if (residueWords(g).includes('putrid')) one('putrid');
  // the needs
  for (const k of [hungerWord(g), vigourWord(g)]) if (k) one(k);
  // injuries, gravest first, in flesh; then the places mended crooked
  for (const { place, inj } of injuryList(g, g)) out.push({ text: TEXT.body.how(injuryWord(place, inj), injuryHow(inj)), color: 'flesh' });
  for (const place of Object.keys(g.body.crooked ?? {})) if (!g.body.injuries[place]) out.push({ text: TEXT.body.injury.crooked(TEXT.body.injury.place[place]), color: 'flesh' });
  // sicknesses
  for (const { key, how } of sicknessWords(g, g)) one(key, how);
  // skin and blood
  if (g.body.pale > 0) one('pale');
  for (const k of ['wet', 'held', 'blind', 'slowed']) if (has(g, g, k)) one(k);
  if (isCold(g, g)) one('cold');
  if (isHot(g, g) && !has(g, g, 'burning')) one('hot');
  // the rest of the mind: its words not on line 2, then what lasts
  const mind = mindWords(g);
  const tarot = new Set([...SEAT_WORDS.gall, ...SEAT_WORDS.vapour, 'narcissistic', 'mourning', 'indifferent', 'crisis', 'anguish']);
  for (const k of mind.slice(1)) if (tarot.has(k)) one(k);
  for (const { key, how } of lastingWords(g)) one(key, how);
  // the belly's residue words, and part 04's faces on the body while they last
  for (const k of residueWords(g)) if (SEAT_WORDS.tartar.includes(k) && k !== 'putrid') one(k);
  for (const k of ['healing', 'fed', 'swallowed', 'light', 'still', 'unnoticed', 'nightEyed', 'pure', 'dry', 'sick']) if (has(g, g, k)) one(k);
  return lies(g, 'ails', out) ?? out;
}
defineAttribute({ order: 40, lines: (g) => ailLines(g) });

// The residue words take their seat's colour (O9).
for (const [seat, words] of Object.entries(SEAT_WORDS)) for (const w of words) KINDS.conditions[w].color ??= SEAT_COLOR[seat];

// ---- in the log, as they come and go (O6) ----------------------------------------------------------------

// The words said as they come and as they go, in his slots: the skin and the blood, sicknesses as
// they show, the ladder of waking past tired, the seats' words, the traumas, anguish. (Hunger,
// tiredness, breath and injuries say their own; the mind's words of the moment are not said.)
const ANNOUNCED = new Set(['wet', 'cold', 'hot', 'burning', 'poisoned', 'held', 'blind', 'slowed', 'weary', 'sleepless', 'anguish',
  'queasy', 'fevered', 'ague', 'flux', 'worms', 'coughing', 'lousy', 'dance', 'sacredFire', 'dread', 'nightmares', 'mourning', 'indifferent',
  ...SEAT_WORDS.tartar, ...SEAT_WORDS.gall, ...SEAT_WORDS.vapour]);
function wordsNow(g) {
  const now = new Set();
  for (const k of ['wet', 'hot', 'burning', 'poisoned', 'held', 'blind', 'slowed']) if (has(g, g, k)) now.add(k);
  if (isCold(g, g)) now.add('cold');
  now.add(sleepWord(g));
  if (mindWords(g).includes('anguish')) now.add('anguish');
  for (const { key } of sicknessWords(g, g)) now.add(key);
  for (const w of residueWords(g)) now.add(w);
  for (const { key } of lastingWords(g)) now.add(key);
  for (const k of mindWords(g)) if (['mourning', 'indifferent'].includes(k)) now.add(k);
  return [...now].filter((k) => ANNOUNCED.has(k));
}
on('turn.after', (g, ev, t) => {
  if (t.died || !g.body || g.body.collapsed || g.body.out) return;
  const told = (g.body.told.words ??= {});
  const now = wordsNow(g);
  for (const k of now) {
    if (told[k]) continue;
    const l = TEXT.body.log.comes(word(k));
    if (!canSay(g, l)) continue;
    say(g, l, 'bad');
    told[k] = true;
  }
  for (const k of Object.keys(told)) {
    if (now.includes(k)) continue;
    delete told[k];
    const l = TEXT.body.log.goes(word(k));
    if (canSay(g, l)) say(g, l, 'good');
  }
}, { order: 30 });
