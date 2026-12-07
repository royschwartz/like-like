// Doing an act (part 02 rules 17 to 21, 32 to 36): the acts you hold by heart in the star's list,
// each in its colour with its cost; its page (school, god, manner, length, cost, the love you
// would have left or `last`, dim or clear, what it does once clear, the god's share once known, the
// risk word and its doubts), with `> do it`, `> hurry`, `> take care`, an offering, `> let go`.
// A target is tapped, as a throw is aimed. Its time passes while you stay still; a blow or
// becoming afraid breaks it off and nothing is paid. Then the love and the energy are paid, the
// school's second price taken, and the act goes well or slips.
//
// The list opens the act's page rather than doing it at once: the rule that the risk word is on
// the page before the love is spent (rule 3) is kept so, since the screen has no hold on a line of
// the list (Claude's).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { float } from '../../rng.js';
import { KINDS, defineAbility, defineAim, definePage, defineRun, emit } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { currentRoom, noise } from '../../core/world.js';
import { sight } from '../../core/sight.js';
import { openPage, prose } from '../../core/pages.js';
import { removeItem, nameOf as itemName, atOf, sizeOf } from '../items/api.js';
import {
  apply, spend, loseLove, frighten, isSpent, isHelpless, hasCondition, isCold,
} from '../body/api.js';
import { noAir } from '../environment/api.js';
import { animalAt, isMute } from '../animals/api.js';
import { ms, standing } from './state.js';
import { GODS, SCHOOLS } from './acts.js';
import { actRow, actName, knownOf, byHeart, letGo, makeClear } from './know.js';
import { riskOf, offeringsFor, colourOf } from './risk.js';
import { workTurns } from './work.js';
import { WORKS, badFace } from './works.js';
import { spendLuck } from './luck.js';

const M = () => CONFIG.magic;
const T = () => TEXT.magic;
const chebyshev = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

// ---- when an act can be done ----------------------------------------------------------------------

// The smallest thing you carry that OPHIEL may take (rule 35): in a pocket, a pack, a holster, a
// strap or a bag, never in your hands or worn; of one size, the one you came by last. Its index.
const RANK = { tiny: 0, small: 1, medium: 2, large: 3, 'extra large': 4 };
export function ophielTakes(g) {
  let best = -1;
  g.items.forEach((it, k) => {
    const at = atOf(it);
    if (at === 'hand' || at === 'worn') return;
    if (best < 0 || RANK[sizeOf(it.key)] <= RANK[sizeOf(g.items[best].key)]) best = k;
  });
  return best;
}
// Would the god answer now (rule 35)?
export function godAnswers(g, god) {
  if (god === 'ophiel') return ophielTakes(g) >= 0;
  if (god === 'aratron') return (g.body?.belly ?? 1) >= M().share.meal - 1e-9;
  return true;
}
// Can the act's manner be used now (rule 8)? Breath and voice not without air nor while you hold
// your breath; voice not while mute; gaze not blind.
export function mannerFree(g, act) {
  const school = actRow(act)?.school;
  if (school === 'divination') return !(g.body && hasCondition(g, g, 'blind'));
  if (noAir(g) || standing(g, 'longBreath')) return false;
  if (school === 'prayer' && isMute(g)) return false;
  return true;
}
// Can it be done now at all: the love for it, the breath for it, the manner free, the god willing;
// and, once it is clear, something here for it to work on (an ability is offered only when it
// would do something: December 5). A dim act is offered wherever its manner is free: what it works
// on is what you find out.
export function canDo(g, act) {
  const row = actRow(act);
  if (!row || !byHeart(g, act) || (g.love ?? 0) < 1) return false;
  if (g.body && (isSpent(g, g) || isHelpless(g, g))) return false;
  if (!mannerFree(g, act)) return false;
  if (row.god && !godAnswers(g, row.god)) return false;
  if (knownOf(g, act) === 'clear' && !somethingFor(g, act)) return false;
  return true;
}
// Is there anything in reach that a clear act would work on?
function somethingFor(g, act) {
  const row = actRow(act);
  const work = WORKS[act] ?? {};
  if (work.choose) return work.ready ? work.ready(g) : true;
  if (!AIMED.has(row.target)) {
    if (!work.can) return true;
    return !!work.can(g, work.find?.(g, {}) ?? {}, {});
  }
  const room = currentRoom(g);
  const { size } = terrainGrid(room.t);
  const far = row.target === 'sight' || row.target === 'lord';
  // what could be there: an animal or a lord, for the acts aimed at the living
  if (far && !(room.animals?.length) && !(g.lords ?? []).some((l) => l.depth === g.depth && l.room === g.room)) return false;
  const { vis } = sight(g);
  const fits = (x, y) => {
    const t = targetAt(g, act, x, y, {}, vis);
    return !t.none && (!work.can || work.can(g, t, {}));
  };
  // aimed at the living far off: only where one stands
  if (far) {
    const at = [...(room.animals ?? []), ...(g.lords ?? []).filter((l) => l.depth === g.depth && l.room === g.room)];
    return at.some((b) => fits(b.x, b.y));
  }
  for (let y = Math.max(0, g.y - 1); y <= Math.min(size - 1, g.y + 1); y++) {
    for (let x = Math.max(0, g.x - 1); x <= Math.min(size - 1, g.x + 1); x++) if (fits(x, y)) return true;
  }
  return false;
}

