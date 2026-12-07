// What divination shows (part 02 table 3.4), in the game's plain form: words on a thing's line in
// the log as you observe it (the aware gaze, the secret taste), your hidden counts on the attributes
// page (the mirror of the self), the dark seen as lit (the dark gaze), and the plan (rule 32.5): a
// black page with a 3 by 3 grid of characters, one a room, and a line for each room with something
// in it, opened from the star while the plan of the ground, the sense of the living or the vertical
// gaze lasts. The seeing ends; what was seen stays in the log.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { pick } from '../../rng.js';
import { KINDS, defineAbility, defineAttribute, definePage, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom, fxIn, STEP } from '../../core/world.js';
import { sight } from '../../core/sight.js';
import { groundWord } from '../../core/observe.js';
import { openPage, prose } from '../../core/pages.js';
import { looseAt, itemRow, conditionOf, magicOf, POWERS } from '../items/api.js';
import { residueOf, injuryList, injuryWord, sickWith, showing, frighten, apply as applyEffect, harm, blowKind } from '../body/api.js';
import { gasColor } from '../environment/api.js';
import { corpseAt, carcassState, stocksUnder, isFood, mealsIn, taintOfFood, stateOf, taintOf } from '../life/api.js';
import { animalAt, animalsIn, stanceOf, HOSTILE, isWronged, maxHpOf, kindOf as creatureRow } from '../animals/api.js';
import { ms, standing, liftOn } from './state.js';
import { actName, actRow } from './know.js';
import { luckOf, luckWord } from './luck.js';
import { livingOn } from './works.js';

const M = () => CONFIG.magic;
const T = () => TEXT.magic;
const S = () => TEXT.magic.sees;
const colourWord = (c) => S().color[c] ?? null;

// ---- the aware gaze: the next true word of a thing (3.4's order) ---------------------------------

const stanceWord = (g, room, a) => {
  if (a.asleep) return null;
  const s = stanceOf(g, room, a);
  if (s === 'friend') return S().stance.friendly;
  if (HOSTILE.has(s)) return S().stance.hostile;
  if (s === 'flee' || s === 'keepOff' || s === 'panic') return S().stance.wary;
  return S().stance.neutral;
};
function wantsWord(g, a) {
  if (isWronged(g, a)) return S().wants.you;
  if ((a.vigour ?? 0) <= -1 || (a.hungryAt != null && a.age >= a.hungryAt)) return S().wants.food;
  if (a.asleep) return S().wants.rest;
  return S().wants.nothing;
}
function hurtWord(g, a) {
  const top = maxHpOf(a) || 1;
  const f = a.hp / top;
  const H = S().hurt;
  return f >= 1 ? H.none : f > 0.6 ? H.some : f > 0.3 ? H.much : H.most;
}
// What a square shows, as { id, name, words }: the words in the order the aware gaze gives them.
export function trueWordsAt(g, room, x, y) {
  const { idx } = terrainGrid(room.t);
  const i = idx(x, y);
  const a = animalAt(room, x, y);
  if (a) {
    const R = creatureRow(a) ?? {};
    const taint = taintOf(g, a)?.color ?? a.body?.taint?.color ?? null;
    const colours = [colourWord(R.color), taint && taint !== R.color ? S().tainted(colourWord(taint)) : null].filter(Boolean).join(', ');
    const meat = R.meat ?? CONFIG.life.meat?.[R.size] ?? null;
    const words = [stanceWord(g, room, a), wantsWord(g, a), colours || null, hurtWord(g, a), R.act ? TEXT.animals.act?.[R.act] ?? null : null, meat ? S().yields(meat) : null].filter(Boolean);
    return { id: `a:${a.id}`, name: TEXT.animals.name?.[a.kind] ?? a.kind, words };
  }
  // a lord or a book: nothing more than it shows
  const it = looseAt(room, x, y);
  if (it) {
    const row = itemRow(it.key) ?? {};
    if (row.kind === 'book') return null;
    const m = magicOf(it);
    const n = it.yards ?? it.charges ?? it.count ?? it.liquid?.doses ?? null;
    const words = [row.wears ? conditionOf(it) : null, m ? S().power(POWERS[m.color]?.element ?? '') : null, n != null ? String(n) : null].filter(Boolean);
    return { id: `i:${room.depth}:${room.id}:${i}:${it.key}`, name: TEXT.items.thing[it.key] ?? it.key, words };
  }
  const c = corpseAt(room, x, y);
  if (c) {
    const kc = KINDS.creatures?.[c.kind]?.color ?? null;
    return { id: `c:${room.depth}:${room.id}:${i}`, name: TEXT.animals.corpse?.(TEXT.animals.name?.[c.kind] ?? '') ?? 'corpse', words: [colourWord(c.taint?.color ?? kc), carcassState(c)].filter(Boolean) };
  }
  // ground or water: the small things hidden in it, by kind; the room's gas or fire, its colour
  const hidden = stocksUnder(room, i).map((s) => TEXT.items.thing[s.kind] ?? s.kind);
  const air = gasColor(room) ?? (room.fire?.[i] ? 'red' : null);
  const words = [hidden.length ? S().hidden(hidden) : S().nothingHidden, air ? colourWord(air) : null].filter(Boolean);
  return { id: `s:${room.depth}:${room.id}:${i}`, name: groundWord(room, i) ?? room.t[i], words };
}

