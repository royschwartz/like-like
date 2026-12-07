// Sicknesses and parasites (part 08 H2 to H5, 3.5): each a condition with a course. It is caught
// (against will, by the weight of its source); hidden a while, with no word; it shows, with its word
// and what it does; some come to a turn, where one roll says whether it breaks or deepens; it wanes
// and is gone, or never goes by itself. None is ended by dying (H4). Each has one source to avoid
// and one cure:
//
//   surfeit      stale or rotten meat, foul water: 30 turns on you vomit (the belly loses a meal,
//                half the weight of what caused it undone), then queasy 200 turns: 1 weakness, a
//                meal fills half, rest gives no hp. Ends by itself.
//   woundFever   a festering injury: fevered at once (hot, 2 weakness, perception 2 lower); at 300
//                turns its turn, will against 12 (5 in your favour if the wound was washed): it
//                breaks and wanes 100 turns, or the injury goes up a grade and it begins again.
//   ague         mosquitoes, marsh air: hidden 200, then a bout every 400 turns, 60 long, shaking
//                (cold, 2, 3 or 4 weakness by its stage, a step 2 turns); a stage worse every third
//                bout. Only its cure (part 04's zinziana) ends it.
//   flux         foul water, rotten meat, raw unknown plants: 600 turns, 1 weakness, the belly
//                burns twice as fast, lost vigour is not won back.
//   worms        raw meat, larvae: hidden 300, then for good: 1 weakness, the belly burns half as
//                fast again; after 1500 turns in you, the vapour rises 1 every 300. A purge ends it.
//   cough        smoke, fume, spores: 600 turns out of the bad air, coughing: 1 weakness, a cough
//                now and then, which is a noise.
//   fleas        a bed or a den that has them, an animal: lousy: a sleep gives half, will 1 lower;
//                they pass to any bed you sleep in. Five turns in water ends them.
//   sacredFire   three meals of red grass: a bout every 300 turns until 600 after the last such
//                meal: a plain burn on an arm or a leg with no fire, hot, the vapour up 2.
//   dance        the dance spider on a bare foot: you cannot keep still; a still turn is a step to
//                a free square by chance; gone after 300 steps, or with music.
//
// Other parts give them through catchSickness (or apply with the sickness's key as its line) and
// end them through cure (or apply with does 'lifts'). Claude's numbers, part 08's courses,
// provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float, pick } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { first, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom, walkable, blockerAt, blockedAt, noise } from '../../core/world.js';
import { animalsOf } from '../animals/api.js';
import { defineLine, takesHold, defineModifier, defineRoute } from './effects.js';
import { injuriesOf, injure } from './injuries.js';
import { load, unload, atGrade } from './residues.js';
import { put, lift, has } from './skin.js';

const S = () => CONFIG.body.sickness;
const recOf = (g, who) => (who === g ? g.body : (who.body ??= {}));
export const sicknessesOf = (g, who) => (recOf(g, who).sick ??= {});
export const KEYS = ['surfeit', 'woundFever', 'ague', 'flux', 'worms', 'cough', 'fleas', 'sacredFire', 'dance'];

// Is a sickness on a body, and showing?
export const sickWith = (g, who, key) => !!sicknessesOf(g, who)[key];
export const showing = (g, who, key) => {
  const s = sicknessesOf(g, who)[key];
  return !!s && s.stage !== 'hidden';
};