// ---- the star's list: an ability for each act (rule 32.1) -------------------------------------------

for (const [k, row] of Object.entries(KINDS.acts)) {
  defineAbility({
    id: `magic.${k}`,
    color: row.color,
    order: 700 + Object.keys(KINDS.acts).indexOf(k),
    row: false,
    offered: (g) => canDo(g, k),
    label: () => `${actName(k)} ${row.love}`,
    run: (g, ev) => openAct(g, k, ev),
  });
}

// ---- an act's page (rule 32.2) --------------------------------------------------------------------

// The love it costs now: its own, 5 for the gift of the wound on a grave thing, 1 less offered
// (never the last 1).
export function loveFor(g, act, { offer = null, grave = false } = {}) {
  const row = actRow(act);
  let n = grave && row.graveLove ? row.graveLove : row.love;
  if (offer != null && n >= 2) n -= 1;
  return n;
}
const lengthOf = (act, how) => {
  const order = M().order;
  const k = order.indexOf(actRow(act).time);
  if (how === 'hurried') return order[Math.max(0, k - 1)];
  if (how === 'care') return order[Math.min(order.length - 1, k + 1)];
  return order[k];
};

function actLines(g, e) {
  const act = e.act;
  const row = actRow(act);
  const W = T().word;
  const cost = loveFor(g, act, { offer: e.offer });
  const left = (g.love ?? 0) - cost;
  const head = [
    T().school[row.school],
    ...(row.god ? [T().god[row.god]] : []),
    T().manner[row.school],
    T().length[row.time],
    W.love(cost),
    W.energy(M().energy[row.time]),
    left <= 0 ? W.last : W.left(left),
  ].join(', ');
  const lines = [[prose(head)]];
  const k = knownOf(g, act) ?? 'dim';
  lines.push([{ text: W[k], song: false, color: row.color }]);
  if (k === 'clear') lines.push([prose(T().does[act])]);
  if (row.god && ms(g).prayed[row.god]) lines.push([prose(T().share[row.god])]);
  const missed = ms(g).missed[act] ?? [];
  if (k !== 'clear' && missed.length) lines.push([prose(missed.join(', '))]);
  const r = riskOf(g, act, {});
  const words = r.doubts.map((d) => d.word);
  lines.push([prose([T().risk[r.word], ...words].join(', '))]);
  if (e.offer != null && g.items[e.offer]) lines.push([prose(`${W.offered}: ${itemName(g.items[e.offer])}`)]);
  return lines;
}

export function openAct(g, act, ev, parent = null) {
  const row = actRow(act);
  // the meaning of the letter: the next dim act looked at in a book is clear at once (rule 3.4)
  if (parent?.id === 'item' && knownOf(g, act) === 'dim' && standing(g, 'meaningOfLetter')) {
    makeClear(g, act);
    delete ms(g).on.meaningOfLetter;
  }
  const e = { id: 'magic.act', act, title: actName(act), color: row.color, offer: null };
  e.passages = actLines(g, e);
  openPage(g, e, ev, { parent });
}
defineRun('magic.actPage', (g, e, o, ev) => openAct(g, o.arg, ev, e));

