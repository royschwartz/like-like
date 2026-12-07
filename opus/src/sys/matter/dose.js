// A dose lands on a body (part 04 rules 1 to 6, 40, 42; part 08 I6). One colour, one strength; it
// counts its own weight, then asks the body's sheet whether it is in measure (the good face) or in
// excess (the bad face): `inMeasure` from the body's api, with its threshold by size (small 4,
// medium 8, you 8, large 12, a lord 16) moved by will. A creature's own colour feeds it (no weight,
// always the good face); its bane counts double. A dose that meets its bane at work in a body ends
// it, and both are gone (rule 5). While white holds in measure (pure), every dose but black is
// refused. On a lord (rule 42) a dose never harms and never binds: its bad faces hold, turn or send
// it off for a fifth of the time.
//
// Every face is the body's word, set through its one form (`apply`): a condition for its time, a
// stat's dose, a store changed at once. Where the body has no rule for a face, this file keeps it:
// healing's rest twice as fast, light green's breath twice as fast, the want after dependence, an
// unnoticed body, the night eyes, an animal held still or swallowed, ruled or dependent (a friend
// while it lasts), enraged (it turns on you) or afraid (it flees). Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { on, emit } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { apply, defineLine, inMeasure, load, unload, shares, hasCondition, heat, chill, poison, topHp, topEnergy } from '../body/api.js';
import { animalsOf, animalState, kindOf, fright, wrong } from '../animals/api.js';
import { BANE, undoes, weightOf } from './colours.js';
import { ms, facesOf } from './state.js';
import { learn } from './record.js';
import { later } from './tell.js';

const C = () => CONFIG.matter;
const T = () => TEXT.matter;

export const isLord = (g, who) => !!who && who !== g && (!!who.lord || (g.lords ?? []).includes(who));
// A body's own colour (an animal's kind's, a lord's), or null for you.
export const ownColor = (g, who) => (who === g ? null : who.color ?? kindOf(who)?.color ?? null);
const tag = (g, who) => (who === g ? 'g' : who.id ?? 'lord');

// part 04's calm (deep yellow in measure): frights weigh half; the body reads `calmed` (mind.js)
defineLine('calmed', {
  apply: (g, who, effect) => {
    const rec = who === g ? g.body : (who.body ??= {});
    if (!rec) return false;
    rec.conditions ??= {};
    const until = effect.long?.dose != null ? g.turn + effect.long.dose : null;
    rec.conditions.calmed = { since: g.turn, until };
    return true;
  },
});

// A condition for so many turns (its word the body's).
const cond = (g, who, key, turns, color) => apply(g, who, { line: key, does: 'sets', long: { dose: turns }, source: `matter.${color}` });
const stat = (g, who, line, n, turns, color) => apply(g, who, { line, does: 'adds', much: n, long: { dose: turns }, source: `matter.${color}` });

// Lie helpless for a face's time: you through the body's own lying out (as a stun or a faint
// does), an animal held where it is.
function lieHelpless(g, who, why, turns, f) {
  if (who === g) {
    if (!g.body || g.body.out || g.body.collapsed) return;
    g.body.out = { why, due: true, turns };
    return;
  }
  const s = animalState(who);
  s.held = Math.max(s.held ?? 0, g.turn + turns);
  f.wasAsleep = !!who.asleep;
  f.lies = true;
  who.asleep = true;
}

