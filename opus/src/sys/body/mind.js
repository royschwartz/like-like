// The mind (part 08 J, table 3.8). Roy asked that you and the animals have words for your states
// of mind, that the attributes page give a rough idea of yours, and that the words come from The
// Way of Tarot ("this is very important", December 6). Under the words are five hidden things:
// the mood (built, mood.js), strain, the heart's and the head's residues (residues.js), the love
// you carry, and what lasts: the traumas a crisis leaves. Your state of mind is the first true word
// in the order of table 3.8:
//
//   crisis, anguish, enraged, afraid, ruled, dependent, repressed, confused, unloved, demented,
//   bitter, lunatic, depressed, indifferent, narcissistic, mourning, visionary, unsatisfied,
//   anxious, aware, triumphant, content, calm
//
// and every other true one is listed with what ails you. At the head's last grade, fool, it reads
// calm whatever is true, and fear does nothing to you.
//
// Strain (J4) counts how long the mood is held at its top: 1 a turn there, 3 more for each fright
// that lands there, 1 off a turn under 0.5. At 12 you are in crisis (J5) for 20 turns: you cannot
// step toward what broke you or strike it, nor do careful work, magic or sleep, and frights add
// nothing. It ends with the mood at 0.6, the vapour 2 higher, and a dread of what broke you, or
// one grade more of the dread you had (J6); every crisis leaves nightmares, the third leaves you
// indifferent for good (J7). A dread fades a grade each time you come through it: twenty turns in
// its sight and out again with no crisis, or killing it (at most once in 300 turns).
//
// What broke you is the source of the last fright: 'animal:<kind>', 'lord:<kind>', 'fire',
// 'water', 'gas', 'heights', 'dark'. Claude's rules on part 08's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, first, on } from '../../core/hooks.js';
import { say, makeRoom } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { roomLight, sightFrom } from '../../core/sight.js';
import { animalsIn, isHostile } from '../animals/api.js';
import { takesHold, defineModifier } from './effects.js';
import { residueOf, gradeOf, load, SEAT_WORDS } from './residues.js';
import { has, isHot } from './skin.js';
import { injuryList } from './injuries.js';
import { sicknessWords } from './sickness.js';
import { hungerWord, sleepWord, paleOf, vigourOf } from './sheet.js';

const M = () => CONFIG.body.mind;
const traumas = (g) => g.body?.traumas ?? [];
export const traumaOf = (g, key, of = undefined) => traumas(g).find((t) => t.key === key && (of === undefined || t.of === of)) ?? null;
export const dreads = (g) => traumas(g).filter((t) => t.key === 'dread');

// ---- the words ---------------------------------------------------------------------------------

export const isFool = (g) => !!g.body && gradeOf(residueOf(g, 'vapour')) >= 4;
export const inCrisis = (g) => !!g.body?.crisis && g.body.crisis.until > g.turn;
export const isTriumphant = (g) => (g.body?.triumph ?? -1) > g.turn;
export const isNarcissistic = (g) => (g.love ?? 0) >= CONFIG.body.narcissistic;
export const isMourning = (g) => !!traumaOf(g, 'mourning') && traumaOf(g, 'mourning').until > g.turn;
export const isIndifferent = (g) => !!traumaOf(g, 'indifferent');

// Nothing ails you worse than slight (J12): no injury past slight, no sickness showing, no blood
// lost, not cold, starving or weakened, no residue past its first word.
function wellEnough(g) {
  if (injuryList(g, g).some(({ inj }) => inj.grade !== 'slight')) return false;
  if (sicknessWords(g, g).length || paleOf(g, g) > 0 || vigourOf(g, g) < 0) return false;
  if (has(g, g, 'poisoned') || has(g, g, 'burning') || has(g, g, 'cold')) return false;
  return ['tartar', 'gall', 'vapour'].every((s) => gradeOf(residueOf(g, s)) <= 1);
}
const isContent = (g, mood) => mood < M().anxious && !hungerWord(g) && sleepWord(g) === 'rested' && wellEnough(g);