// Catch a sickness. `weight`: it takes hold against will (A9), polluted 2 lower against it (3.6).
// A second catch renews it (C3). Returns whether it took.
export function catchSickness(g, who, key, { weight = null, place = null, cause = null } = {}, ev = []) {
  if (!KEYS.includes(key)) return false;
  if (weight != null) {
    const w = who === g && atGrade(g, 'tartar', 2) ? weight + CONFIG.body.residues.polluted : weight;
    if (!takesHold(g, who, w)) return false;
  }
  const all = sicknessesOf(g, who);
  const had = all[key];
  const C = S()[key] ?? {};
  const now = g.turn;
  if (key === 'surfeit') all[key] = { stage: 'hidden', since: now, next: now + C.hidden, undo: (had?.undo ?? 0) + (cause?.weight ?? 0) / 2, color: cause?.color ?? had?.color ?? null };
  else if (key === 'woundFever') all[key] = { stage: 'shown', since: now, next: now + C.turn, place: place ?? had?.place ?? null };
  else if (key === 'ague') all[key] = had ?? { stage: 'hidden', since: now, next: now + C.hidden, bouts: 0, grade: 0 };
  else if (key === 'flux') all[key] = { stage: 'shown', since: now, until: now + C.lasts };
  else if (key === 'worms') all[key] = had ?? { stage: 'hidden', since: now, next: now + C.hidden, rises: null };
  else if (key === 'cough') all[key] = { stage: 'shown', since: now, left: C.lasts };
  else if (key === 'fleas') all[key] = { stage: 'shown', since: now, wet: 0 };
  else if (key === 'sacredFire') {
    const meals = (had?.meals ?? 0) + 1;
    all[key] = { stage: meals >= C.meals ? 'shown' : 'hidden', since: had?.since ?? now, meals, last: now, next: had?.next ?? now + C.every };
  } else if (key === 'dance') all[key] = { stage: 'shown', since: now, steps: 0 };
  return true;
}

// End a sickness (its cure, or the course run).
export function cure(g, who, key) {
  const all = sicknessesOf(g, who);
  if (!all[key]) return false;
  delete all[key];
  if (key === 'ague') lift(g, who, 'shaking');
  if (key === 'woundFever') lift(g, who, 'fevered');
  return true;
}

// Each sickness is a line of the one form (5.4): adds catches it (with `hold` its weight), lifts
// cures it.
for (const key of KEYS) {
  defineLine(key, {
    apply: (g, who, effect, n, { ev }) => (effect.does === 'adds' || effect.does === 'sets' ? catchSickness(g, who, key, { place: effect.place ?? null }, ev) : false),
    lift: (g, who) => cure(g, who, key),
  });
}

// What the sicknesses count of weakness (B6): queasy 1, fevered 2, shaking by its stage, the flux
// 1, worms once they show 1, coughing 1.
export function sicknessWeakness(g, who) {
  const all = recOf(g, who)?.sick;
  if (!all) return 0;
  let w = 0;
  if (all.surfeit?.stage === 'shown') w += 1;
  if (all.woundFever) w += 2;
  if (all.ague?.stage === 'bout') w += 2 + all.ague.grade;
  if (all.flux) w += 1;
  if (all.worms?.stage === 'shown') w += 1;
  if (all.cough) w += 1;
  return w;
}

// The words they show as (3.5), for the attributes page: [{ key, how }].
export function sicknessWords(g, who) {
  const all = recOf(g, who)?.sick ?? {};
  const out = [];
  if (all.surfeit?.stage === 'shown') out.push({ key: 'queasy' });
  if (all.woundFever) out.push({ key: 'fevered' });
  if (all.ague?.stage === 'bout') out.push({ key: 'shaking' });
  else if (all.ague && all.ague.stage !== 'hidden') out.push({ key: 'ague' });
  if (all.flux) out.push({ key: 'flux' });
  if (all.worms?.stage === 'shown') out.push({ key: 'worms', how: [TEXT.body.inBelly] });
  if (all.cough) out.push({ key: 'coughing' });
  if (all.fleas) out.push({ key: 'lousy' });
  if (all.sacredFire?.stage === 'shown') out.push({ key: 'sacredFire' });
  if (all.dance) out.push({ key: 'dance' });
  return out;
}