// The face itself, by colour (rule 1's table). Returns the condition key that shows it, if any.
function showFace(g, who, color, good, strength, turns, f, ev) {
  const A = C().amount[strength] ?? 1;
  const lord = isLord(g, who);
  if (good) {
    switch (color) {
      case 'red': stat(g, who, 'strength', A, turns, color); return null;
      case 'flesh': cond(g, who, 'healing', turns, color); return 'healing';
      case 'deep-green': cond(g, who, 'fed', turns, color); return 'fed';
      case 'light-green':
        apply(g, who, { line: 'energy', does: 'adds', much: A }, { ev });
        f.breath = true;
        return null;
      case 'light-yellow': cond(g, who, 'aware', turns, color); stat(g, who, 'perception', A, turns, color); return 'aware';
      case 'deep-yellow':
        if (who === g) apply(g, g, { line: 'mood', does: 'takes', much: C().calmBy[strength] ?? 0.2 }, { ev });
        apply(g, who, { line: 'calmed', does: 'sets', long: { dose: turns } });
        return null;
      case 'deep-blue': stat(g, who, 'will', A, turns, color); return null;
      case 'light-blue': cond(g, who, 'light', turns, color); stat(g, who, 'speed', A, turns, color); return 'light';
      case 'violet': cond(g, who, 'unnoticed', turns, color); return 'unnoticed';
      case 'black': cond(g, who, 'nightEyed', turns, color); f.reach = C().nightEyes[strength] ?? 2; return 'nightEyed';
      case 'white': cond(g, who, 'pure', turns, color); return 'pure';
      default: return null;
    }
  }
  switch (color) {
    case 'red':
      heat(g, who, turns);
      cond(g, who, 'enraged', turns, color);
      if (who === g) apply(g, g, { line: 'mood', does: 'sets', much: C().heldMood, long: { dose: turns }, source: 'matter.red' });
      else if (!lord) wrong(g, who);
      return 'enraged';
    case 'flesh': cond(g, who, 'repressed', turns, color); return 'repressed';
    case 'deep-green': cond(g, who, 'swallowed', turns, color); lieHelpless(g, who, 'swallowed', turns, f); return 'swallowed';
    case 'light-green':
      if (lord) return null; // it never binds a lord
      cond(g, who, 'dependent', turns, color);
      f.want = C().want[strength] ?? 300;
      if (who !== g) befriend(g, who, f);
      return 'dependent';
    case 'light-yellow': cond(g, who, 'dry', turns, color); return 'dry';
    case 'deep-yellow': cond(g, who, 'confused', turns, color); return 'confused';
    case 'deep-blue':
      if (lord) return null;
      cond(g, who, 'ruled', turns, color);
      if (who !== g) befriend(g, who, f);
      return 'ruled';
    case 'light-blue': cond(g, who, 'still', turns, color); lieHelpless(g, who, 'still', turns, f); return 'still';
    case 'violet':
      if (lord) return null; // it never harms a lord
      poison(g, who, strength === 'slight' ? 'slight' : 'plain', { source: 'matter.violet' }, ev);
      return 'poisoned';
    case 'black':
      if (lord) return null;
      cond(g, who, 'sick', turns, color);
      apply(g, who, { line: 'taint', does: 'adds', much: weightOf(strength), color: 'black' }, { ev });
      return 'sick';
    case 'white':
      chill(g, who, {}, ev);
      cond(g, who, 'afraid', turns, color);
      if (who === g) apply(g, g, { line: 'mood', does: 'sets', much: C().heldMood, long: { dose: turns }, source: 'matter.white' });
      else fright(g, who, 5);
      return 'afraid';
    default: return null;
  }
}
// Ruled or dependent, an animal keeps by you and will not strike you while the face lasts (a friend
// for the time: part 04 rule 40, taming kept small).
function befriend(g, a, f) {
  const s = animalState(a);
  f.wasFriend = s.friend ?? false;
  s.friend = true;
}

// How long a face lasts: the table's, three times with the perpetual stone, a fifth on a lord.
function turnsFor(g, who, color, good, strength, stone) {
  const T2 = C().turns;
  const long = ['flesh', 'deep-green', 'violet', 'white'].includes(color);
  let n = good ? (long ? T2.long : T2.good)[strength] : T2.bad[strength];
  n ??= 100;
  if (stone === 'perpetualStone') n *= C().stones.lasting;
  if (!good && isLord(g, who)) n = Math.max(1, Math.round(n * C().lordShare));
  return n;
}

// A face at work ends now (a bane, its time): its condition lifted, its stat doses gone.
function endFace(g, who, f) {
  if (f.key) apply(g, who, { line: f.key, does: 'lifts' });
  for (const line of ['strength', 'perception', 'will', 'speed']) apply(g, who, { line, does: 'lifts', source: `matter.${f.color}` });
  if (f.key === 'calmed' || f.color === 'deep-yellow') apply(g, who, { line: 'calmed', does: 'lifts' });
  if (who !== g && 'wasFriend' in f) animalState(who).friend = f.wasFriend;
  if (who !== g && f.lies) getUp(g, who, f);
  if (who === g && g.body?.out && (g.body.out.why === f.key)) g.body.out.until = g.turn;
}

// An animal held still or swallowed gets up as it was.
function getUp(g, a, f) {
  animalState(a).held = 0;
  a.asleep = !!f.wasAsleep;
  f.lies = false;
}

