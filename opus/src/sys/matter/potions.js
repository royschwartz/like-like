// Potions (part 04 rules 13 to 23): what is in a vessel. The vessels are the items' (vessels.js:
// `liquid: { what, color, doses }`); this part says what an essence in one is and does.
//
// An essence in a vessel is written in its `what`, so that two of the same pour together and two
// different ones mix (the items ask `items.mix`): `essence:<colour>:<strength>` (lunaria's adds
// `:full` or `:new`), or a mixture, `mix:<colour>.<strength>*<n>|...`, its parts in proportion. A
// stone steeped in it (one, never used up but the tear stone) and a special thing added (one, used
// up with the vessel-full) are the vessel's own (`it.stone`, `it.special`), and ride on its liquid
// (`liquid.stone`, `liquid.special`) when it is thrown or poured.
//
// Used: drunk (a dose; a mixture whole), splashed (a glass vessel thrown breaks on what it hits,
// every dose on it; missed, a puddle), a coat on a blade (the items'), poured on the ground (a
// puddle for 100 turns, the first body to step in it takes it; the place column of rule 1 acts on
// the square) or into water (it taints the pool 200 turns; running water 50; whatever is in it takes
// its weight on entering and every 20 turns), let out as gas (gas.js). Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, on, emit } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom, setTerrain } from '../../core/world.js';
import { isVessel, layDown, everything, addStateWords, itemRow } from '../items/api.js';
import { animalAt } from '../animals/api.js';
import { ignite, quench, isBurning, fuelAt, waterAt, setLevel, isWet } from '../environment/api.js';
import { RAISE, LOWER, undoes, stronger, weaker } from './colours.js';
import { mr, idx, ms } from './state.js';
import { dose, facesNow } from './dose.js';
import { learn } from './record.js';
import { doseStocks } from './small.js';

const C = () => CONFIG.matter;
const T = () => TEXT.matter;

// ---- what a liquid is ---------------------------------------------------------------------------------

// The essences in a liquid: [{ color, strength, lun, n }] with n its share of the doses, or [] for
// water and anything else.
export function partsOf(liquid) {
  const w = liquid?.what ?? '';
  if (w.startsWith('essence:')) {
    const [, color, strength, lun] = w.split(':');
    return [{ color, strength, lun: lun ?? null, n: 1 }];
  }
  if (w.startsWith('mix:')) {
    return w.slice(4).split('|').map((p) => {
      const [cs, n] = p.split('*');
      const [color, strength, lun] = cs.split('.');
      return { color, strength, lun: lun || null, n: Number(n) };
    });
  }
  return [];
}
export const isEssence = (liquid) => partsOf(liquid).length > 0;
const key = (p) => `${p.color}.${p.strength}${p.lun ? `.${p.lun}` : ''}`;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// A liquid of these parts (proportions) and doses.
export function liquidOf(parts, doses, gas = false) {
  const live = parts.filter((p) => p.n > 0);
  if (!live.length || doses <= 0) return { what: 'nothing', color: null, doses: 0 };
  const g0 = live.reduce((a, p) => gcd(a, p.n), 0) || 1;
  const sorted = live.map((p) => ({ ...p, n: p.n / g0 })).sort((a, b) => key(a).localeCompare(key(b)));
  const what = sorted.length === 1
    ? `essence:${sorted[0].color}:${sorted[0].strength}${sorted[0].lun ? `:${sorted[0].lun}` : ''}`
    : `mix:${sorted.map((p) => `${key(p)}*${p.n}`).join('|')}`;
  const main = sorted.slice().sort((a, b) => b.n - a.n)[0];
  return { what, color: main.color, doses, ...(gas && { gas: true }) };
}
export const essenceLiquid = (color, strength, doses = 1, gas = false, lun = null) => liquidOf([{ color, strength, lun, n: 1 }], doses, gas);

// The doses of each part, whole numbers that add up to the liquid's doses.
export function dosesOf(liquid) {
  const parts = partsOf(liquid);
  const total = parts.reduce((a, p) => a + p.n, 0);
  let left = liquid?.doses ?? 0;
  return parts.map((p, k) => {
    const n = k === parts.length - 1 ? left : Math.round(((liquid?.doses ?? 0) * p.n) / total);
    left -= n;
    return { ...p, n };
  });
}

// ---- mixing (rule 14) ------------------------------------------------------------------------------------

