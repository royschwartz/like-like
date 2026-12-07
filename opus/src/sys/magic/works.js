// What each act does (part 02 tables 3.2 to 3.4), through the other systems' apis: the body's one
// form (apply) for every change to a body, the environment for water and wet, life for what arises
// and food, the animals for an animal's push. What an act would do to a lord is asked of the lords
// (hooks below), since only they know a lord; until they answer, the body's form on its record.
//
// WORKS[act] = {
//   find(g, opts, t?)      what it works on: for an aimed act, from the tapped square t; else found
//   can(g, t, opts)        is there anything there it can work on? (else nothing is paid)
//   grave(g, t, opts)      does it cost its higher price?
//   does(g, t, opts, ev)   it goes well
//   slip(g, t, opts, ev)   it slips (its row's slip; with none, the colour's bad face lands on you)
//   choose(g, opts, ev)    a page to choose from before it begins (the gift of the wound)
// }
//
// Hooks this module asks of the lords (wave B): `magic.holdLord` (g, lord, turns, ev) => true,
// `magic.sendHome` (g, lord, ev) => true, `magic.rouse` (g, lord, ev), `magic.readLord` (g, lord)
// => [word], `magic.markLord` (g, lord, turns, ev) => true. Of the creatures and matter:
// `magic.enraged` (g, animal, turns, ev), `magic.bear` (g, { room, x, y, animal }, ev) => true
// (an animal or a plant bears now), `magic.essence` (g, { room, x, y, color, much, turns }, ev) =>
// true (an essence let out as gas), `magic.union` (g, things) => { name } | { color, word }.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { float, pick } from '../../rng.js';
import { COLOURS, KINDS, first, emit, definePage, defineRun } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { currentRoom, setTerrain, fxAt } from '../../core/world.js';
import { openPage, prose } from '../../core/pages.js';
import { held, removeItem, itemRow, climbsOf, atOf, holdAnimal } from '../items/api.js';
import {
  apply, heat, poison, stanch, injuryList, injuriesOf, injure, injuryWord, mendInjury, catchSickness, cure, sickWith,
  residueOf, gradeOf, unload, isKnockedOut, sleepIn, claimBed, topEnergy, hasCondition, isHelpless,
} from '../body/api.js';
import { waterAt, waterKindAt, dryYou, isWet } from '../environment/api.js';
import { arise, corpseAt, isFood, stateOf, taintOfFood, stocksUnder } from '../life/api.js';
import { wakeAnimal, bySpell, animalsIn, isFriend, kindOf as creatureRow } from '../animals/api.js';
import { ms, own, setOn, standing, liftOn } from './state.js';
import { actRow } from './know.js';
import { addLuck } from './luck.js';
import { colourOfThing } from './risk.js';
import { workTurns } from './work.js';

const M = () => CONFIG.magic;
const T = () => TEXT.magic;
const row = (k) => actRow(k);
const rng = (g) => rngOf(g, 'magic');
const isLord = (g, rec) => (g.lords ?? []).includes(rec);

// ---- the colours' faces (part 04 rule 1), in the one form --------------------------------------

const TURNS = { slight: 25, plain: 50, heavy: 100 };
// A colour's bad face on a body: what a slip lands (rule 18), and what an act's own slip may name.
export function badFace(g, who, color, much = 'slight', ev = []) {
  const turns = TURNS[much] ?? 25;
  const long = { dose: turns };
  const source = `magic.${color}`;
  const put = (line) => apply(g, who, { line, does: 'adds', long, source }, { ev });
  switch (color) {
    case 'red':
      heat(g, who, turns);
      if (who === g) apply(g, g, { line: 'mood', does: 'sets', much: 0.5, long, source }, { ev });
      else put('enraged');
      break;
    case 'flesh': put('repressed'); break;
    case 'deep-green': put('swallowed'); break;
    case 'light-green': put('dependent'); break;
    case 'light-yellow': put('dry'); break;
    case 'deep-yellow': put('confused'); break;
    case 'deep-blue': put('ruled'); break;
    case 'light-blue': put('still'); break;
    case 'violet': poison(g, who, much, { source }, ev); break;
    case 'black': put('sick'); break;
    case 'white':
      put('cold');
      if (who === g) apply(g, g, { line: 'mood', does: 'sets', much: 0.5, long, source }, { ev });
      break;
    default:
      break;
  }
}
// A colour's good face, slight: the open essence when nothing else answers for the gas.
export function goodFace(g, who, color, turns, ev = []) {
  const long = { dose: turns };
  const source = `magic.good.${color}`;
  const fx = {
    red: [{ line: 'strength', does: 'adds', much: 1 }],
    flesh: [{ line: 'healing', does: 'adds' }],
    'deep-green': [{ line: 'fed', does: 'adds' }],
    'light-green': [{ line: 'energy', does: 'adds', much: 1, long: 'once' }],
    'light-yellow': [{ line: 'perception', does: 'adds', much: 1 }],
    'deep-yellow': [{ line: 'mood', does: 'takes', much: 0.2, long: 'once' }],
    'deep-blue': [{ line: 'will', does: 'adds', much: 1 }],
    'light-blue': [{ line: 'speed', does: 'adds', much: 1 }, { line: 'light', does: 'adds' }],
    violet: [{ line: 'unnoticed', does: 'adds' }],
    black: [{ line: 'nightEyed', does: 'adds' }],
    white: [{ line: 'pure', does: 'adds' }],
  }[color] ?? [];
  for (const e of fx) apply(g, who, { long, source, ...e }, { ev });
}