definePage('magic.act', {
  options: (g, e) => {
    const act = e.act;
    const row = actRow(act);
    const C = T().choice;
    const out = [];
    if (canDo(g, act)) {
      out.push({ label: C.doIt, kind: 'action', run: 'magic.do', arg: null });
      if (row.time !== 'breath') out.push({ label: C.hurry, kind: 'action', run: 'magic.do', arg: 'hurried' });
      if (row.time !== 'night') out.push({ label: C.care, kind: 'action', run: 'magic.do', arg: 'care' });
      if (row.love >= 2) {
        for (const k of offeringsFor(g, colourOf(g, act))) {
          const name = itemName(g.items[k]);
          out.push({ label: e.offer === k ? C.noOffer(name) : C.offer(name), kind: 'action', run: 'magic.offer', arg: k });
        }
      }
    }
    if (byHeart(g, act)) out.push({ label: C.letGo, kind: 'action', run: 'magic.letGo' });
    return out;
  },
});
defineRun('magic.offer', (g, e, o) => {
  e.offer = e.offer === o.arg ? null : o.arg;
  e.passages = actLines(g, e);
  e.now = e.passages.length;
});
defineRun('magic.letGo', (g, e) => {
  if (!letGo(g, e.act)) return;
  say(g, T().log.letGo(actName(e.act)), 'plain');
  e.passages = actLines(g, e);
  e.now = e.passages.length;
});
defineRun('magic.do', (g, e, o, ev) => {
  const act = e.act;
  const offer = e.offer != null && g.items[e.offer] ? g.items[e.offer] : null;
  g.event = null;
  begin(g, act, { how: o.arg, offer }, ev);
});

// ---- beginning: aim, or choose, or go ---------------------------------------------------------------

const AIMED = new Set(['touch', 'sight', 'lord', 'edge', 'bed', 'seed']);

export function begin(g, act, opts, ev) {
  if (!canDo(g, act)) return say(g, T().log.cannot, 'plain');
  const row = actRow(act);
  const work = WORKS[act];
  if (work?.choose) return work.choose(g, opts, ev);
  if (AIMED.has(row.target)) {
    g.aiming = { by: 'magic.cast', act, ...opts };
    say(g, T().log.where, 'plain');
    return;
  }
  perform(g, act, opts, work?.find?.(g, opts) ?? {}, ev);
}

// Aiming: a tap on a square is the target; what is there is the act's to find.
defineAim('magic.cast', {
  path: (g, x, y) => [{ x, y }],
  at: (g, x, y, ev) => {
    const { act, ...opts } = g.aiming;
    g.aiming = null;
    const target = targetAt(g, act, x, y, opts);
    perform(g, act, opts, target, ev);
  },
});

// What a tapped square holds for an act, in reach of it: { x, y, i, room, body, lord, ... }, with
// `none: true` where it holds nothing in reach. Each act's own `find` says what it takes.
export function targetAt(g, act, x, y, opts = {}, seen = null) {
  const row = actRow(act);
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  const i = idx(x, y);
  const t = { x, y, i, room };
  const near = chebyshev(g.x, g.y, x, y) <= 1;
  const vis = seen ?? sight(g).vis;
  const lord = lordAt(g, x, y);
  const animal = animalAt(room, x, y);
  if (row.target === 'touch') {
    if (!near) return { ...t, none: true };
    if (x === g.x && y === g.y) return { ...t, you: true };
    if (animal) return { ...t, body: animal };
    if (lord) return { ...t, body: lord, lord: true };
    return { ...t, none: true };
  }
  if (row.target === 'sight' || row.target === 'lord') {
    if (!vis[i]) return { ...t, none: true };
    if (lord) return { ...t, body: lord, lord: true };
    if (row.target === 'sight' && animal) return { ...t, body: animal };
    return { ...t, none: true };
  }
  // edge, bed, seed: a square beside you (or yours)
  if (!near) return { ...t, none: true };
  return WORKS[act]?.find ? WORKS[act].find(g, opts, t) : t;
}

// A lord standing on (x, y) of your room, or null (g.lords, ARCHITECTURE.md 3.7; a lord may fill
// more than one square: KINDS.lords[kind].squares).
export function lordAt(g, x, y) {
  for (const l of g.lords ?? []) {
    if (!l || l.depth !== g.depth || l.room !== g.room || l.dead || l.hp <= 0) continue;
    const [w, h] = KINDS.lords?.[l.kind]?.squares ?? [1, 1];
    if (x >= l.x && x < l.x + w && y >= l.y && y < l.y + h) return l;
  }
  return null;
}

// ---- doing it ---------------------------------------------------------------------------------------

