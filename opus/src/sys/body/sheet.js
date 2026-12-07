// The sheet (part 08 A): what every body is, read from its lines. You are g; an animal is its
// record. Each has hp, energy and a body record (g.body; animal.body). From them: weakness, the
// top of energy and of hp, spent and winded, helpless, the words of how tired you are and of your
// state of mind, and the words an observed body shows. Nothing here changes a body: the clocks do
// (clock.js), and what spends or harms it (energy.js, combat.js).

import { CONFIG } from '../../config.js';
import { KINDS, on } from '../../core/hooks.js';
import { statOf } from './effects.js';
import { tired } from './sleep.js';
import { injuriesWeakness, injuryList, hurtsOf, bleeds, injuriesOf } from './injuries.js';
import { residueWords, seatWord, animalTaintWord } from './residues.js';
import { mindWords } from './mind.js';
import { sicknessWeakness } from './sickness.js';
import { has, isCold, isHot, coldFromHunger } from './skin.js';
import { rowOf, isHostile } from '../animals/api.js';

// Your body record (ARCHITECTURE.md 3.6), made when a game begins: one meal in you (D1).
export function makeBody(g) {
  const P = CONFIG.body.player;
  return {
    belly: CONFIG.body.belly.start, // meals, 0 to 2 (D1)
    vigour: 0, // 0 to -4: what hunger has taken (A4)
    at: g.turn, // the turn the clocks last ran to
    healAt: g.turn, // the turn injuries last mended to (a bed counts its turns twice)
    emptyFor: 0, // turns the belly has stayed empty since a step of vigour last went (D3)
    fed: 0, // meals eaten toward lifting the next step of vigour (D4)
    steps: 0, // steps toward the next energy spent (1 every 20, B2)
    hard: 0, // hard steps toward the next energy spent (1 every 5, B2)
    limp: 0, // steps toward the next slow one, limping (F5)
    still: true, // nothing spent and no step this action: breath comes back (B3)
    breath: 0, // still turns toward the next energy back
    rest: 0, // quiet turns toward the next hp back (A3)
    worked: 0, // energy spent toward the next twentieth of a meal (D9)
    held: false, // energy above its top since a waking, which drains and never comes back (M3)
    heldFor: 0,
    collapsed: null, // { due } as exhaustion comes; { since, until } while you lie (B8)
    out: null, // lying helpless for another cause: { why, until } (knocked out, fainted, asleep, stunned)
    doses: [], // [{ line, does, much, source, until, ... }] (effects.js)
    conditions: {}, // { word: { since, until } }
    injuries: {}, // { head|chest|belly|arm|leg: { kind, grade, since, left, tended, bled, name } }
    crooked: {}, // places mended crooked, for good (F8)
    pale: 0, // steps of blood lost, 0 to 3 (F6)
    bleedFor: 0, // turns of bleeding toward the next step of pale
    paleFor: 0, // fed turns toward a step of pale back
    sick: {}, // sicknesses and their courses (sickness.js)
    residue: { tartar: 0, gall: 0, vapour: 0, taken: { tartar: 0, gall: 0, vapour: 0 } },
    strain: 0, // turns held at the mood's top, toward a crisis (J4)
    crisis: null, // { until, of } while in crisis (J5)
    crises: 0, // how many you have had
    lastFright: null, // what frightened you last: { of, turn }
    traumas: [], // [{ key: 'dread', of, grade, since, facedAt } | { key: 'nightmares', left } | ...]
    triumph: -1, // triumphant until this turn (J12)
    wakings: 0, // how many times you have woken after a death
    phantoms: [], // what madness shows: [{ depth, room, x, y, kind }] (madness.js)
    told: { breath: null, hungry: false, starving: false, vigour: 0, words: {}, air: 0 }, // what the log has said
    stats: { speed: P.speed, perception: P.perception }, // strength and will stay g.str, g.will
  };
}
on('newGame', (g) => {
  g.body = makeBody(g);
}, { order: -100 });

// ---- lines -----------------------------------------------------------------------------------