// Every word of your mind that is true now, in the order of table 3.8. At fool, calm alone.
export function mindWords(g, mood = g.mood ?? 0) {
  if (!g.body) return ['calm'];
  if (isFool(g)) return ['calm'];
  const on = (k) => has(g, g, k);
  const hot = isHot(g, g);
  const words = [];
  const add = (cond, w) => cond && !words.includes(w) && words.push(w);
  const gall = gradeOf(residueOf(g, 'gall'));
  const vapour = gradeOf(residueOf(g, 'vapour'));
  add(inCrisis(g), 'crisis');
  add(mood >= M().anguish, 'anguish');
  add((mood >= M().afraid && hot) || on('enraged'), 'enraged');
  add((mood >= M().afraid && !hot) || on('afraid'), 'afraid');
  for (const k of ['ruled', 'dependent', 'repressed', 'confused']) add(on(k), k);
  // each seat shows one word, its grade's (I5)
  add(gall === 4, 'unloved');
  add(vapour === 3, 'demented');
  add(gall === 3, 'bitter');
  add(vapour === 2, 'lunatic');
  add(gall === 2, 'depressed');
  add(isIndifferent(g), 'indifferent');
  add(isNarcissistic(g), 'narcissistic');
  add(isMourning(g), 'mourning');
  add(vapour === 1, 'visionary');
  add(gall === 1, 'unsatisfied');
  add(mood >= M().anxious && mood < M().afraid, 'anxious');
  add(on('aware'), 'aware');
  add(isTriumphant(g), 'triumphant');
  add(isContent(g, mood), 'content');
  if (!words.length) words.push('calm');
  return words;
}

// The words of the mind that are never the one word: each dread (with what it is of) and the
// nightmares (3.8).
export function lastingWords(g) {
  const out = [];
  for (const d of dreads(g)) out.push({ key: 'dread', how: [dreadName(d.of)] });
  if (traumaOf(g, 'nightmares')) out.push({ key: 'nightmares' });
  return out;
}
export function dreadName(of) {
  const [what, kind] = String(of ?? '').split(':');
  if (what === 'animal') return TEXT.animals.name[kind] ?? kind;
  if (what === 'lord') return TEXT.lords?.name?.[kind] ?? kind;
  return TEXT.body.dreadOf[what] ?? what;
}

// ---- what the words do ----------------------------------------------------------------------------

// How much a fright weighs (J2, J5, F5, 3.7): nothing in crisis or at fool; half again with a heavy
// head injury; halved once by triumph, love's excess, indifference or part 04's calm.
export function frightScale(g, hurtsHead = 1) {
  if (!g.body) return 1;
  if (inCrisis(g) || isFool(g)) return 0;
  let s = hurtsHead;
  if (isTriumphant(g) || isNarcissistic(g) || isIndifferent(g) || has(g, g, 'calmed') || has(g, g, 'drunk')) s *= CONFIG.body.halfFright;
  return s;
}

// How fast the mood settles (J3, K1, 3.6, J12): half enraged, weary or depressed; twice
// triumphant.
export function settleScale(g) {
  let s = 1;
  const w = mindWords(g)[0];
  if (w === 'enraged') s *= 0.5;
  if (['weary', 'sleepless'].includes(sleepWord(g))) s *= 0.5;
  if (gradeOf(residueOf(g, 'gall')) >= 2) s *= 0.5;
  if (isTriumphant(g)) s *= 2;
  return s;
}

// Can you do careful work now (reading, combining, working a squeezer: J3)? 'no' afraid, enraged
// or in crisis; else how long it takes, 1.5 anxious. Other parts ask.
export function carefulWork(g) {
  const w = mindWords(g)[0];
  if (['crisis', 'anguish', 'enraged', 'afraid'].includes(w)) return null;
  return w === 'anxious' ? M().anxiousWork : 1;
}

// Content, will 1 higher (J12).
defineModifier((g, who) => (who === g && g.body && mindWords(g)[0] === 'content' ? [{ line: 'will', does: 'adds', much: CONFIG.body.content, source: 'content' }] : []));

// ---- strain and crisis ---------------------------------------------------------------------------

// A fright has landed (mood.js): it is what broke you if a crisis comes; and a fright of a plain
// size or more (a quarter of the mood: a wound of 3, something turning on you, no air for long)
// landing at the top makes strain climb 3 more (J4). A bite of 2 is a slight fright: "a short
// fight does not strain you much".
export function frightLanded(g, of, much = 0) {
  if (!g.body) return;
  if (of) g.body.lastFright = { of, turn: g.turn };
  if ((g.mood ?? 0) >= M().anguish && !isFool(g) && much >= CONFIG.body.sizes.mood.plain - 1e-9) g.body.strain += CONFIG.body.strain.fright;
}