// ---- helpers ------------------------------------------------------------------------------------

const bodyOf = (g, t) => (t?.you ? g : t?.body ?? null);
const near = (g, x, y) => Math.max(Math.abs(g.x - x), Math.abs(g.y - y)) <= 1;
// A square beside (x, y) of a room for which test(room, i, x, y) holds, or null.
function besideOf(room, cx, cy, test) {
  const { size, idx } = terrainGrid(room.t);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const [x, y] = [cx + dx, cy + dy];
    if (x < 0 || y < 0 || x >= size || y >= size) continue;
    if (test(room, idx(x, y), x, y)) return { room, x, y, i: idx(x, y) };
  }
  return null;
}
// The hole beside you or under you, with a rope hanging from it, or the one above you.
const hangingAt = (hole) => (hole?.rope === 'down' && hole.tiedTo && !hole.tiedTo.fixed ? hole.tiedTo : null);

// ---- vital magic ---------------------------------------------------------------------------------

export const WORKS = {};

WORKS.innerFire = {
  does: (g, t, o, ev) => {
    apply(g, g, { line: 'cold', does: 'lifts' }, { ev });
    apply(g, g, { line: 'wet', does: 'lifts' }, { ev });
    dryYou(g);
    apply(g, g, { line: 'belly', does: 'takes', much: row('innerFire').belly }, { ev });
  },
  slip: (g, t, o, ev) => {
    apply(g, g, { line: 'hp', does: 'takes', much: 1, kind: 'burning' }, { ev, by: 'world' });
    apply(g, g, { line: 'belly', does: 'takes', much: row('innerFire').belly }, { ev });
  },
};

WORKS.vitalForce = {
  does: (g, t, o, ev) => {
    apply(g, g, { line: 'energy', does: 'adds', much: row('vitalForce').energy }, { ev });
    apply(g, g, { line: 'rest', does: 'adds', much: row('vitalForce').rest }, { ev });
  },
  slip: (g, t, o, ev) => {
    apply(g, g, { line: 'energy', does: 'sets', much: 0 }, { ev });
    apply(g, g, { line: 'rest', does: 'adds', much: row('vitalForce').rest }, { ev });
  },
};

WORKS.animalStep = {
  does: (g, t, o, ev) => {
    const R = row('animalStep');
    apply(g, g, { line: 'speed', does: 'adds', much: R.speed, long: { dose: R.lasts }, source: 'magic.animalStep' }, { ev });
    // then slowed as long (its second price): set when it ends
    setOn(g, 'animalStep', { until: g.turn + R.lasts, then: { line: 'slowed', turns: R.after } });
  },
  slip: (g, t, o, ev) => apply(g, g, { line: 'slowed', does: 'adds', long: { dose: row('animalStep').slipSlow }, source: 'magic.animalStep' }, { ev }),
};

WORKS.longBreath = {
  does: (g) => {
    const R = row('longBreath');
    setOn(g, 'longBreath', { until: g.turn + R.lasts, then: { line: 'energy', takes: R.after } });
  },
  slip: (g, t, o, ev) => apply(g, g, { line: 'held', does: 'adds', long: { dose: row('longBreath').slipHeld }, source: 'magic.longBreath' }, { ev }),
};

// The stable bone: the worst injury of an arm or a leg, plain or heavy, eased (its hindrance off)
// and its mending held while it lasts; then a dose of the weakness it gave, doubled.
const limbInjury = (g) => injuryList(g, g).find(({ place, inj }) => (place === 'arm' || place === 'leg') && (inj.grade === 'plain' || inj.grade === 'heavy')) ?? null;
WORKS.stableBone = {
  can: (g) => !!limbInjury(g),
  does: (g) => {
    const R = row('stableBone');
    const { place, inj } = limbInjury(g);
    inj.eased = Math.max(inj.eased ?? 0, g.turn + R.lasts);
    setOn(g, 'stableBone', { until: g.turn + R.lasts, place, left: inj.left, then: { line: 'weakness', much: inj.grade === 'heavy' ? 2 : 1, turns: R.after } });
  },
  slip: (g, t, o, ev) => {
    const found = limbInjury(g);
    if (!found) return;
    apply(g, g, { line: 'weakness', does: 'adds', much: found.inj.grade === 'heavy' ? 2 : 1, long: { dose: row('stableBone').after }, source: 'magic.stableBone' }, { ev });
  },
};

WORKS.wholeFlesh = {
  does: (g, t, o, ev) => {
    const R = row('wholeFlesh');
    apply(g, g, { line: 'healing', does: 'adds', long: { dose: R.lasts }, source: 'magic.wholeFlesh' }, { ev });
    apply(g, g, { line: 'belly', does: 'takes', much: R.belly }, { ev });
  },
  slip: (g, t, o, ev) => apply(g, g, { line: 'belly', does: 'takes', much: row('wholeFlesh').belly * 2 }, { ev }),
};