// The one door: a dose of `color` at `strength` lands on `who` (you, an animal, a lord). Options:
// source (a name), stone (the vessel's stone: its manner), quiet (say nothing), as ('drink' |
// 'gas' | 'splash' | 'bite' | 'water' | 'chew'), thing (the item key it came from, for the record).
// Returns { face: 'good' | 'bad' | 'quenched' | 'refused' | 'lost' | null, key }.
export function dose(g, who, { color, strength, stone = null, quiet = false, thing = null, fixed = false } = {}, ev = []) {
  if (!who || !color || !strength) return { face: null };
  if (who !== g && (who.hp ?? 1) <= 0) return { face: null };
  if (strength === 'whole') return whole(g, who, ev);
  const faces = facesOf(g, who);
  const now = (f) => f.until > g.turn;
  // a body sealed pure takes nothing but black (rule 5)
  if (color !== 'black' && faces.some((f) => now(f) && f.key === 'pure')) return { face: 'refused' };
  // the dose meets its bane at work: both are gone, and each takes its weight off (rule 5)
  const met = faces.find((f) => now(f) && !f.fixed && f.face === 'bad' && undoes(f.color, color)) ?? faces.find((f) => now(f) && !f.fixed && undoes(f.color, color));
  if (met) {
    // the colour at work ends, all of it
    for (const f of faces.filter((x) => now(x) && !x.fixed && x.color === met.color)) {
      endFace(g, who, f);
      faces.splice(faces.indexOf(f), 1);
    }
    if (who === g) for (const [seat, w] of Object.entries(shares(met.color, Math.max(met.weight, weightOf(strength)), g.body.residue))) unload(g, seat, w);
    if (who === g) {
      learn(g, 'colour', met.color, 'bane', color, ev);
      learn(g, 'colour', color, 'bane', met.color, ev);
    }
    return { face: 'quenched', color };
  }
  const own = ownColor(g, who) === color;
  let w = weightOf(strength);
  if (own) w = 0;
  else if (ownColor(g, who) && BANE[ownColor(g, who)] === color) w *= 2;
  let good = own || inMeasure(g, who, color, w);
  if (stone === 'nightmareStone') good = false;
  if (!good && stone === 'wineStone') return { face: 'lost' };
  if (w > 0) apply(g, who, { line: 'taint', does: 'adds', much: w, color }, { ev });
  emit('matter.dosed', g, who, color, good);
  const turns = turnsFor(g, who, color, good, strength, stone);
  const f = { color, face: good ? 'good' : 'bad', strength, until: g.turn + turns, weight: w, ...(fixed && { fixed: true }) };
  f.key = showFace(g, who, color, good, strength, turns, f, ev);
  // its own colour mends a lord 1 hp (rule 42)
  if (own && isLord(g, who) && who.hp != null) who.hp += 1;
  faces.push(f);
  if (who === g) {
    const line = good ? T().log.measure(T().color[color]) : T().log.excess(T().color[color]);
    // one face said an action, however many doses land in it, after the action's own lines
    const M = ms(g);
    M.said ??= [];
    if (!quiet && !M.said.length) {
      later(g, line, good ? 'good' : 'bad');
      M.said.push(line);
    }
    learn(g, 'colour', color, good ? 'measure' : 'excess', f.key ?? color, ev);
  }
  if (thing) learn(g, 'thing', thing, 'strength', strength, ev, who === g);
  return { face: f.face, key: f.key, color };
}

// The last stem (3.2): one dose that is whole: every seat falls to nothing, every bad face at work
// ends, and each of the eleven good faces holds, slight, for 100 turns.
function whole(g, who, ev) {
  const faces = facesOf(g, who);
  for (const f of faces.filter((x) => x.face === 'bad')) endFace(g, who, f);
  faces.length = 0;
  if (who === g && g.body) for (const seat of ['tartar', 'gall', 'vapour']) Object.assign(g.body.residue, { [seat]: 0 }), (g.body.residue.taken[seat] = 0);
  for (const color of ['red', 'flesh', 'deep-green', 'light-green', 'light-yellow', 'deep-yellow', 'deep-blue', 'light-blue', 'violet', 'black']) {
    const f = { color, face: 'good', strength: 'slight', until: g.turn + 100, weight: 0 };
    f.key = showFace(g, who, color, true, 'slight', 100, f, ev);
    faces.push(f);
  }
  return { face: 'good' };
}

// What this part said in the action under way (a face once an action).
on('beforeAct', (g) => {
  if (g.sys?.matter) g.sys.matter.said = [];
});