// A turn of strain (J4, J5), and the crisis when it comes, and its end.
on('turn.you', (g, ev, t) => {
  const b = g.body;
  if (!b || t.died) return;
  const S = CONFIG.body.strain;
  if (b.crisis) {
    if (g.turn >= b.crisis.until) endCrisis(g, ev);
    return;
  }
  if (isFool(g)) {
    b.strain = 0;
    return;
  }
  const mood = g.mood ?? 0;
  if (mood >= M().anguish) b.strain += S.top;
  else if (mood < S.under) b.strain = Math.max(0, b.strain - S.falls);
  if (b.strain >= S.crisis) {
    b.strain = 0;
    b.crisis = { until: g.turn + S.crisisTurns, of: b.lastFright?.of ?? null };
    makeRoom(g, TEXT.body.log.crisis);
    say(g, TEXT.body.log.crisis, 'bad');
    ev.push({ type: 'crisis' });
  }
}, { order: 30 });

function endCrisis(g, ev) {
  const b = g.body;
  const S = CONFIG.body.strain;
  const of = b.crisis.of;
  b.crisis = null;
  b.crises++;
  g.mood = Math.max(g.mood ?? 0, S.after);
  load(g, 'vapour', S.vapour);
  if (of) deepen(g, of);
  addNightmares(g);
  if (b.crises >= S.indifferentAt && !isIndifferent(g)) b.traumas.push({ key: 'indifferent', since: g.turn });
}

// A dread of a thing, new or a grade deeper (J6): slight, plain, heavy.
export function deepen(g, of) {
  const had = traumaOf(g, 'dread', of);
  if (had) had.grade = Math.min(3, had.grade + 1);
  else g.body.traumas.push({ key: 'dread', of, grade: 1, since: g.turn, facedAt: -Infinity, inSight: 0 });
}
// Nightmares: your next 3 sleeps mend the body but not the mind (J7).
export function addNightmares(g) {
  const had = traumaOf(g, 'nightmares');
  if (had) had.left = CONFIG.body.nightmares;
  else g.body.traumas.push({ key: 'nightmares', left: CONFIG.body.nightmares });
}
// A sleep with nightmares: one fewer to come. Returns whether this one had them.
export function sleepsNightmare(g) {
  const n = traumaOf(g, 'nightmares');
  if (!n) return false;
  n.left--;
  if (n.left <= 0) g.body.traumas.splice(g.body.traumas.indexOf(n), 1);
  return true;
}

// ---- dread and facing it -----------------------------------------------------------------------------

// Is a dreaded thing in your sight now (J6)? An animal of its kind, a fire, the dark where you stand.
export function inSight(g, of) {
  const room = currentRoom(g);
  const [what, kind] = String(of).split(':');
  const vis = sightFrom(g, room);
  const { idx } = terrainGrid(room.t);
  if (what === 'animal') return animalsIn(room).some((a) => a.kind === kind && vis[idx(a.x, a.y)]);
  if (what === 'lord') return !!first('body.lordInSight', g, kind);
  if (what === 'fire') return Object.keys(room.fire ?? {}).some((i) => vis[i]);
  if (what === 'dark') return !roomLight(room, [], g)[idx(g.x, g.y)];
  if (what === 'gas') return Object.values(room.gas ?? {}).some((n) => n > 0);
  if (what === 'water') return !!room.water && room.water.level > 0;
  return false;
}

// The mood stands higher with a dread in sight (J6): how much, for mood.js.
export function dreadStanding(g) {
  return dreads(g).some((d) => inSight(g, d.of)) ? CONFIG.body.mood.dread : 0;
}

// Each turn: a plain dread rolls as its thing comes in sight (lost, barred 20 turns); each dread
// counts the turns in its sight, and fades a grade once you have come through it.
on('turn.you', (g, ev, t) => {
  if (!g.body || t.died) return;
  const D = CONFIG.body.dread;
  for (const d of dreads(g).slice()) {
    const seen = inSight(g, d.of);
    if (seen && !d.seen && d.grade === 2 && takesHold(g, g, D.weight)) d.barredUntil = g.turn + D.barred;
    if (seen) d.inSight++;
    else if (d.seen && d.inSight >= D.faced && !inCrisis(g)) faced(g, d);
    if (!seen) d.inSight = 0;
    d.seen = seen;
  }
}, { order: 31 });

// Come through a dread: a grade less, at most once in 300 turns; from slight, gone.
export function faced(g, d) {
  if (g.turn - d.facedAt < CONFIG.body.dread.fades) return;
  d.facedAt = g.turn;
  d.grade--;
  if (d.grade <= 0) g.body.traumas.splice(g.body.traumas.indexOf(d), 1);
}