// How fast the belly burns, for what is in it (3.5): the flux twice, worms half again.
export function burnRate(g) {
  const all = g.body?.sick ?? {};
  let r = 1;
  if (all.flux) r *= 2;
  if (all.worms?.stage === 'shown') r *= 1.5;
  return r;
}
// Queasy, a meal fills half (3.5).
export const mealShare = (g) => (g.body?.sick?.surfeit?.stage === 'shown' ? 0.5 : 1);
// Queasy, rest gives no hp (3.5).
export const restBarred = (g) => g.body?.sick?.surfeit?.stage === 'shown';
// The flux: lost vigour is not won back (3.5).
export const vigourBarred = (g) => !!g.body?.sick?.flux;
// Lousy: a sleep gives half (3.5).
export const lousy = (g) => !!g.body?.sick?.fleas;
// Shaking or the dance: no careful work (3.5).
export const noCarefulWork = (g) => g.body?.sick?.ague?.stage === 'bout' || !!g.body?.sick?.dance;
// Dancing: you cannot keep still, and breath never comes back (3.5, B3).
export const dancing = (g, who) => !!recOf(g, who)?.sick?.dance;

// Lousy, will 1 lower; fevered, perception 2 lower (3.5).
defineModifier((g, who) => {
  const all = who === g ? g.body?.sick : who?.body?.sick;
  if (!all) return [];
  const out = [];
  if (all.fleas) out.push({ line: 'will', does: 'takes', much: 1, source: 'fleas' });
  if (all.woundFever) out.push({ line: 'perception', does: 'takes', much: 2, source: 'fever' });
  return out;
});

// ---- the courses, a turn at a time -----------------------------------------------------------------

function course(g, who, ev) {
  const all = recOf(g, who)?.sick;
  if (!all) return;
  const now = g.turn;
  const C = S();
  const you = who === g;
  // surfeit: vomit, then queasy, then gone
  const s = all.surfeit;
  if (s?.stage === 'hidden' && now >= s.next) {
    s.stage = 'shown';
    s.next = now + C.surfeit.lasts;
    if (you) {
      g.body.belly = Math.max(0, g.body.belly - 1);
      if (s.undo && s.color) for (const seat of ['tartar', 'gall', 'vapour']) unload(g, seat, s.undo / 3);
      tell(g, TEXT.body.log.vomit);
    }
  } else if (s?.stage === 'shown' && now >= s.next) delete all.surfeit;
  // the wound-fever: hot, and its turn
  const f = all.woundFever;
  if (f) {
    put(g, who, 'fevered', 1);
    if (f.stage === 'shown' && now >= f.next) {
      const inj = f.place ? injuriesOf(g, who)[f.place] : null;
      const favour = inj?.tended?.washed ? C.woundFever.washed : 0;
      if (!takesHold(g, who, C.woundFever.weight - favour)) {
        f.stage = 'waning';
        f.next = now + C.woundFever.wanes;
      } else {
        if (inj && inj.grade !== 'grave') injure(g, who, { place: f.place, kind: inj.kind, grade: inj.grade }, ev);
        f.next = now + C.woundFever.turn;
      }
    } else if (f.stage === 'waning' && now >= f.next) cure(g, who, 'woundFever');
  }
  // the ague: hidden, between bouts, in a bout
  const a = all.ague;
  if (a) {
    if (a.stage !== 'bout' && now >= a.next) {
      a.stage = 'bout';
      a.next = now + C.ague.bout;
      a.bouts++;
      if (a.bouts % C.ague.stageEvery === 0) a.grade = Math.min(2, a.grade + 1);
      put(g, who, 'shaking', C.ague.bout);
      if (you) tell(g, TEXT.body.log.comes(TEXT.body.condition.shaking));
    } else if (a.stage === 'bout' && now >= a.next) {
      a.stage = 'between';
      a.next = now + C.ague.every - C.ague.bout;
      lift(g, who, 'shaking');
    }
  }
  if (all.flux && now >= all.flux.until) delete all.flux;
  // worms: hidden, then lasting; their vapour, after a long while
  const w = all.worms;
  if (w) {
    if (w.stage === 'hidden' && now >= w.next) {
      w.stage = 'shown';
      w.rises = w.since + C.worms.rises;
    }
    if (you && w.stage === 'shown' && now >= w.rises) {
      load(g, 'vapour', 1);
      w.rises = now + C.worms.every;
    }
  }
  // the cough: counted only out of the bad air; a cough now and then is a noise
  const c = all.cough;
  if (c) {
    if (!first('body.badAir', g, who)) c.left--;
    if (c.left <= 0) delete all.cough;
    else if (you && float(rngOf(g, 'body.cough')) < C.cough.coughs) {
      noise(g, { room: currentRoom(g), x: g.x, y: g.y, loud: 1 }, ev);
      tell(g, TEXT.body.log.cough);
    }
  }
  // fleas: five turns in water drown them
  const fl = all.fleas;
  if (fl) {
    fl.wet = has(g, who, 'wet') && recOf(g, who).conditions.wet.until >= now + CONFIG.body.skin.wet - 1 ? fl.wet + 1 : 0;
    if (fl.wet >= 5) delete all.fleas;
  }
  // the sacred fire: bouts until 600 turns after the last meal of red grass
  const sf = all.sacredFire;
  if (sf) {
    if (now - sf.last >= C.sacredFire.after) delete all.sacredFire;
    else if (sf.stage === 'shown' && now >= sf.next) {
      sf.next = now + C.sacredFire.every;
      const place = float(rngOf(g, 'body.place')) < 0.5 ? 'arm' : 'leg';
      injure(g, who, { place, kind: 'burning', grade: 'plain' }, ev);
      put(g, who, 'hot', C.sacredFire.every / 3);
      if (you) load(g, 'vapour', 2);
    }
  }
}