// The birth of the seed: what a square beside you would bear or give rise to comes now. A carcass
// (rot), still water, a hive, grass eaten bare, thorns, or an animal or a plant the creatures and
// matter answer for.
const STILL = new Set(['plain', 'foul', 'black', 'cold']);
function seedOf(g, t) {
  const room = t.room;
  const R = row('birthOfSeed');
  const c = corpseAt(room, t.x, t.y);
  if (c && !own(c).born) return { what: 'carcass', c, stock: 'beetles', n: R.bears };
  const w = waterKindAt(room, t.i);
  if (w && STILL.has(w) && room.t[t.i] !== 'runningWater') return { what: 'water', stock: 'mosquitoes', n: R.bears };
  const fx = fxAt(room, t.x, t.y);
  if (fx?.kind === 'hive' && (fx.left ?? 1) > 0) return { what: 'hive', fx };
  if (['thorns', 'brambles'].includes(room.t[t.i])) return { what: 'thorns' };
  if ((room.eaten ?? []).includes(t.i)) return { what: 'grass' };
  if (t.body && !isLord(g, t.body)) return { what: 'animal' };
  return { what: 'plant' };
}
const roomTime = (g, room) => (g.levels?.[room.depth] ?? g.level)?.clock ?? g.turn;
WORKS.birthOfSeed = {
  find: (g, o, t) => ({ ...t, body: t.body ?? animalsIn(t.room).find((a) => a.x === t.x && a.y === t.y) ?? null }),
  can: (g, t) => {
    const s = seedOf(g, t);
    if (own(t.room).barren?.[t.i] > roomTime(g, t.room)) return false;
    if (s.what === 'animal' || s.what === 'plant') return !!first('magic.bear', g, { room: t.room, x: t.x, y: t.y, animal: t.body, ask: true }, []);
    return true;
  },
  does: (g, t, o, ev, slipped = false) => {
    const s = seedOf(g, t);
    const R = row('birthOfSeed');
    const taint = slipped ? { color: R.color, weight: 'plain' } : null;
    if (s.stock) {
      const stock = arise(g, t.room, s.stock, s.n);
      if (taint && stock) stock.taint = taint;
      if (s.c) own(s.c).born = true;
    } else if (s.what === 'hive') {
      s.fx.honey = (s.fx.honey ?? 0) + Math.min(R.bears, s.fx.left ?? R.bears);
      if (s.fx.left != null) s.fx.left = Math.max(0, s.fx.left - R.bears);
    } else if (s.what === 'thorns') {
      // thorns spread a square, which makes a hedge
      const free = besideOf(t.room, t.x, t.y, (room, i) => i !== t.i && (room.t[i] === 'floor' || room.t[i] === 'grass') && !(room.eaten ?? []).includes(i));
      if (free && KINDS.terrain.thorns) setTerrain(t.room, free.i, 'thorns');
    } else if (s.what === 'grass') {
      // grass eaten bare grows back on the square now
      t.room.eaten.splice(t.room.eaten.indexOf(t.i), 1);
      setTerrain(t.room, t.i, 'grass');
    } else {
      first('magic.bear', g, { room: t.room, x: t.x, y: t.y, animal: t.body, taint }, ev);
    }
    // what it would have given in the time to come is given now: barren after
    (own(t.room).barren ??= {})[t.i] = roomTime(g, t.room) + R.barren;
  },
  slip: (g, t, o, ev) => WORKS.birthOfSeed.does(g, t, o, ev, true),
};

// The open essence: a small living thing or a fresh plant in your hands, let out as a slight gas on
// your square and beside it for 10 turns; the thing dies.
const essenceIn = (g) => {
  const h = held(g);
  const r = itemRow(h?.key);
  if (!h || !r || !(r.alive || r.kind === 'material')) return null;
  return colourOfThing(h) ? h : null;
};
WORKS.openEssence = {
  find: (g) => ({ thing: essenceIn(g) }),
  can: (g, t) => !!t.thing && g.items.includes(t.thing),
  does: (g, t, o, ev) => {
    const c = colourOfThing(t.thing);
    const R = row('openEssence');
    removeItem(g, t.thing);
    const room = currentRoom(g);
    if (first('magic.essence', g, { room, x: g.x, y: g.y, color: c, much: 'slight', turns: R.lasts }, ev)) return;
    goodFace(g, g, c, R.lasts, ev);
    for (const a of animalsIn(room)) if (near(g, a.x, a.y)) goodFace(g, a, c, R.lasts, ev);
  },
  slip: (g, t, o, ev) => {
    const c = colourOfThing(t.thing);
    removeItem(g, t.thing);
    badFace(g, g, c, 'plain', ev);
  },
};