// Two liquids poured together: both act; a dose and its bane destroy each other, one for one;
// lunaria turns a colour into its sibling and is used up. Water thins (rule 17): each dose a step
// weaker, a slight one lost. Returns the liquid, and says what it learns.
// `quiet`: worked out only (the result of the union, part 02), nothing said or learned.
export function mix(g, a, b, ev = [], { quiet = false } = {}) {
  const pa = dosesOf(a);
  const pb = dosesOf(b);
  const water = (l) => !isEssence(l) && l?.what !== 'nothing';
  if (water(a) || water(b)) {
    const ess = water(a) ? pb : pa;
    const total = (a.doses ?? 0) + (b.doses ?? 0);
    const thinned = ess.map((p) => ({ ...p, strength: weaker(p.strength) })).filter((p) => p.strength);
    if (!thinned.length) return { what: water(a) ? a.what : b.what, color: water(a) ? a.color : b.color, doses: total };
    return liquidOf(thinned.map((p) => ({ ...p, n: p.n || 1 })), total);
  }
  let all = [...pa, ...pb].map((p) => ({ ...p }));
  // lunaria first: each dose of it turns a dose of a sibling colour, and is gone
  for (const l of all.filter((p) => p.lun)) {
    while (l.n > 0) {
      const t = all.find((p) => !p.lun && p.n > 0 && (l.lun === 'full' ? RAISE[p.color] : LOWER[p.color]));
      if (!t) break;
      t.n--;
      l.n--;
      all.push({ color: l.lun === 'full' ? RAISE[t.color] : LOWER[t.color], strength: t.strength, lun: null, n: 1 });
    }
  }
  // banes destroy each other, one dose for one dose
  for (const p of all) {
    for (const q of all) {
      if (p === q || p.lun || q.lun || !undoes(p.color, q.color)) continue;
      const k = Math.min(p.n, q.n);
      if (!k) continue;
      p.n -= k;
      q.n -= k;
      if (quiet) continue;
      learn(g, 'colour', p.color, 'bane', q.color, ev);
      learn(g, 'colour', q.color, 'bane', p.color, ev);
      if (canSay(g, T().log.quenched)) say(g, T().log.quenched, 'plain');
    }
  }
  // like with like
  const merged = {};
  for (const p of all) if (p.n > 0) (merged[key(p)] ??= { ...p, n: 0 }).n += p.n;
  const parts = Object.values(merged);
  const doses = parts.reduce((s, p) => s + p.n, 0);
  return liquidOf(parts, doses, !!(a.gas || b.gas));
}
on('items.mix', (g, was, added, ev) => (isEssence(was) || isEssence(added) ? mix(g, was, added, ev) : null));

// ---- the vessel's own stone and special thing -----------------------------------------------------

const vesselNow = (g) => (g.event?.id === 'item' ? g.items[g.event.item] : null);
// The strength a dose works at, from this vessel: a star drop a step stronger (rule 16); a stone
// steeped in its own colour, like to like, a step stronger (rule 15).
function strengthFrom(p, stone, special) {
  let s = p.strength;
  if (special === 'starDrop') s = stronger(s);
  if (stone && KINDS.materials[stone]?.color === p.color) s = stronger(s);
  return s;
}

// The parts of a liquid as doses to give: [{ color, strength, n }].
export function givesOf(liquid, n = null) {
  const out = [];
  for (const p of dosesOf(n == null ? liquid : { ...liquid, doses: n })) {
    if (p.lun || p.n <= 0) continue;
    out.push({ color: p.color, strength: strengthFrom(p, liquid.stone, liquid.special), n: p.n });
  }
  return out;
}