// What barred you from a thing now: crisis (what broke you), a plain dread lost, a heavy dread.
// 'animal:<kind>' etc. Returns the dread's grade it bars at, or 0.
export function barredBy(g, of) {
  if (!g.body || !of) return 0;
  if (inCrisis(g) && g.body.crisis.of === of) return 3;
  const d = traumaOf(g, 'dread', of);
  if (!d) return 0;
  if (d.grade >= 3) return 3;
  if (d.grade === 2 && (d.barredUntil ?? -1) > g.turn) return 2;
  return 0;
}

// Can you strike this animal (J5, J6)? Not what broke you, nor what you dread heavily, first.
export function mayStrike(g, a) {
  const of = `animal:${a.kind}`;
  const bar = barredBy(g, of);
  if (!bar) return true;
  // a heavy dread bars only the first blow: once it has turned on you, you may fight back
  if (bar === 3 && !inCrisis(g) && isHostile(a) && (a.sawAt ?? -1) >= g.turn - 1) return true;
  return false;
}

// Your step (the `blocks` hook): in crisis or barred by a dread, no step toward the thing; a heavy
// dread, no step within two squares of it, beside a fire or into the unlit.
on('blocks', (g, room, x, y, who) => {
  if (who !== g || !g.body || room !== currentRoom(g)) return false;
  const near = CONFIG.body.dread.near;
  const d2 = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
  const vis = sightFrom(g, room);
  const { idx, size } = terrainGrid(room.t);
  const all = [...dreads(g).map((d) => d.of), ...(inCrisis(g) && g.body.crisis.of ? [g.body.crisis.of] : [])];
  for (const of of new Set(all)) {
    const bar = barredBy(g, of);
    if (!bar) continue;
    const [what, kind] = of.split(':');
    if (what === 'animal') {
      for (const a of animalsIn(room)) {
        if (a.kind !== kind || !vis[idx(a.x, a.y)]) continue;
        const now = d2(g.x, g.y, a.x, a.y);
        const then = d2(x, y, a.x, a.y);
        if (then < now && (bar < 3 || then <= near || inCrisis(g))) return true;
      }
    } else if (bar >= 3 && what === 'fire') {
      for (const i of Object.keys(room.fire ?? {})) if (d2(x, y, Number(i) % size, Math.floor(Number(i) / size)) <= 1) return true;
    } else if (bar >= 3 && what === 'dark') {
      // out of the light into the unlit; already in the dark, any step that leaves it is free
      const lit = roomLight(room, [], g);
      if (lit[idx(g.x, g.y)] && !lit[idx(x, y)]) return true;
    }
  }
  return false;
});

// ---- what kills and deaths leave ------------------------------------------------------------------------

// A kill: triumphant after a full animal your size or larger (J12); facing a dread of its kind; a
// friendly animal's death in your sight leaves you mourning (J7), the gall 2 heavier once.
on('kill', (g, victim, by, ev) => {
  if (!g.body) return;
  const size = KINDS.creatures[victim.kind]?.size;
  const mine = by === 'g' || by === g;
  if (mine && (size === 'medium' || size === 'large')) g.body.triumph = g.turn + CONFIG.body.triumph;
  const d = traumaOf(g, 'dread', `animal:${victim.kind}`);
  if (mine && d) faced(g, d);
  if (victim.record?.friendly && victim.room === currentRoom(g)) {
    const vis = sightFrom(g, victim.room);
    if (vis[terrainGrid(victim.room.t).idx(victim.x, victim.y)]) mourn(g);
  }
});
// Mourning (J7): 600 turns; the gall takes 2, once; a fright.
export function mourn(g) {
  const had = traumaOf(g, 'mourning');
  if (had) had.until = g.turn + CONFIG.body.mourning;
  else {
    g.body.traumas.push({ key: 'mourning', until: g.turn + CONFIG.body.mourning });
    load(g, 'gall', 2);
  }
  g.body.frights = (g.body.frights ?? 0) + CONFIG.body.mood.friendDies;
}
// A lord's kill or your own of one: triumphant (the lords' part calls it).
export function triumph(g) {
  if (g.body) g.body.triumph = g.turn + CONFIG.body.triumph;
}

// Mourning ends in time (J7).
on('turn.you', (g) => {
  const m = traumaOf(g, 'mourning');
  if (m && m.until <= g.turn) g.body.traumas.splice(g.body.traumas.indexOf(m), 1);
}, { order: 32 });

// A death at a lord's hand leaves nightmares (J7).
on('died', (g) => {
  if (String(g.body?.lastFright?.of ?? '').startsWith('lord:')) addNightmares(g);
}, { order: -5 });

export { SEAT_WORDS };