// The wild heart: enraged, plain, 50 turns: a living thing you touch, or you.
function enrage(g, who, ev) {
  const R = row('wildHeart');
  if (who === g) return badFace(g, g, 'red', 'plain', ev);
  if (isLord(g, who)) return;
  wakeAnimal(g, who);
  heat(g, who, R.lasts);
  apply(g, who, { line: 'enraged', does: 'adds', long: { dose: R.lasts }, source: 'magic.wildHeart' }, { ev });
  emit('magic.enraged', g, who, R.lasts, ev);
}
WORKS.wildHeart = {
  can: (g, t) => !!bodyOf(g, t),
  does: (g, t, o, ev) => {
    enrage(g, bodyOf(g, t), ev);
    apply(g, g, { line: 'rest', does: 'adds', much: row('wildHeart').rest }, { ev });
  },
  slip: (g, t, o, ev) => {
    enrage(g, g, ev);
    apply(g, g, { line: 'rest', does: 'adds', much: row('wildHeart').rest }, { ev });
  },
};

// The gift of the wound: an ill of yours, chosen on a page, moved into a living thing you touch
// that is asleep, friendly or knocked out, or a small thing in your hands; it runs its course there.
const SICK_WORD = { surfeit: 'queasy', woundFever: 'fevered', ague: 'ague', flux: 'flux', worms: 'worms', cough: 'coughing', fleas: 'lousy', sacredFire: 'sacredFire', dance: 'dance' };
const SEATS = { tartar: ['impure', 'polluted', 'toxic', 'putrid'], gall: ['unsatisfied', 'depressed', 'bitter', 'unloved'], vapour: ['visionary', 'lunatic', 'demented', 'fool'] };
const SEAT_COLOR = { tartar: 'red', gall: 'deep-green', vapour: 'deep-blue' };
// Your ills that can be moved: [{ kind, key, grade, word }].
export function illsOf(g) {
  if (!g.body) return [];
  const out = injuryList(g, g).map(({ place, inj }) => ({ kind: 'injury', key: place, grade: inj.grade, word: injuryWord(place, inj) }));
  for (const key of Object.keys(SICK_WORD)) if (sickWith(g, g, key)) out.push({ kind: 'sickness', key, grade: 'plain', word: TEXT.body.condition[SICK_WORD[key]] ?? key });
  if (hasCondition(g, g, 'poisoned')) out.push({ kind: 'poison', key: 'poisoned', grade: 'plain', word: TEXT.body.condition.poisoned });
  for (const seat of Object.keys(SEATS)) {
    const grade = gradeOf(residueOf(g, seat));
    if (grade >= 1) out.push({ kind: 'residue', key: seat, grade: 'heavy', word: TEXT.body.condition[SEATS[seat][grade - 1]] ?? SEATS[seat][grade - 1] });
  }
  return out;
}
const SIZE = { tiny: 0, small: 1, medium: 2, large: 3 };
// Can this body hold this ill (table 3.2)? A small thing in your hands, a slight injury; any full
// animal, a plain injury, a sickness or a poison; one your size or larger, the rest.
function canHold(g, t, ill) {
  if (t.thing) return ill.kind === 'injury' && ill.grade === 'slight';
  const a = t.body;
  if (!a || isLord(g, a)) return false;
  if (!(a.asleep || isFriend(a) || isKnockedOut(g, a))) return false;
  const big = SIZE[creatureRow(a)?.size ?? 'medium'] >= SIZE.medium;
  if (ill.kind === 'residue' || ill.grade === 'heavy' || ill.grade === 'grave') return big;
  return true;
}
function moveIll(g, t, ill, ev, both = false) {
  const a = t.body;
  if (ill.kind === 'injury') {
    const inj = injuriesOf(g, g)[ill.key];
    if (!inj) return;
    if (a) injure(g, a, { place: ill.key, kind: inj.kind, grade: inj.grade }, ev);
    if (!both) {
      // a grave injury is moved too, at the top price: the only way to be rid of one
      if (!mendInjury(g, g, ill.key)) delete injuriesOf(g, g)[ill.key];
    }
  } else if (ill.kind === 'sickness') {
    if (a) catchSickness(g, a, ill.key, {}, ev);
    if (!both) cure(g, g, ill.key);
  } else if (ill.kind === 'poison') {
    if (a) poison(g, a, 'plain', { source: 'magic.giftOfWound' }, ev);
    if (!both) apply(g, g, { line: 'poisoned', does: 'lifts' }, { ev });
  } else if (ill.kind === 'residue') {
    if (a) apply(g, a, { line: 'taint', does: 'adds', color: SEAT_COLOR[ill.key], much: 'heavy' }, { ev });
    if (!both) {
      const C = CONFIG.body.grades;
      const now = residueOf(g, ill.key);
      const grade = gradeOf(now);
      unload(g, ill.key, Math.max(0.01, now - (C[grade - 2] ?? 0) + 0.01));
    }
  }
  // a small thing in your hands that takes an ill dies of it in its time: it is let go here
  if (t.thing && !both) removeItem(g, t.thing);
}
WORKS.giftOfWound = {
  ready: (g) => illsOf(g).length > 0,
  choose: (g, opts, ev) => {
    const ills = illsOf(g);
    if (!ills.length) return say(g, T().log.cannot, 'plain');
    openPage(g, { id: 'magic.ill', title: T().act.giftOfWound, passages: [[prose(T().which.ill)]], opts, ills }, ev);
  },
  find: (g, o, t) => {
    // a small thing in your hands, if you tapped yourself
    if (t.x === g.x && t.y === g.y) {
      const h = held(g);
      return itemRow(h?.key)?.alive ? { ...t, thing: h } : { ...t, none: true };
    }
    const a = animalsIn(t.room).find((b) => b.x === t.x && b.y === t.y);
    return a ? { ...t, body: a } : { ...t, none: true };
  },
  can: (g, t, o) => !!o.ill && canHold(g, t, o.ill),
  grave: (g, t, o) => !!o.ill && (o.ill.kind === 'residue' || o.ill.grade === 'heavy' || o.ill.grade === 'grave'),
  does: (g, t, o, ev) => moveIll(g, t, o.ill, ev),
  slip: (g, t, o, ev) => moveIll(g, t, o.ill, ev, true),
};
definePage('magic.ill', {
  options: (g, e) => e.ills.map((ill, k) => ({ label: ill.word, kind: 'action', run: 'magic.ill', arg: k })),
});
defineRun('magic.ill', (g, e, o) => {
  const ill = e.ills[o.arg];
  g.event = null;
  // the gift is aimed at what you touch: an animal beside you, or yourself for a small thing in hand
  g.aiming = { by: 'magic.cast', act: 'giftOfWound', ...e.opts, ill };
  say(g, T().log.where, 'plain');
});