// Give what a liquid holds to a body, by its stone's manner (rule 15): late, it waits 40 turns;
// drawn (the magnetic stone), it takes its colour out; otherwise each dose as itself.
export function give(g, who, liquid, ev = [], n = null) {
  const stone = liquid.stone ?? null;
  const out = [];
  for (const p of givesOf(liquid, n)) {
    if (stone === 'magneticStone') {
      draw(g, who, p.color);
      continue;
    }
    if (stone === 'moonStone') {
      ms(g).pending.push({ at: g.turn + C().stones.lateTurns, who: who === g ? 'g' : who.id, color: p.color, strength: p.strength, n: p.n });
      continue;
    }
    for (let k = 0; k < p.n; k++) out.push(dose(g, who, { color: p.color, strength: p.strength, stone, fixed: liquid.special === 'salt' }, ev));
  }
  if (stone && stone !== 'pebble' && who === g) learn(g, 'thing', stone, 'manner', stone, ev);
  if (liquid.special && who === g) learn(g, 'thing', liquid.special, 'manner', liquid.special, ev);
  return out;
}
// The magnetic stone: the dose at work of that colour ends, and the seat loses its weight.
function draw(g, who, color) {
  for (const f of facesNow(g, who)) if (f.color === color) f.until = g.turn;
}
// Late doses come due.
on('turn.you', (g, ev) => {
  const M = ms(g);
  if (!M.pending.length) return;
  for (const p of M.pending.slice()) {
    if (p.at > g.turn || p.want) continue;
    M.pending.splice(M.pending.indexOf(p), 1);
    const who = p.who === 'g' ? g : g.level?.rooms.flatMap((r) => r.animals ?? []).find((a) => a.id === p.who);
    if (!who) continue;
    for (let k = 0; k < (p.n ?? 1); k++) dose(g, who, { color: p.color, strength: p.strength }, ev);
  }
}, { order: 22 });

// A vessel's stone and special thing ride on its liquid; an empty vessel loses its special thing
// and its liquid; the tear stone weeps (rule 15).
on('afterAct', (g) => {
  for (const it of everything(g)) {
    if (!isVessel(it.key)) continue;
    if (it.liquid && !(it.liquid.doses > 0)) it.liquid = null;
    if (!it.liquid) delete it.special;
    if (it.liquid) {
      if (it.stone) it.liquid.stone = it.stone;
      else delete it.liquid.stone;
      if (it.special) it.liquid.special = it.special;
      else delete it.liquid.special;
    }
  }
});
on('turn.you', (g, ev) => {
  for (const it of everything(g)) {
    if (it.stone !== 'tearStone' || !it.liquid?.doses || !isEssence(it.liquid)) continue;
    it.wept ??= 0;
    it.weptAt ??= g.turn;
    const cap = itemRow(it.key)?.doses ?? 0;
    if (g.turn - it.weptAt < C().stones.weepEvery) continue;
    it.weptAt = g.turn;
    if (it.liquid.doses < cap) {
      it.liquid.doses++;
      it.wept++;
      if (canSay(g, T().log.weeps(TEXT.items.thing[it.key]))) say(g, T().log.weeps(TEXT.items.thing[it.key]), 'plain');
    }
    if (it.wept >= C().stones.weeps) it.stone = 'pebble';
  }
}, { order: 23 });
addStateWords((it) => (isVessel(it.key) && it.stone ? T().state.steeped(TEXT.items.thing[it.stone] ?? it.stone) : null));
addStateWords((it) => (isVessel(it.key) && it.special && it.liquid ? T().state.added(TEXT.items.thing[it.special] ?? it.special) : null));

// ---- drunk (rule 19) ----------------------------------------------------------------------------------

on('items.drink', (g, d, ev) => {
  if (!isEssence(d)) return;
  const it = vesselNow(g);
  let liquid = { ...d, stone: it?.stone ?? null, special: it?.special ?? null };
  // a mixture is taken whole
  if (d.what.startsWith('mix:') && it?.liquid?.doses) {
    liquid = { ...liquid, doses: d.doses + it.liquid.doses };
    it.liquid = null;
  }
  give(g, g, liquid, ev);
});

// ---- splashed (rule 19), and thrown with the fire stone (rule 15) ------------------------------------

on('items.splash', (g, { room, x, y, animal, liquid, coat }, ev) => {
  if (!isEssence(liquid)) return;
  const stone = liquid.stone ?? null;
  const targets = [];
  if (stone === 'fireStone' && !coat) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const a = animalAt(room, x + dx, y + dy);
        if (a) targets.push(a);
        if (room === currentRoom(g) && g.x === x + dx && g.y === y + dy && stone !== 'guardianStone') targets.push(g);
      }
    }
  } else if (animal) targets.push(animal);
  for (const who of targets) {
    const faces = give(g, who, liquid, ev);
    // the face it shows is learned (rule 36): the middle word of its line
    if (who !== g) for (const f of faces) if (f.face === 'good' || f.face === 'bad') learn(g, 'colour', f.color, f.face === 'good' ? 'measure' : 'excess', f.key ?? f.color, ev);
  }
  if (!targets.length && !coat) pour(g, room, x, y, liquid, ev);
  // the stone lies where the vessel broke (rule 15)
  if (stone && !coat) layDown(room, { key: stone }, x, y);
});