// The secret taste: what a helping lying there would do, or a carcass.
export function tasteAt(g, room, x, y) {
  const it = looseAt(room, x, y);
  if (it && isFood(it)) {
    const t = taintOfFood(it);
    const meals = mealsIn(it);
    return [TEXT.items.thing[it.key] ?? it.key, S().meals(Math.round(meals * 4) / 4), t?.color ? S().weight(colourWord(t.color), typeof t.weight === 'string' ? t.weight : String(t.weight)) : null, stateOf(it)].filter(Boolean);
  }
  const c = corpseAt(room, x, y);
  if (c && !c.bones) {
    const color = c.taint?.color ?? KINDS.creatures?.[c.kind]?.color ?? null;
    return [TEXT.animals.corpse?.(TEXT.animals.name?.[c.kind] ?? '') ?? 'corpse', S().meals(c.meat ?? 0), color ? S().weight(colourWord(color), c.taint?.weight ?? 'slight') : null, carcassState(c)].filter(Boolean);
  }
  return null;
}

// A false word for a slipped look: one of the same kind of word.
function falseWord(g, word) {
  const pools = [Object.values(S().stance), Object.values(S().wants), Object.values(S().color), Object.values(S().hurt), ['fresh', 'stale', 'rotten']];
  const pool = pools.find((p) => p.includes(word)) ?? Object.values(S().color);
  const others = pool.filter((w) => w !== word);
  return others.length ? pick(rngOf(g, 'magic'), others) : word;
}

// After you observe a square: the gaze's word, and the taste's, if they stand and there is room.
on('afterAct', (g, a) => {
  if (a?.type !== 'observe' || g.event || !Number.isInteger(a.x) || !Number.isInteger(a.y)) return;
  const room = currentRoom(g);
  const { vis } = sight(g);
  const { idx } = terrainGrid(room.t);
  if (!vis[idx(a.x, a.y)] && !(a.x === g.x && a.y === g.y)) return;
  const gaze = standing(g, 'awareGaze');
  if (gaze && gaze.left > 0) {
    const t = trueWordsAt(g, room, a.x, a.y);
    const s = ms(g);
    const n = t ? s.seen[t.id] ?? 0 : 0;
    if (t && n < t.words.length) {
      const k = row('awareGaze').looks - gaze.left;
      let word = t.words[n];
      if (gaze.falseAt === k) word = falseWord(g, word);
      const line = TEXT.readout.line([t.name, word]);
      if (canSay(g, line)) {
        say(g, line, 'observe');
        s.seen[t.id] = n + 1;
        if (--gaze.left <= 0) liftOn(g, 'awareGaze');
      }
    }
  }
  const taste = standing(g, 'secretTaste');
  if (taste && taste.left > 0) {
    let parts = tasteAt(g, room, a.x, a.y);
    if (parts) {
      const k = row('secretTaste').looks - taste.left;
      if (taste.falseAt === k) parts = parts.map((p, n) => (n === parts.length - 1 ? falseWord(g, p) : p));
      const line = TEXT.readout.line(parts);
      if (canSay(g, line)) {
        say(g, line, 'observe');
        if (--taste.left <= 0) liftOn(g, 'secretTaste');
      }
    }
  }
}, { order: 20 });
const row = (k) => actRow(k);

// ---- the dark gaze: the dark seen as if lit (not for reading) -------------------------------------

on('lights', (g, room) => {
  if (!g || room !== currentRoom(g) || ms(g).reading || !standing(g, 'darkGaze')) return [];
  return [{ x: g.x, y: g.y, reach: row('darkGaze').reach }];
});

// ---- the attributes page (rule 32.4) -----------------------------------------------------------------