// The dead face: you lie as dead, up to 30 turns, while you lie still: nothing that hunts the living
// notices you (the animals' lying still, at once), and no love is felt on you (lords ask `hidden`).
WORKS.deadFace = {
  does: (g, t, o, ev) => {
    const R = row('deadFace');
    apply(g, g, { line: 'unnoticed', does: 'adds', long: { dose: R.lasts }, source: 'magic.deadFace' }, { ev });
    bySpell(g, 'playDead', animalsIn(currentRoom(g)), CONFIG.animals.stillTurns);
    setOn(g, 'deadFace', { until: g.turn + R.lasts, since: g.turn, then: { line: 'cold', turns: R.after } });
  },
  // a true sleep: you lie helpless while the turns pass; a blow wakes you
  slip: (g, t, o, ev) => {
    const R = row('deadFace');
    apply(g, g, { line: 'fainted', does: 'adds', long: { dose: R.slipSleep }, source: 'magic.deadFace' }, { ev });
    workTurns(g, R.slipSleep, ev);
    apply(g, g, { line: 'fainted', does: 'lifts' }, { ev });
  },
};

// ---- prayer ------------------------------------------------------------------------------------------

WORKS.smallFortune = { does: (g) => addLuck(g, 1), slip: () => {} };

WORKS.openEarth = {
  does: (g, t, o, ev) => {
    const R = row('openEarth');
    apply(g, g, { line: 'light', does: 'adds', long: { dose: R.lasts }, source: 'magic.openEarth' }, { ev });
    setOn(g, 'openEarth', { until: g.turn + R.lasts });
  },
  slip: () => {},
};

WORKS.voiceOfPeace = {
  // a lord refuses it
  can: (g, t) => !!t.body && !isLord(g, t.body),
  does: (g, t) => bySpell(g, 'soothe', t.body, row('voiceOfPeace').lasts),
  // its push adds a step for as long (the animals' rile; the wave B merge)
  slip: (g, t) => {
    if (t.body && !isLord(g, t.body)) bySpell(g, 'rile', t.body, row('voiceOfPeace').lasts);
  },
};

// The solid water: the body of water you touch at its edge bears whatever stands on it for 30
// turns, then gives way at once. While it holds its squares are ice, white, as PHUL's (the Moon's)
// water made solid: the environment's ice, which its rising and falling leaves as it is, so nothing
// in it rises or sinks; it reads "water, solid" and is drawn as water in white over it (world.js).
function waterBody(room, i0) {
  const { size, idx } = terrainGrid(room.t);
  const seen = new Set([i0]);
  const todo = [i0];
  while (todo.length) {
    const i = todo.pop();
    const [x, y] = [i % size, Math.floor(i / size)];
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const j = idx(nx, ny);
      if (!seen.has(j) && isWet(room, j) && waterKindAt(room, j) !== 'burning') {
        seen.add(j);
        todo.push(j);
      }
    }
  }
  return [...seen];
}
WORKS.solidWater = {
  find: (g, o, t) => (isWet(t.room, t.i) && waterKindAt(t.room, t.i) !== 'burning' ? t : { ...t, none: true }),
  can: (g, t) => !own(t.room).solid,
  does: (g, t, o, ev, turns = row('solidWater').lasts) => {
    const was = {};
    for (const i of waterBody(t.room, t.i)) {
      was[i] = t.room.t[i];
      setTerrain(t.room, i, 'ice');
    }
    own(t.room).solid = { until: roomTime(g, t.room) + turns, was };
  },
  slip: (g, t, o, ev) => WORKS.solidWater.does(g, t, o, ev, row('solidWater').slipLasts),
};
// It gives way: the water is water again (what was ice of its own stays ice), and whoever stands
// on it goes under.
export function solidGives(g, room) {
  const s = own(room).solid;
  if (!s) return;
  for (const [i, key] of Object.entries(s.was)) if (room.t[Number(i)] === 'ice') setTerrain(room, Number(i), key);
  delete own(room).solid;
}
export const isSolid = (room, i) => !!room?.sys?.magic?.solid?.was?.[i];