const recOf = (g, who) => (who === g ? g.body : (who.body ??= {}));
export const vigourOf = (g, who) => (who === g ? g.body.vigour : who.vigour ?? 0);
export const energyOf = (g, who) => who.energy ?? CONFIG.body.energy.max;
export const topHp = (g, who) => statOf(g, who, 'topHp');
export const paleOf = (g, who) => recOf(g, who)?.pale ?? 0;

// Turns you have been awake (K1).
export const awake = (g) => g.turn - g.wokeAt;
// The ladder of waking (K1): rested, tired, weary, sleepless.
export function sleepWord(g) {
  const W = CONFIG.body.waking;
  const a = awake(g);
  if (a >= W.sleepless) return 'sleepless';
  if (a >= W.weary) return 'weary';
  return tired(g) ? 'tired' : 'rested';
}

// Weakness (B6): one hidden sum of what is wrong with a body. Each step of vigour below nothing
// counts 2; each injury its grade's; each step of pale 1; cold 1; each sickness as it shows; for
// you, weary 1 and sleepless 2, and the belly's and the heart's residues (polluted 1, toxic 2,
// putrid 3; bitter 1, unloved 1); and what doses add (a poison).
export function weaknessOf(g, who) {
  const W = CONFIG.body.weakness;
  let w = W.vigour * Math.max(0, -vigourOf(g, who));
  w += injuriesWeakness(g, who);
  w += Math.min(CONFIG.body.blood.most, paleOf(g, who));
  if (isCold(g, who) && !coldFromHunger(g, who)) w += KINDS.conditions.cold.weakness;
  w += sicknessWeakness(g, who);
  if (who === g && g.body) {
    w += KINDS.conditions[sleepWord(g)]?.weakness ?? 0;
    for (const word of residueWords(g)) w += KINDS.conditions[word]?.weakness ?? 0;
  }
  return w + (statOf(g, who, 'weakness') ?? 0);
}

// Each point of weakness takes 1 from the top of energy (B6).
export const topEnergy = (g, who) => Math.max(0, CONFIG.body.energy.max - weaknessOf(g, who));

// Spent: no breath left (B4, B5). Winded: 2 or less.
export const isSpent = (g, who) => energyOf(g, who) <= 0;
export const isWinded = (g, who) => energyOf(g, who) <= CONFIG.body.energy.winded;

// Exhausted: weakness at its top (B8).
export const isExhausted = (g, who) => weaknessOf(g, who) >= CONFIG.body.weakness.exhausted;

// Helpless (A11): cannot act and is always hit. Asleep; lying in a collapse; knocked out,
// stunned, fainted; held still or swallowed by part 04's doses.
export function isHelpless(g, who) {
  const rec = recOf(g, who);
  if (who === g) {
    if (!rec) return false;
    if (rec.collapsed?.until || rec.out) return true;
  } else if (who.asleep) return true;
  const c = rec?.conditions ?? {};
  return !!(c.knockedOut || c.stunned || c.fainted || c.still || c.swallowed);
}