// Lucky, counted; one word for each act standing on you, in its colour; the mirror's counts.
defineAttribute({
  order: 80,
  lines: (g) => {
    const out = [];
    const w = luckWord(g);
    if (w) out.push({ text: w, color: 'violet' });
    for (const act of Object.keys(ms(g).on)) {
      const r = actRow(act);
      if (!r || !standing(g, act) || act === 'smallFortune') continue;
      out.push({ text: actName(act), color: r.color });
    }
    const mirror = standing(g, 'mirrorOfSelf');
    if (mirror && g.body) out.push(...mirrorLines(g, mirror));
    return out;
  },
});
// The hidden counts, shown true (or false, slipped: each number off by what the slip drew).
function mirrorLines(g, m) {
  const A = T().attr;
  const off = (n) => (m.falseAt != null ? Math.max(0, Math.round((n + 2 + (g.turn % 3)) * 10) / 10) : Math.round(n * 10) / 10);
  const lines = [
    A.counts(off(g.energy ?? 0), off(g.body.belly ?? 0), off(g.turn - (g.wokeAt ?? 0))),
    A.luck(off(luckOf(g))),
    A.residues(off(residueOf(g, 'tartar')), off(residueOf(g, 'gall')), off(residueOf(g, 'vapour'))),
    ...injuryList(g, g).map(({ place, inj }) => A.injury(injuryWord(place, inj), off(inj.left ?? 0))),
  ];
  const SICK = { surfeit: 'queasy', woundFever: 'fevered', ague: 'ague', flux: 'flux', worms: 'worms', cough: 'coughing', fleas: 'lousy', sacredFire: 'sacredFire', dance: 'dance' };
  for (const [key, word] of Object.entries(SICK)) if (sickWith(g, g, key) && !showing(g, g, key)) lines.push(TEXT.body.condition[word] ?? word);
  return lines.map((text) => ({ text, color: 'flesh' }));
}

// ---- the vertical gaze's warning (rule 26.2) -----------------------------------------------------------

// The lords say a lord is coming onto a level: `lords.coming` (g, { lord, depth, place, turns }, ev).
// While the vertical gaze stands, a lord coming onto yours stirs the water (the mood, a plain step)
// and the plan marks the room.
on('lords.coming', (g, info, ev) => {
  const v = standing(g, 'verticalGaze');
  if (!v || v.silent || info?.depth !== g.depth) return;
  frighten(g, M().mood.plain);
  ms(g).coming = [...ms(g).coming.filter((c) => c.until > g.turn), { depth: info.depth, place: info.place, until: g.turn + (info.turns ?? row('verticalGaze').warns) + 1 }];
  if (canSay(g, T().log.coming)) say(g, T().log.coming, 'bad');
});

// ---- the plan (rule 32.5) ------------------------------------------------------------------------------

const planStands = (g) => standing(g, 'planOfGround')?.depth === g.depth || standing(g, 'senseOfLiving')?.depth === g.depth || !!standing(g, 'verticalGaze');
defineAbility({
  id: 'magic.plan',
  color: 'deep-blue',
  order: 699,
  row: false,
  offered: (g) => planStands(g),
  label: () => T().choice.plan,
  run: (g, ev) => openPlan(g, ev),
});

// What the plan of the ground shows of a room: its waters, gas, fire, ways, beds and machines.
function featuresOf(g, room) {
  const P = T().plan.thing;
  const t = room.t;
  const out = [];
  if (t.some((k) => KINDS.terrain[k]?.env?.water || /Water$/.test(k))) out.push('water');
  if (Object.values(room.gas ?? {}).some((n) => n > 0)) out.push('gas');
  if (Object.keys(room.fire ?? {}).length) out.push('fire');
  if (t.includes('stairs')) out.push('down');
  if (t.includes('upstairs')) out.push('up');
  if (room.hole) out.push('hole');
  if (t.includes('bed')) out.push('bed');
  if (['refrigerator', 'squeezer', 'healingMachine', 'computer'].some((k) => t.includes(k) || fxIn(room, k).length)) out.push('machine');
  return out.map((k) => ({ key: k, word: P[k] }));
}
// The living the plan shows in a room, from the sense of the living (live) or a snapshot.
function livingWords(list) {
  const P = T().plan.thing;
  return (list ?? []).map((b) => `${b.lord ? TEXT.lords?.name?.[b.kind] ?? b.kind : TEXT.animals.name?.[b.kind] ?? b.kind} ${b.asleep ? P.asleep : P.awake}`);
}

// A level's grid: one passage of three lines of the font's characters, one for each room of a row
// (rule 32.5), with the cells kept on each line as `cells` for whoever wants their colours.
function gridLines(g, level, cell) {
  const lines = [];
  for (let gy = 0; gy < 3; gy++) {
    const cells = [0, 1, 2].map((gx) => cell(gy * 3 + gx, level.places[gy * 3 + gx]));
    lines.push({ text: cells.map((c) => c.char).join(' '), song: false, cells });
  }
  return [lines];
}