// The purity of the flesh: a helping in your hands, its taint a step weaker if eaten within 100
// turns, never below slight.
const STEP_DOWN = { grave: 'heavy', heavy: 'plain', plain: 'slight', slight: 'slight' };
const foodInHand = (g) => {
  const h = held(g);
  return h && isFood(h) ? h : null;
};
WORKS.purityOfFlesh = {
  find: (g) => ({ thing: foodInHand(g) }),
  can: (g, t) => !!t.thing && !own(t.thing).pure,
  does: (g, t) => {
    const it = t.thing;
    const was = it.taint ? { ...it.taint } : null;
    const now = taintOfFood(it);
    if (!now?.color) return;
    let w = now.weight;
    if (typeof w === 'number') {
      const S = CONFIG.body.sizes.weight;
      w = w >= S.heavy ? 'heavy' : w >= S.plain ? 'plain' : 'slight';
    }
    it.taint = { color: now.color, weight: STEP_DOWN[w] ?? 'slight' };
    own(it).pure = { until: g.turn + row('purityOfFlesh').lasts, was };
  },
  // the helping spoils a step
  slip: (g, t) => {
    const it = t.thing;
    if (!it) return;
    const from = stateOf(it);
    for (let k = 0; k < 40 && stateOf(it) === from && from && from !== 'gone'; k++) it.age = (it.age ?? 0) + 25;
  },
};

// The constant knot: a rope you carry, or that hangs at the hole beside you or over you, wears
// nothing for its next 4 climbs or 200 turns (the climbs of any rope you climb while it stands).
function ropeNear(g) {
  const r = g.items.find((it) => it.key === 'rope' || it.key === 'ropeLadder');
  if (r) return r;
  const room = currentRoom(g);
  if (room.hole && near(g, room.hole.x, room.hole.y) && hangingAt(room.hole)) return hangingAt(room.hole);
  if (room.ropeUp) return { above: true };
  return null;
}
WORKS.constantKnot = {
  find: (g) => ({ thing: ropeNear(g) }),
  can: (g, t) => !!t.thing,
  does: (g) => {
    const R = row('constantKnot');
    setOn(g, 'constantKnot', { until: g.turn + R.lasts, left: R.climbs });
  },
  // a step of wear at once
  slip: (g, t) => {
    const r = t.thing;
    if (!r || r.above) return;
    r.climbs = Math.max(0, climbsOf(r) - 1);
  },
};

// The house of return: a bed you touch is where you wake, until you next sleep in a bed.
WORKS.houseOfReturn = {
  find: (g, o, t) => (t.room.t[t.i] === 'bed' ? t : { ...t, none: true }),
  does: (g, t) => claimBed(g, t.room, t.x, t.y),
  // you fall asleep there: the bed is yours, at the price of a sleep
  slip: (g, t, o, ev) => sleepIn(g, t.room, t.x, t.y, ev),
};

// The dream of health: at a bed, before you sleep; on waking, the worst injury not grave has lost
// half the time it had left, or else the fullest residue falls 3, or the nightmares are over.
WORKS.dreamOfHealth = {
  find: (g, o, t) => (t.room.t[t.i] === 'bed' ? t : { ...t, none: true }),
  does: (g) => setOn(g, 'dreamOfHealth', { until: null }),
  slip: (g, t, o, ev) => {
    apply(g, g, { line: 'belly', does: 'takes', much: row('dreamOfHealth').slipBelly }, { ev });
    setOn(g, 'dreamOfHealth', { until: null, nothing: true });
  },
};
// On waking from a sleep in a bed: what the dream mends.
export function dreamMends(g, ev) {
  const s = standing(g, 'dreamOfHealth');
  if (!s) return;
  liftOn(g, 'dreamOfHealth');
  if (s.nothing || !g.body) return;
  const inj = injuryList(g, g).find(({ inj: x }) => x.grade !== 'grave' && x.left > 0);
  if (inj) {
    inj.inj.left = Math.ceil(inj.inj.left / 2);
    return;
  }
  const seat = Object.keys(SEATS).sort((a, b) => residueOf(g, b) - residueOf(g, a))[0];
  if (residueOf(g, seat) > 0) {
    unload(g, seat, row('dreamOfHealth').residue);
    return;
  }
  apply(g, g, { line: 'nightmares', does: 'lifts' }, { ev });
}

// The great help: your worst present trouble lifts now, among choking, burning, bleeding, poisoned,
// held, blind, confused, afraid, enraged; never hunger, an injury, a sickness or a residue.
const TROUBLES = ['choking', 'burning', 'bleeding', 'poisoned', 'held', 'blind', 'confused'];
WORKS.greatHelp = {
  does: (g, t, o, ev) => {
    for (const k of TROUBLES) {
      if (!hasCondition(g, g, k)) continue;
      if (k === 'bleeding') stanch(g, g);
      else apply(g, g, { line: k, does: 'lifts' }, { ev });
      return;
    }
    // afraid or enraged: the mood falls to calm
    if ((g.mood ?? 0) >= CONFIG.body.mind.anxious) apply(g, g, { line: 'mood', does: 'sets', much: 0 }, { ev });
  },
  slip: (g) => frightenBy(g, M().mood.heavy),
};
const frightenBy = (g, n) => {
  if (g.body) g.body.frights = (g.body.frights ?? 0) + n;
};