// The doses at work on a body now, for the record and the attributes page.
export const facesNow = (g, who) => facesOf(g, who).filter((f) => f.until > g.turn);

// ---- what the faces do while they last, and as they end ---------------------------------------------

// Faces end in their time: their want comes (light green's), a friend for the time goes back.
function settleFaces(g, who) {
  const faces = facesOf(g, who);
  for (const f of faces.slice()) {
    if (f.until > g.turn) continue;
    faces.splice(faces.indexOf(f), 1);
    if (who !== g && 'wasFriend' in f) animalState(who).friend = f.wasFriend;
    if (who !== g && f.lies) getUp(g, who, f);
    // dependent: when the dose ends, the top of its energy halved and will 2 lower, until another
    // dose of light green or the want's time passes (rule 1)
    if (f.want) {
      const W = C().want;
      apply(g, who, { line: 'weakness', does: 'adds', much: W.weakness, long: { dose: f.want }, source: 'matter.want' });
      apply(g, who, { line: 'will', does: 'takes', much: W.will, long: { dose: f.want }, source: 'matter.want' });
    }
  }
}
// Another dose of light green lifts the want (rule 1); so does white.
on('matter.dosed', (g, who, color) => {
  if (color === 'light-green' || color === 'white') {
    apply(g, who, { line: 'weakness', does: 'lifts', source: 'matter.want' });
    apply(g, who, { line: 'will', does: 'lifts', source: 'matter.want' });
  }
});

// You: healing gives rest's hp twice as fast, light green's breath twice as fast (rule 1). The
// body's clock runs at order 20; what it gave is read on either side of it and given again.
on('turn.you', (g) => {
  if (!g.body) return;
  const M = ms(g);
  M.was = { rest: g.body.rest ?? 0, hp: g.hp, energy: g.energy };
}, { order: 19 });
on('turn.you', (g, ev) => {
  if (!g.body || !ms(g).was) return;
  const was = ms(g).was;
  const faces = facesNow(g, g);
  if (hasCondition(g, g, 'healing')) {
    const every = CONFIG.body.rest.every;
    if (g.hp > was.hp) g.body.rest += 1;
    else if (g.body.rest > was.rest) g.body.rest += g.body.rest - was.rest;
    if (g.body.rest >= every - 1e-9 && g.hp < topHp(g, g)) {
      g.body.rest -= every;
      g.hp = Math.min(topHp(g, g), g.hp + 1);
    }
  }
  if (faces.some((f) => f.breath) && g.energy > was.energy) g.energy = Math.min(topEnergy(g, g), g.energy + (g.energy - was.energy));
  settleFaces(g, g);
}, { order: 21 });

// Animals: their faces end; unnoticed, you go unseen by them unless you touch them (rule 1).
on('turn.animals', (g) => {
  if (!g.level) return;
  const unnoticed = !!g.body && hasCondition(g, g, 'unnoticed');
  for (const a of animalsOf(g.level)) {
    if (a.sys?.matter?.faces?.length) {
      settleFaces(g, a);
      // held still or swallowed, it lies as if asleep (the built toad's brain does nothing then)
      if (a.sys.matter.faces.some((f) => f.lies && f.until > g.turn)) a.asleep = true;
    }
    if (unnoticed && a.room === g.room) {
      const s = animalState(a);
      s.unwaryUntil = Math.max(s.unwaryUntil ?? 0, g.turn + 1);
    }
  }
}, { order: -5 });
// A noise of yours, or a blow, ends unnoticed.
on('heard', (g, noise) => {
  if (!g.body || !hasCondition(g, g, 'unnoticed') || noise.room !== currentRoom(g) || noise.x !== g.x || noise.y !== g.y) return;
  if ((noise.loud ?? 1) >= 2) apply(g, g, { line: 'unnoticed', does: 'lifts' });
});
on('afterAct', (g, a, ev) => {
  if (!g.body || !hasCondition(g, g, 'unnoticed')) return;
  if (ev.some((e) => e.type === 'attack' || e.type === 'hit' || e.type === 'miss')) apply(g, g, { line: 'unnoticed', does: 'lifts' });
});
// Night eyes: the unlit squares near you are seen as if lit (a light at your square, its reach the
// face's; Claude's way of it).
on('lights', (g, room) => {
  if (!g?.body || !g.level || room !== currentRoom(g)) return [];
  const f = facesNow(g, g).find((x) => x.reach);
  return f ? [{ x: g.x, y: g.y, reach: f.reach }] : [];
});