export function planPassages(g) {
  const C = T().plan.char;
  const P = T().plan;
  const level = g.level;
  const plan = standing(g, 'planOfGround')?.depth === g.depth ? standing(g, 'planOfGround') : null;
  const sense = standing(g, 'senseOfLiving')?.depth === g.depth ? standing(g, 'senseOfLiving') : null;
  const vert = standing(g, 'verticalGaze');
  const living = sense && !sense.nothing ? livingOn(g, level) : {};
  const coming = new Set(ms(g).coming.filter((c) => c.until > g.turn && c.depth === g.depth).map((c) => c.place));
  const shown = (p) => !(plan?.falsePlace === p);
  const here = (p, room) => {
    if (!room) return { char: C.rock };
    if (g.room === p) return { char: C.you, ink: 'chalk' };
    if (coming.has(p)) return { char: C.coming, color: 'light-yellow' };
    const lv = living[p] ?? [];
    const lord = lv.find((b) => b.lord);
    if (lord) return { char: C.lord, color: lord.color ?? 'white' };
    if (lv.length) return { char: String(Math.min(9, lv.length)), color: lv[0].color ?? 'white' };
    if (plan && shown(p)) {
      const f = featuresOf(g, room)[0]?.key;
      if (f) return { char: C[f] ?? C.room, color: f === 'water' ? 'light-blue' : f === 'fire' ? 'red' : f === 'gas' ? 'deep-yellow' : 'white' };
    }
    return { char: C.room, ink: 'chalk' };
  };
  const passages = [];
  // the levels above and below, as the vertical gaze saw them
  const snapGrid = (d) => {
    const snap = vert.empty === d ? {} : vert.snap?.[d] ?? {};
    const lv = g.levels?.[d];
    return gridLines(g, lv, (p, room) => {
      if (!room) return { char: C.rock };
      const list = snap[p] ?? [];
      const lord = list.find((b) => b.lord);
      if (lord) return { char: C.lord, color: lord.color ?? 'white' };
      if (list.length) return { char: String(Math.min(9, list.length)), color: list[0].color ?? 'white' };
      return { char: C.room, ink: 'chalk' };
    });
  };
  if (vert && g.levels?.[g.depth - 1]) passages.push([prose(P.above)], ...snapGrid(g.depth - 1));
  if (vert) passages.push([prose(P.here)]);
  passages.push(...gridLines(g, level, here));
  if (vert && g.levels?.[g.depth + 1]) passages.push([prose(P.below)], ...snapGrid(g.depth + 1));
  // a line for each room with something in it
  const lines = [];
  for (let p = 0; p < 9 && lines.length < M().planRooms; p++) {
    const room = level.places[p];
    if (!room) continue;
    const parts = [];
    if (g.room === p) parts.push(P.thing.you);
    if (coming.has(p)) parts.push(P.thing.coming);
    if (plan && shown(p)) parts.push(...featuresOf(g, room).map((f) => f.word));
    parts.push(...livingWords(living[p]));
    if (parts.length) lines.push([prose(P.line(P.place[p], parts))]);
  }
  passages.push(...lines);
  return passages;
}

export function openPlan(g, ev) {
  openPage(g, { id: 'magic.plan', title: T().plan.title, color: 'deep-blue', passages: planPassages(g) }, ev);
}
definePage('magic.plan', { closes: 'act' });

// ---- the gaze of justice: blows on what it marked (rule 3.4) ------------------------------------------

// A step into a marked animal: for that blow its speed is nothing, so your swing lands at its top;
// a blow that landed does 1 more.
on('beforeAct', (g, a) => {
  if (!a || g.event || g.menu || g.aiming) return null;
  let tx = null;
  let ty = null;
  if (a.type === 'move' && STEP[a.dir]) [tx, ty] = [g.x + STEP[a.dir][0], g.y + STEP[a.dir][1]];
  else if (a.type === 'travel' && Math.max(Math.abs(a.x - g.x), Math.abs(a.y - g.y)) === 1) [tx, ty] = [a.x, a.y];
  if (tx == null) return null;
  const an = animalAt(currentRoom(g), tx, ty);
  if (!an || !(an.sys?.magic?.marked > g.turn)) return null;
  applyEffect(g, an, { line: 'speed', does: 'takes', much: 20, long: { dose: 1 }, source: 'magic.justice' });
  return { an, hp: an.hp };
}, { id: 'magic.justice' });
on('afterAct', (g, a, ev, before) => {
  const b = before?.['magic.justice'];
  if (!b) return;
  applyEffect(g, b.an, { line: 'speed', does: 'lifts', source: 'magic.justice' });
  const struck = ev.some((e) => e.type === 'attack' && e.by === 'player' && e.hit && e.x === b.an.x && e.y === b.an.y);
  if (struck && b.an.hp > 0 && b.an.hp < b.hp) harm(g, b.an, { much: row('gazeOfJustice').more, kind: blowKind(g), by: g, cover: false }, ev);
});