// The eternal moment: a living thing you see held as stone, keeping its look: it cannot move,
// strike or take love, and every blow on it lands (part 04's still: helpless). A lord ~3 turns.
function holdFast(g, who, turns, ev) {
  if (isLord(g, who)) {
    if (first('magic.holdLord', g, who, turns, ev)) return;
  }
  apply(g, who, { line: 'still', does: 'adds', long: { dose: turns }, source: 'magic.eternalMoment' }, { ev });
  const o = own(who);
  if (!(o.held > g.turn)) o.heldWas = { asleep: !!who.asleep, calm: !!who.calm };
  o.held = g.turn + turns;
  // it cannot step (the items' hold), and lies as the body's helpless do (world.js keeps it so)
  if (!isLord(g, who)) holdAnimal(g, who, turns);
}
WORKS.eternalMoment = {
  can: (g, t) => !!t.body,
  does: (g, t, o, ev) => holdFast(g, t.body, isLord(g, t.body) ? row('eternalMoment').lord : row('eternalMoment').lasts, ev),
  slip: (g, t, o, ev) => holdFast(g, t.body, row('eternalMoment').slipLasts, ev),
};

// The return of the shadow: a lord you see that is not helpless, its force emptied: it goes home
// (the lords' to do). It stays and is roused, if it slips.
WORKS.returnOfShadow = {
  can: (g, t) => !!t.body && isLord(g, t.body) && !isHelpless(g, t.body),
  does: (g, t, o, ev) => {
    if (!first('magic.sendHome', g, t.body, ev)) t.body.force = 0;
  },
  slip: (g, t, o, ev) => emit('magic.rouse', g, t.body, ev),
};

// ---- divination: the acts that set a seeing on you (what they show is divine.js's) --------------

const seeing = (k, more = {}) => ({
  does: (g) => setOn(g, k, { until: g.turn + row(k).lasts, left: row(k).looks ?? null, ...more }),
  slip: (g) => setOn(g, k, { until: g.turn + row(k).lasts, left: row(k).looks ?? null, falseAt: Math.floor(float(rng(g)) * (row(k).looks ?? 1)), ...more }),
});
WORKS.awareGaze = seeing('awareGaze');
WORKS.secretTaste = seeing('secretTaste');
WORKS.meaningOfLetter = { does: (g) => setOn(g, 'meaningOfLetter', { until: g.turn + row('meaningOfLetter').lasts }), slip: () => {} };
WORKS.mirrorOfSelf = seeing('mirrorOfSelf');
WORKS.darkGaze = {
  does: (g, t, o, ev) => {
    const R = row('darkGaze');
    setOn(g, 'darkGaze', { until: g.turn + R.lasts });
    apply(g, g, { line: 'perception', does: 'takes', much: R.perception, long: { dose: R.lasts }, source: 'magic.darkGaze' }, { ev });
  },
  slip: (g, t, o, ev) => apply(g, g, { line: 'blind', does: 'adds', long: { dose: row('darkGaze').slipBlind }, source: 'magic.darkGaze' }, { ev }),
};
// The plan: what a plan shows of a level, from now until it ends.
WORKS.planOfGround = {
  does: (g) => setOn(g, 'planOfGround', { until: g.turn + row('planOfGround').lasts, depth: g.depth }),
  slip: (g) => setOn(g, 'planOfGround', { until: g.turn + row('planOfGround').lasts, depth: g.depth, falsePlace: Math.floor(float(rng(g)) * 9) }),
};
WORKS.verticalGaze = {
  does: (g) => setOn(g, 'verticalGaze', { until: g.turn + row('verticalGaze').lasts, depth: g.depth, at: g.turn, snap: snapshot(g) }),
  slip: (g) => setOn(g, 'verticalGaze', { until: g.turn + row('verticalGaze').lasts, depth: g.depth, at: g.turn, snap: snapshot(g), empty: float(rng(g)) < 0.5 ? g.depth - 1 : g.depth + 1, silent: true }),
};
// The living on the levels straight above and below, as they are now: by depth, by place.
function snapshot(g) {
  const out = {};
  for (const d of [g.depth - 1, g.depth + 1]) {
    const level = g.levels?.[d];
    if (!level) continue;
    out[d] = livingOn(g, level);
  }
  return out;
}
// The full animals and lords of a level, by place: [{ name, color, asleep, lord }].
export function livingOn(g, level) {
  const out = {};
  for (const room of level.rooms ?? []) {
    for (const a of animalsIn(room)) {
      if (a.sys?.animals?.below) continue;
      (out[room.id] ??= []).push({ kind: a.kind, color: creatureRow(a)?.color ?? null, asleep: !!a.asleep, id: a.id });
    }
  }
  for (const l of g.lords ?? []) {
    if (l.depth !== level.depth || l.dead || l.hp <= 0) continue;
    (out[l.room] ??= []).push({ kind: l.kind, lord: true, color: KINDS.lords?.[l.kind]?.color ?? null, asleep: !!l.asleep });
  }
  return out;
}
WORKS.senseOfLiving = {
  does: (g) => setOn(g, 'senseOfLiving', { until: g.turn + row('senseOfLiving').lasts, depth: g.depth }),
  slip: (g) => setOn(g, 'senseOfLiving', { until: g.turn + row('senseOfLiving').lasts, depth: g.depth, nothing: true }),
};