// Say a line if the action has room for it.
function tell(g, line) {
  if (canSay(g, line)) say(g, line, 'bad');
}

on('turn.you', (g, ev, t) => {
  if (!g.body || t.died) return;
  course(g, g, ev);
}, { order: 24 });
on('turn.animals', (g, ev) => {
  for (const a of animalsOf(g.level)) course(g, a, ev);
}, { order: 13 });

// The dance: a turn you would keep still, you step to a free square by chance, and each step
// counts toward its end (3.5).
on('turn.you', (g, ev, t) => {
  const d = g.body?.sick?.dance;
  if (!d || t.died || g.body.collapsed || g.body.out) return;
  if (g.body.still) {
    const room = currentRoom(g);
    const { idx, size } = terrainGrid(room.t);
    const free = NEIGHBOURS.map(([dx, dy]) => [g.x + dx, g.y + dy]).filter(([x, y]) => x > 0 && y > 0 && x < size - 1 && y < size - 1 && walkable(room.t[idx(x, y)]) && !blockerAt(g, room, x, y) && !blockedAt(g, room, x, y, g));
    if (free.length) {
      [g.x, g.y] = pick(rngOf(g, 'body.dance'), free);
      g.body.still = false;
      tell(g, TEXT.body.log.dance);
    }
  }
  d.steps++;
  if (d.steps >= S().dance.steps) cure(g, g, 'dance');
}, { order: 26 });

// Music ends the dance at once (part 07's flute, part 04's cicadas): they emit this.
on('body.music', (g) => cure(g, g, 'dance'));

// Will a sickness of yours let you do careful work (3.5, J3)? For other parts.
export const sicknessBars = (g) => noCarefulWork(g);

// Another system's effect on a sickness's line (environment's marsh air and smoke, life's mosquitoes:
// `apply(g, g, { line: 'ague' })`): caught, as catchSickness has it; lifted, cured. The spec's
// 'cough' is the sickness 'cough' (shown as coughing). Wave A merge.
for (const key of KEYS) {
  defineRoute(key, (g, who, effect, ev) => {
    if (effect.does === 'lifts') return cure(g, who, key);
    if (effect.hold != null && !takesHold(g, who, effect.hold)) return false;
    return catchSickness(g, who, key, { weight: effect.weight ?? null, place: effect.place ?? null }, ev);
  });
}