// What lies helpless and why, as a word for the middle of a readout ("toad, knocked out, dirt";
// 3.10), or null.
export function helplessWord(g, who) {
  const c = recOf(g, who)?.conditions ?? {};
  for (const k of ['knockedOut', 'stunned', 'fainted', 'exhausted', 'still', 'swallowed']) if (c[k]) return k;
  return null;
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

// How tired you are (B12): rested, tired, weary or sleepless, then the first true of spent,
// failing, winded, weak; exhausted alone.
export function tirednessWords(g) {
  const W = CONFIG.body.weakness;
  const w = weaknessOf(g, g);
  if (w >= W.exhausted) return ['exhausted'];
  const sleep = sleepWord(g);
  const breath = isSpent(g, g) ? 'spent' : w >= W.failing ? 'failing' : isWinded(g, g) ? 'winded' : w >= W.weak ? 'weak' : null;
  return breath ? [sleep, breath] : [sleep];
}

// Your state of mind, in one word (J3, J11): the first true in the order of table 3.8. `mood`
// reads the mood's bands at another mood than yours.
export function mindWord(g, mood = g.mood ?? 0) {
  return mindWords(g, mood)[0] ?? 'calm';
}
export const isAfraid = (g) => ['afraid', 'anguish'].includes(mindWord(g)) && !isHot(g, g);
export const isEnraged = (g) => mindWord(g) === 'enraged' || (mindWord(g) === 'anguish' && isHot(g, g));

// What an observed body shows before its name (3.10), gravest first: burning, bleeding, dying,
// poisoned or sick, wounded, its worst injury (lame, grounded, half-blind), the seats' words of
// its taint, enraged or afraid (unless what it is doing says as much), part 04's faces, spent,
// cowed, starved or weakened, wet or cold, grown or fat, content or solitary; with keen perception
// (13 or more) a stat far from ordinary. With poor perception (7 or less) only the first. Keys of
// TEXT.body.condition; the readout shows the first two.
export function modifierOf(g, who) {
  const words = [];
  const c = recOf(g, who)?.conditions ?? {};
  const push = (w) => w && !words.includes(w) && words.push(w);
  if (c.burning) push('burning');
  if (Object.values(injuriesOf(g, who)).some(bleeds)) push('bleeding');
  const top = topHp(g, who);
  if (who.hp <= top / 3) push('dying');
  if (c.poisoned) push('poisoned');
  if (c.sick) push('sick');
  if (who.hp < top && who.hp > top / 3) push('wounded');
  // its worst injury as one word: a limb it moves on lame, a wing grounded, the head half-blind;
  // any other reads as wounded, said once
  const worst = injuryList(g, who)[0];
  if (worst) {
    const own = worst.place === 'leg' ? 'lame' : worst.place === 'head' ? 'halfBlind' : worst.place === 'arm' && [].concat(rowOf(who)?.moves ?? []).includes('flies') ? 'grounded' : null;
    if (own) push(own);
    else if (!words.includes('dying')) push('wounded');
  }
  if (who !== g) push(animalTaintWord(who));
  if (who !== g && !who.asleep && who.stirred && !isHostile(who)) push(isHot(g, who) ? 'enraged' : 'afraid');
  for (const k of ['ruled', 'dependent', 'repressed', 'confused', 'dry', 'aware', 'light', 'unnoticed']) if (c[k]) push(k);
  if (isSpent(g, who)) push('spent');
  if (c.cowed) push('cowed');
  const v = vigourOf(g, who);
  if (v <= -2) push('starved');
  else if (v < 0) push('weakened');
  if (c.wet) push('wet');
  if (isCold(g, who)) push('cold');
  if (v >= 2) push('fat');
  else if (v > 0) push('grown');
  if (c.mourning) push('mourning');
  if (c.content) push('content');
  const perception = g.body ? statOf(g, g, 'perception') : 10;
  if (who !== g && perception >= 13) for (const w of statWords(g, who)) push(w);
  return perception <= 7 ? words.slice(0, 1) : words;
}

// A stat far from ordinary, as a word (3.10): 13 or more, 7 or less.
export function statWords(g, who) {
  const out = [];
  const pairs = [['strength', 'strong', 'feeble'], ['speed', 'quick', 'slow'], ['perception', 'keen', 'unaware'], ['will', 'stubborn', 'timid']];
  for (const [line, hi, lo] of pairs) {
    const v = statOf(g, who, line);
    if (v >= 13) out.push(hi);
    else if (v <= 7) out.push(lo);
  }
  return out;
}

// ---- your swing --------------------------------------------------------------------------------

// The chance your blow lands (E1): 85 in a hundred, less 5 for each point of weakness, 15 when you
// are afraid, 10 enraged, 30 blind, 5 for a slight arm; spent, half as often (B5). Never under 5
// nor over 95.
export function swingOf(g) {
  const S = CONFIG.body.swing;
  const M = CONFIG.body.mind;
  let p = CONFIG.body.playerHits - CONFIG.body.weakness.swing * weaknessOf(g, g);
  if (isAfraid(g)) p -= M.afraidSwing;
  else if (isEnraged(g)) p -= M.enragedSwing;
  if (has(g, g, 'blind')) p -= M.blindSwing;
  p -= hurtsOf(g, g).swing ?? 0;
  p = Math.max(S.least, Math.min(S.most, p));
  if (isSpent(g, g)) p *= S.spent;
  return Math.max(S.least, p);
}

// Re-exported for the seats' words (residues.js).
export { seatWord };