// The truth of the shadow: a creature you see, its true line, through any feint; for a lord, what
// the lords say of it. A sleeping lord may feel the look and wake.
WORKS.truthOfShadow = {
  can: (g, t) => !!t.body,
  does: (g, t, o, ev) => trueLine(g, t, ev, false),
  slip: (g, t, o, ev) => trueLine(g, t, ev, true),
};
function trueLine(g, t, ev, lie) {
  const S = T().sees;
  const a = t.body;
  let parts;
  if (isLord(g, a)) {
    parts = first('magic.readLord', g, a) ?? lordWords(g, a);
    if (a.asleep && float(rng(g)) < row('truthOfShadow').wakes) emit('magic.rouse', g, a, ev);
  } else {
    const R = creatureRow(a);
    parts = [TEXT.animals.name?.[a.kind] ?? a.kind, a.asleep ? TEXT.readout.doing?.asleep ?? 'sleeping' : TEXT.readout.doing?.awake ?? 'awake', S.color[R?.color] ?? null].filter(Boolean);
  }
  if (lie && parts.length > 1) {
    const k = 1 + Math.floor(float(rng(g)) * (parts.length - 1));
    parts = parts.map((p, n) => (n === k ? pick(rng(g), Object.values(S.color)) : p));
  }
  const line = S.lord(parts);
  makeRoom(g, line);
  say(g, line, 'observe');
}
// A lord's words when the lords give none: its colour, the colour that harms it double, the
// colours that harm it half, and its force.
function lordWords(g, l) {
  const S = T().sees;
  const c = KINDS.lords?.[l.kind]?.color ?? l.color ?? null;
  const BANE = { 'light-blue': 'red', 'light-green': 'white', red: 'light-blue', 'deep-yellow': 'deep-blue', flesh: 'violet', white: 'black', 'light-yellow': 'deep-green', black: 'light-green', 'deep-blue': 'deep-yellow', 'deep-green': 'light-yellow', violet: 'flesh' };
  const f = l.force ?? 1;
  const force = f >= 0.75 ? 'full' : f >= 0.4 ? 'waning' : f > 0 ? 'low' : 'gone';
  return [TEXT.lords?.name?.[l.kind] ?? l.kind, S.color[c], S.color[BANE[c]], T().word[force]].filter(Boolean);
}

// The gaze of justice: a living thing you see marked 20 turns: your blows on it land (all but
// never fail: the swing's top) and do 1 more. On a lord, the lords' to say.
WORKS.gazeOfJustice = {
  can: (g, t) => !!t.body,
  does: (g, t, o, ev) => {
    const R = row('gazeOfJustice');
    if (isLord(g, t.body) && first('magic.markLord', g, t.body, R.lasts, ev)) return;
    own(t.body).marked = g.turn + R.lasts;
  },
  // it reads you: its blows on you land without fail as long (the animals' sure; the wave B merge)
  slip: (g, t) => {
    if (isLord(g, t.body)) return;
    bySpell(g, 'sure', t.body, row('gazeOfJustice').lasts);
  },
};

// ---- the result of the union ------------------------------------------------------------------------

// Two or three materials you carry, or vessels with something in them: what they would make.
const materials = (g) => g.items.filter((it) => {
  const r = itemRow(it.key) ?? {};
  return r.kind === 'material' || r.alive || it.liquid?.doses > 0;
}).slice(0, 3);
WORKS.resultOfUnion = {
  find: (g) => ({ things: materials(g) }),
  can: (g, t) => (t.things?.length ?? 0) >= 2,
  does: (g, t, o, ev) => union(g, t.things, ev, false),
  slip: (g, t, o, ev) => union(g, t.things, ev, true),
};
function union(g, things, ev, lie) {
  const S = T().sees;
  let line = null;
  const r = first('magic.union', g, things);
  if (r?.name) line = r.name;
  else if (r?.color) line = [S.color[r.color], r.word].filter(Boolean).join(', ');
  else {
    const liquids = things.filter((it) => it.liquid?.doses > 0).map((it) => it.liquid);
    const mixed = liquids.length >= 2 ? first('items.mix', g, liquids[0], liquids[1], []) : null;
    if (mixed?.color) line = [S.color[mixed.color], mixed.what].filter(Boolean).join(', ');
    else {
      const colours = [...new Set(things.map(colourOfThing).filter(Boolean))];
      line = colours.length === 1 ? S.color[colours[0]] : S.nothing;
    }
  }
  if (lie) line = S.color[pick(rng(g), COLOURS)];
  makeRoom(g, line);
  say(g, line, 'observe');
}

export { STILL, roomTime, essenceIn, foodInHand, ropeNear, atOf, stocksUnder };