// The act's time passes; then it is paid and goes well or slips. `target` is what it works on
// ({} for an act on you).
export function perform(g, act, opts, target, ev) {
  const row = actRow(act);
  const name = actName(act);
  const work = WORKS[act] ?? {};
  const how = opts.how ?? null;
  const length = lengthOf(act, how);
  const turns = M().lengths[length];
  // a prayer is said aloud: a soft sound in its room (rule 8)
  if (row.school === 'prayer') noise(g, { room: currentRoom(g), x: g.x, y: g.y, loud: M().prayerLoud }, ev);
  const r = workTurns(g, turns, ev);
  if (r.died) return;
  if (r.broken) {
    makeRoom(g, T().log.broken(name));
    say(g, T().log.broken(name), 'plain');
    return;
  }
  // what it was aimed at may have gone in the time (moved off, out of sight, dead)
  if (target?.body && !stillThere(g, act, target)) target = { ...target, body: null, none: true };
  // found nothing to work on: nothing is paid, the turns are spent; a dim act keeps what did not
  // answer (rule 17)
  if (target?.none || (work.can && !work.can(g, target, opts))) {
    if (knownOf(g, act) !== 'clear') {
      const what = whatIs(g, target);
      const missed = (ms(g).missed[act] ??= []);
      if (what && !missed.includes(what)) missed.push(what);
    }
    makeRoom(g, T().log.nothing(name));
    say(g, T().log.nothing(name), 'plain');
    return;
  }
  const risk = riskOf(g, act, { how, target });
  // the price: love, then energy, then the school's second price (rule 9)
  const grave = work.grave?.(g, target, opts) ?? false;
  const cost = loveFor(g, act, { offer: opts.offer ? 0 : null, grave });
  loseLove(g, Math.min(cost, g.love ?? 0), 'magic', ev);
  if (opts.offer) giveUp(g, opts.offer);
  spend(g, g, M().energy[length], 'magic');
  if (row.god) {
    takeShare(g, row.god, ev);
    ms(g).prayed[row.god] = true;
  }
  if (row.mood) frighten(g, M().mood[row.mood]);
  // done by breath or voice in gas, you take the gas's dose again (rule 8; matter's, the wave B merge)
  if (row.school === 'vital' || row.school === 'prayer') emit('magic.breathed', g, ev);
  // done once, well or slipped, it is clear (rule 13)
  makeClear(g, act);
  let slipped = risk.chance > 0 && float(rngOf(g, 'magic.slip')) < risk.chance;
  // luck turns a slip of your own (rule 22)
  if (slipped && spendLuck(g)) {
    slipped = false;
    if (canSay(g, T().log.luck)) say(g, T().log.luck, 'good');
  }
  const line = slipped ? T().log.slips(name) : T().log.well(name);
  makeRoom(g, line);
  say(g, line, slipped ? 'bad' : 'good');
  if (slipped) {
    if (work.slip) work.slip(g, target, opts, ev);
    else badFace(g, g, colourOf(g, act), 'slight', ev);
  } else work.does?.(g, target, opts, ev);
  emit('magic.done', g, { act, target, slipped }, ev);
}

// Is an aimed-at body still where the act can reach it, after the act's time?
function stillThere(g, act, t) {
  const b = t.body;
  if (b.hp != null && b.hp <= 0) return false;
  if (b.depth != null && b.depth !== g.depth) return false;
  if (b.room != null && b.room !== g.room) return false;
  const row = actRow(act);
  if (row.target === 'touch' || row.target === 'ill' || row.target === 'seed') return chebyshev(g.x, g.y, b.x, b.y) <= 1;
  const { room, vis } = sight(g);
  return !!vis[terrainGrid(room.t).idx(b.x, b.y)];
}

// What a target was, as a word for a dim act's page: an animal's name, the ground's.
function whatIs(g, t) {
  if (!t) return null;
  if (t.lord) return TEXT.lords?.name?.[t.body.kind] ?? null;
  if (t.body) return TEXT.animals.name?.[t.body.kind] ?? null;
  return t.room?.t?.[t.i] ?? null;
}

// An offering is destroyed (rule 20): a vessel gives one dose of what it holds, any other thing goes.
function giveUp(g, it) {
  if (it.liquid?.doses > 1) {
    it.liquid.doses -= 1;
    return;
  }
  if (it.liquid) {
    delete it.liquid;
    return;
  }
  removeItem(g, it);
}

// A god takes its share (rule 35), whether it answers well or the prayer slips.
export function takeShare(g, god, ev) {
  const G = GODS[god];
  if (G.share === 'thing') {
    const k = ophielTakes(g);
    if (k >= 0) removeItem(g, g.items[k]);
  } else if (G.share === 'warmth') {
    apply(g, g, { line: 'cold', does: 'adds', long: { dose: M().share.cold }, source: 'magic.phul' }, { ev });
  } else if (G.share === 'food') {
    apply(g, g, { line: 'belly', does: 'takes', much: M().share.meal }, { ev });
  }
  const line = T().log.share(T().god[god]);
  if (canSay(g, line)) say(g, line, 'plain');
}

export { SCHOOLS, isCold };
