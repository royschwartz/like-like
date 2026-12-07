// The sheet (part 08 A): what every body is, read from its lines. You are g; an animal is its
// record. Each has hp, energy and a body record (g.body; animal.body). From them: weakness, the
// top of energy and of hp, spent and winded, helpless, the words of how tired you are and of your
// state of mind, and the modifier an observed body shows. Nothing here changes a body: the clocks
// do (clock.js), and what spends or harms it (energy.js, combat.js).

import { CONFIG } from '../../config.js';
import { on } from '../../core/hooks.js';
import { statOf } from './effects.js';
import { tired } from './sleep.js';

// Your body record (ARCHITECTURE.md 3.6), made when a game begins: one meal in you (D1).
export function makeBody(g) {
  const P = CONFIG.body.player;
  return {
    belly: CONFIG.body.belly.start, // meals, 0 to 2 (D1)
    vigour: 0, // 0 to -4: what hunger has taken (A4)
    at: g.turn, // the turn the clocks last ran to
    emptyFor: 0, // turns the belly has stayed empty since a step of vigour last went (D3)
    fed: 0, // meals eaten toward lifting the next step of vigour (D4)
    steps: 0, // steps toward the next energy spent (1 every 20, B2)
    still: true, // nothing spent and no step this action: breath comes back (B3)
    breath: 0, // still turns toward the next energy back
    rest: 0, // quiet turns toward the next hp back (A3)
    worked: 0, // energy spent toward the next twentieth of a meal (D9)
    held: false, // energy above its top since a waking, which drains and never comes back (M3)
    heldFor: 0,
    collapsed: null, // { due } as exhaustion comes; { since, until } while you lie (B8)
    doses: [], // [{ line, does, much, source, until, ... }] (effects.js)
    conditions: {}, // { word: { since, until } }
    injuries: {}, // wave A: { head|chest|belly|arm|leg: { kind, grade, until, tended } }
    residue: { tartar: 0, gall: 0, vapour: 0, taken: { tartar: 0, gall: 0, vapour: 0 } },
    strain: 0,
    traumas: [],
    wakings: 0, // how many times you have woken after a death
    told: { breath: null, hungry: false, starving: false, vigour: 0 }, // what the log has said
    stats: { speed: P.speed, perception: P.perception }, // strength and will stay g.str, g.will
  };
}
on('newGame', (g) => {
  g.body = makeBody(g);
}, { order: -100 });

// ---- lines -----------------------------------------------------------------------------------

export const vigourOf = (g, who) => (who === g ? g.body.vigour : who.vigour ?? 0);
export const energyOf = (g, who) => who.energy ?? CONFIG.body.energy.max;
export const topHp = (g, who) => statOf(g, who, 'topHp');

// Weakness (B6): one hidden sum of what is wrong with a body. Each step of vigour below nothing
// counts 2; each built affliction its own (a sprain 1, a broken bone 2, cut feet 0); and what doses
// add (a poison).
export function weaknessOf(g, who) {
  const W = CONFIG.body.weakness;
  let w = W.vigour * Math.max(0, -vigourOf(g, who));
  if (who === g) for (const a of g.afflictions ?? []) w += CONFIG.body.afflictions[a.id]?.weakness ?? 0;
  return w + (statOf(g, who, 'weakness') ?? 0);
}

// Each point of weakness takes 1 from the top of energy (B6).
export const topEnergy = (g, who) => Math.max(0, CONFIG.body.energy.max - weaknessOf(g, who));

// Spent: no breath left (B4, B5). Winded: 2 or less.
export const isSpent = (g, who) => energyOf(g, who) <= 0;
export const isWinded = (g, who) => energyOf(g, who) <= CONFIG.body.energy.winded;

// Exhausted: weakness at its top (B8).
export const isExhausted = (g, who) => weaknessOf(g, who) >= CONFIG.body.weakness.exhausted;

// Helpless (A11): cannot act and is always hit. Asleep (an animal), or lying in a collapse (you).
export function isHelpless(g, who) {
  if (who === g) return !!g.body?.collapsed?.until;
  return !!who.asleep || !!who.body?.conditions?.knockedOut;
}

// ---- words -----------------------------------------------------------------------------------

// The belly's word, if any (D2): starving empty, hungry under a half.
export function hungerWord(g) {
  const b = g.body.belly;
  if (b <= 0) return 'starving';
  if (b < CONFIG.body.belly.hungry) return 'hungry';
  return null;
}
export const isHungry = (g) => hungerWord(g) != null;

// Your vigour's word (A4, D3): weakened, starved, wasted; the fourth step has none, its weakness
// makes you exhausted.
const VIGOUR = { '-1': 'weakened', '-2': 'starved', '-3': 'wasted' };
export const vigourWord = (g) => VIGOUR[g.body.vigour] ?? null;

// How tired you are (B12): rested or tired, then the first true of spent, failing, winded, weak;
// exhausted alone.
export function tirednessWords(g) {
  const W = CONFIG.body.weakness;
  const w = weaknessOf(g, g);
  if (w >= W.exhausted) return ['exhausted'];
  const sleep = tired(g) ? 'tired' : 'rested';
  const breath = isSpent(g, g) ? 'spent' : w >= W.failing ? 'failing' : isWinded(g, g) ? 'winded' : w >= W.weak ? 'weak' : null;
  return breath ? [sleep, breath] : [sleep];
}

// Your state of mind, in one word (J3, J11): calm, anxious, afraid, anguish, from the mood.
export function mindWord(g, mood = g.mood ?? 0) {
  const M = CONFIG.body.mind;
  if (mood >= M.anguish) return 'anguish';
  if (mood >= M.afraid) return 'afraid';
  if (mood >= M.anxious) return 'anxious';
  return 'calm';
}
export const isAfraid = (g) => ['afraid', 'anguish'].includes(mindWord(g));

// What an observed body shows before its name (3.10), gravest first: dying (a third of its hp or
// less) or wounded; spent; weakened or grown by what it has eaten (the built words). The readout
// shows the first two.
export function modifierOf(g, who) {
  const words = [];
  const top = topHp(g, who);
  if (who.hp <= top / 3) words.push('dying');
  else if (who.hp < top) words.push('wounded');
  if (isSpent(g, who)) words.push('spent');
  const v = vigourOf(g, who);
  if (v < 0) words.push('weakened');
  else if (v > 0) words.push('grown');
  return words;
}

// ---- your swing --------------------------------------------------------------------------------

// The chance your blow lands (E1): 85 in a hundred, less 5 for each point of weakness and 15 when
// you are afraid; spent, half as often (B5). Never under 5 nor over 95.
export function swingOf(g) {
  const S = CONFIG.body.swing;
  let p = CONFIG.body.playerHits - CONFIG.body.weakness.swing * weaknessOf(g, g);
  if (isAfraid(g)) p -= CONFIG.body.mind.afraidSwing;
  p = Math.max(S.least, Math.min(S.most, p));
  if (isSpent(g, g)) p *= S.spent;
  return Math.max(S.least, p);
}