// ---- poured: puddles, water, and what a colour does to a place (rules 1, 22, 23) -----------------------

on('items.pour', (g, { room, x, y, liquid }, ev) => {
  if (isEssence(liquid)) pour(g, room, x, y, liquid, ev);
});

export function pour(g, room, x, y, liquid, ev = []) {
  const i = idx(x, y);
  const M = mr(room);
  const level = g.levels?.[room.depth];
  for (const p of givesOf(liquid)) {
    if (waterAt(room, i) !== 'dry') {
      // the dark stone: poured into water, it goes up as gas over the room, a dose for a dose
      if (liquid.stone === 'darkStone') {
        emit('matter.gasUp', g, room, x, y, p, ev);
        continue;
      }
      const running = room.t[i] === 'runningWater';
      const W = C().pool;
      const turns = (running ? W.running : W.turns) * (p.color === 'deep-blue' ? 3 : 1);
      M.water = { color: p.color, strength: p.strength, until: (level?.clock ?? 0) + turns, fixed: liquid.special === 'salt' };
    } else {
      M.puddles = M.puddles.filter((q) => q.x !== x || q.y !== y);
      M.puddles.push({ x, y, color: p.color, strength: p.strength, until: (level?.clock ?? 0) + C().puddleTurns, n: p.n });
    }
    placeDoes(g, room, x, y, p.color, ev);
    doseStocks(g, room, i, p.color, ev);
    learn(g, 'colour', p.color, 'place', p.color, ev);
  }
}

// What a colour does to the square it is poured on (rule 1's place column; the environment's water,
// fire and grounds). The rest of the column is left to its owners: see NOTES.
export function placeDoes(g, room, x, y, color, ev = []) {
  const i = idx(x, y);
  const M = mr(room);
  const level = g.levels?.[room.depth];
  switch (color) {
    case 'red':
      if (fuelAt(room, i)) ignite(g, room, i, ev);
      break;
    case 'white':
      if (isBurning(room, i)) quench(g, room, i);
      break;
    case 'light-yellow':
      if (isWet(room, i) && room.water) setLevel(g, room, Math.max(0, (room.water.level ?? 0) - 1), ev);
      for (const p of M.plants) if (p.x === x && p.y === y && !p.dugAt) p.dugAt = level?.clock ?? 0;
      break;
    case 'deep-green':
      // fertile: bare dirt grows grass in 20 turns; a picked plant is whole again
      for (const p of M.plants) if (p.x === x && p.y === y) delete p.pickedAt;
      if (room.t[i] === 'floor' && room.style !== 'tiled') (M.greening ??= {})[i] = (level?.clock ?? 0) + C().place.fertile;
      break;
    case 'flesh':
      M.scent = (level?.clock ?? 0) + C().place.scent;
      break;
    default:
  }
}
// Bare dirt made fertile grows grass in its time.
on('turn.world', (g) => {
  for (const room of g.level?.rooms ?? []) {
    const gr = room.sys?.matter?.greening;
    if (!gr) continue;
    for (const [i, at] of Object.entries(gr)) {
      if (g.level.clock < at) continue;
      delete gr[i];
      if (room.t[i] === 'floor') {
        setTerrain(room, Number(i), 'grass');
        room.grassAt ??= {};
        room.grassAt[i] = null;
      }
    }
  }
});

// The first body to step in a puddle takes it (rule 23); puddles dry in their time.
export function stepIn(g, room, who, x, y, ev) {
  const M = room.sys?.matter;
  if (!M?.puddles?.length) return;
  const q = M.puddles.find((p) => p.x === x && p.y === y);
  if (!q) return;
  M.puddles.splice(M.puddles.indexOf(q), 1);
  for (let k = 0; k < (q.n ?? 1); k++) dose(g, who, { color: q.color, strength: q.strength }, ev);
}
on('stepped', (g, room, x, y, ev) => stepIn(g, room, g, x, y, ev));
on('turn.world', (g, ev, t) => {
  if (!t.beat) return;
  for (const room of g.level?.rooms ?? []) {
    const M = room.sys?.matter;
    if (!M) continue;
    M.puddles = (M.puddles ?? []).filter((p) => p.until > g.level.clock);
    if (M.water && M.water.until <= g.level.clock) M.water = null;
    for (const a of room.animals ?? []) if ((M.puddles ?? []).some((p) => p.x === a.x && p.y === a.y)) stepIn(g, room, a, a.x, a.y, ev);
  }
});

