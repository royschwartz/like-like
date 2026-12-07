// A lord on the map and its page (part 06 rules 3, 4, 7, 8, 17 to 19, 54, 55).
//
// On the map: its sign, in its colour, across the squares it fills (the view's `span` from its
// anchor); dim the two turns before it appears; flickering the turn before it goes; dead, the lower
// half of its sign in dim white on its lower row. Holding on it says one plain line, "name, doing,
// ground": what it is seen as until its proper name is known, and its feint while it sleeps (the
// Lantern a lantern, the Shell dead) until you see through it (perception 14, or once it has turned
// on you).
//
// Walking into it: roused, you strike it; awake, its page (titled with its name as you know it;
// what it says is his);
// asleep, you touch it (its regard rises 10) and its page, where you may strike it. Dead, nothing.
// The fool gets no page from any lord: he strikes.
//
// The page: questions at a love each, answered once (`ask who it is`, `ask what it wants`); `ask
// what it has` (its goods, each on a page of its own to buy); `ask a secret` (what it knows of the
// other lords of the game: rule 19); `give love`, up to its fill; `strike`. The Guide also buys:
// a thing you carry, or a part of yourself. Prices are love, paid by hand, never shown (rule 17).

import { CONFIG } from '../../config.js';
import { TEXT, isSlot } from '../../text.js';
import { defineOccupant, definePage, defineRun, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { openPage, prose } from '../../core/pages.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { currentRoom } from '../../core/world.js';
import { loseLove, gainLove, statOf, apply, isFool, injuriesOf } from '../body/api.js';
import { gain, canCarry, layDown, removeItem, nameOf as itemName, itemRow, gone } from '../items/api.js';
import { row, lordAt, comingAt, lordById, living, nameOf, callOf, roomOf, here } from './state.js';
import { strikeLord, helplessWhy, sated } from './fight.js';
import { raise, depthNow, wake } from './turn.js';

const C = () => CONFIG.lords;
const T = () => TEXT.lords;
const sayIf = (g, text, kind = 'plain') => (canSay(g, text) ? say(g, text, kind) : null);
const lines = (...texts) => texts.filter((t) => t && !isSlot(t)).map((t) => [prose(t)]);

// ---- on the map ------------------------------------------------------------------------------------

export function viewOf(g, L, { coming = false } = {}) {
  const R = row(L);
  const at = coming ? L.coming : L;
  const glyph = { char: R.char, drawing: `lord-${R.sign}`, color: R.color, span: [...R.squares] };
  if (R.rise && !L.dead) glyph.rise = R.rise;
  if (coming) glyph.dim = true;
  if (L.fading) glyph.flicker = true;
  let anchor = [at.x, at.y];
  if (L.dead) {
    const [w, h] = R.squares;
    Object.assign(glyph, { cut: 'lower', color: 'dim-white', span: [w, 1] });
    anchor = [at.x, at.y + h - 1];
  }
  return { kind: 'lord', id: L.id, key: L.kind, name: nameOf(L), asleep: !!L.asleep, anchor, glyph };
}

// Its middle word (rule 7): what it is doing, or its feint while it sleeps and you have not seen
// through it.
export function doingOf(g, L) {
  const D = T().doing;
  if (L.dead) return D.dead;
  if (L.fading) return D.fading;
  const why = helplessWhy(g, L);
  const through = L.seenThrough || (g.body && (statOf(g, g, 'perception') ?? 10) >= 14);
  if (why === 'asleep') {
    const feint = row(L).feint;
    // the Lantern's feint is only to be a lantern: its line says no more than its name
    if (feint && !through) return D[feint] ?? null;
    return D.asleep;
  }
  if (why === 'eating') return D.eating;
  if (why === 'doused') return D.doused;
  if (why === 'bound') return D.bound;
  if (why === 'held') return D.held;
  if (why === 'bane') return D.quiet;
  if (L.roused) return D.hostile;
  if (row(L).round) return D.waiting;
  return D.awake;
}
export function readoutOf(g, L, room, i) {
  const word = doingOf(g, L);
  return one(`lord.${L.kind}`, readout(`lords.${L.kind}.${word ?? 'still'}`, [nameOf(L), word, groundWord(room, i)]));
}

defineOccupant({
  layer: 'lord',
  order: 10,
  blocks: true,
  at: (g, room, x, y) => lordAt(g, room, x, y),
  all: (g, room) => (g.lords ?? []).filter((L) => !L.coming && L.depth === room.depth && L.room === room.id),
  seen: (g, room, i, vis, shown, rec) => !!rec && (vis[i] || (rec.dead && room.seen[i])),
  view: (g, room, L) => viewOf(g, L),
  readout: (g, room, i, thing) => readoutOf(g, lordById(g, thing.id), room, i),
  bump: (g, room, L, ev) => bump(g, L, ev),
  hostile: (g, room, L) => !L.dead && L.roused && !helplessWhy(g, L),
  meet: (g, room, L) => !L.dead && !L.roused,
});
// Its sign, dim, where it is about to appear (rule 35): drawn on a square in sight where nothing
// stands, and read when held; nothing stands there yet, so it is no occupant (the view's `cell`
// hook, as the body's phantoms are).
on('cell', (g, room, i, cell) => {
  if (cell.thing || cell.state === 'unknown' || !(g.lords ?? []).some((L) => L.coming)) return;
  const size = Math.sqrt(room.t.length);
  const L = comingAt(g, room, i % size, Math.floor(i / size));
  if (L) cell.thing = { layer: 'lordSign', ...viewOf(g, L, { coming: true }) };
});
on('readout', (g, room, i) => {
  if (!(g.lords ?? []).some((L) => L.coming)) return null;
  const size = Math.sqrt(room.t.length);
  const L = comingAt(g, room, i % size, Math.floor(i / size));
  return L ? one(`lord.${L.kind}.sign`, readout(`lords.${L.kind}.sign`, [nameOf(L), groundWord(room, i)])) : null;
});

// You have met a lord once it has been in your sight (the great door names it from then on).
on('saw', (g, room, vis) => {
  for (const L of g.lords ?? []) {
    if (L.met || L.coming || L.depth !== room.depth || L.room !== room.id) continue;
    const { length } = room.t;
    const size = Math.sqrt(length);
    if ([[L.x, L.y]].some(([x, y]) => vis[y * size + x]) || vis[(L.y + row(L).squares[1] - 1) * size + L.x]) L.met = true;
  }
});

// ---- walking into it ---------------------------------------------------------------------------------

function bump(g, L, ev) {
  if (L.dead) return;
  if (L.roused || (g.body && isFool(g))) return strikeLord(g, L, ev);
  if (L.asleep) {
    raise(g, L, C().regard.touched);
    if (L.regard >= depthNow(g, L)) wake(g, L, ev);
  }
  openLord(g, L, ev);
}

export function openLord(g, L, ev) {
  const awake = !L.asleep && !L.roused;
  // awake, it speaks to you first ([WHAT IT SAYS WHEN YOU COME TO IT]); its proper name you learn
  // when it names itself (`ask who it is`), another names it, or it turns on you
  if (awake) L.met = true;
  const said = awake ? T().says.comeTo : T().says.asleep;
  openPage(g, { id: 'lords.lord', lord: L.id, title: nameOf(L), passages: lines(said), color: row(L).color }, ev);
}

const lordOf = (g, e) => lordById(g, e?.lord);
const choice = (label, run, arg) => ({ label, kind: 'action', run, arg });

definePage('lords.lord', {
  fright: 0.2,
  options: (g, e) => {
    const L = lordOf(g, e);
    if (!L || L.dead) return [];
    if (L.asleep || L.roused) return [choice(T().choice.strike, 'lords.strike')];
    const R = row(L);
    const out = [];
    if (!L.asked.who) out.push(choice(T().choice.who, 'lords.ask', 'who'));
    if (!L.asked.wants) out.push(choice(T().choice.wants, 'lords.ask', 'wants'));
    if (!L.noTrade && goodsOf(g, L).length) out.push(choice(T().choice.has, 'lords.ask', 'has'));
    if (!L.noTrade && secretsOf(g, L).length) out.push(choice(T().choice.secret, 'lords.ask', 'secret'));
    if (R.fill && L.fed < R.fill) out.push(choice(T().choice.give, 'lords.give'));
    if (R.round && !L.noTrade) {
      if (sellable(g).length) out.push(choice(T().choice.sell, 'lords.sellPage'));
      out.push(choice(T().choice.sellStat, 'lords.sellStatPage'));
    }
    out.push(choice(T().choice.strike, 'lords.strike'));
    return out;
  },
});

// Love paid by hand (rule 18): it keeps it, mends 1 hp a love, and counts it toward its fill.
// Returns whether you could pay.
function pay(g, L, n, ev) {
  if (g.love < n) {
    say(g, T().log.cannot, 'plain');
    return false;
  }
  loseLove(g, n, 'trade', ev);
  L.took += n;
  L.hp += n;
  L.fed += n;
  sayIf(g, T().log.paid);
  return true;
}

defineRun('lords.strike', (g, e, o, ev) => {
  const L = lordOf(g, e);
  g.event = null;
  if (L) strikeLord(g, L, ev);
});
defineRun('lords.give', (g, e, o, ev) => {
  const L = lordOf(g, e);
  if (!L || !pay(g, L, 1, ev)) return;
  if (sated(g, L, ev)) g.event = null;
});
// A question: a love as you ask; answered, it goes away (decision 675). What it says is his.
defineRun('lords.ask', (g, e, o, ev) => {
  const L = lordOf(g, e);
  if (!L) return;
  const q = o.arg;
  const first = !L.asked[q];
  if (first && !pay(g, L, C().questionCosts, ev)) return;
  L.asked[q] = true;
  if (q === 'who') {
    L.known = true;
    e.title = nameOf(L);
  }
  if (q === 'has') return openPage(g, { id: 'lords.goods', lord: L.id, title: nameOf(L), passages: lines(T().says.offers) }, ev, { parent: e });
  if (q === 'secret') return openPage(g, { id: 'lords.secrets', lord: L.id, title: nameOf(L), passages: [] }, ev, { parent: e });
  e.passages = lines(T().says[q]);
  e.now = 0;
});

// ---- what it has (its record's goods) ---------------------------------------------------------------

// Its goods: [{ key, label, price, thing? }]. The Guide's are things it carries (part 07's, one of
// each) and its touch; the Lantern's a map of its level; the Shell's its mending and its burying.
export function goodsOf(g, L) {
  const G = T().goods;
  if (L.kind === 'impersonalGuide') {
    const out = (L.goods ?? []).map((it, k) => ({ key: `thing${k}`, label: itemName(it), price: priceOf(it), thing: it }));
    out.push({ key: 'unnoticed', label: G.unnoticed, price: C().secret.unnoticed });
    return out;
  }
  if (L.kind === 'awareLantern') return [{ key: 'map', label: G.map, price: 4 }];
  if (L.kind === 'namelessShell') {
    const out = [];
    if (g.items.some((it) => gone(it))) out.push({ key: 'mend', label: G.mend, price: 4 });
    if ((g.body?.traumas ?? []).length) out.push({ key: 'bury', label: G.bury, price: 6 });
    return out;
  }
  return [];
}
// The Guide's prices (part 06's list): rope 5, a battery 6, food 4, cloth 2, a book 8, a larger pack
// 10, a snare 4; any other thing by its size.
const PRICES = { rope: 5, battery: 6, bandage: 2, book: 8, largeBook: 8, largeBackpack: 10, backpack: 10, snare: 4, jawTrap: 4 };
function priceOf(it) {
  if (PRICES[it.key] != null) return PRICES[it.key];
  const r = itemRow(it.key);
  if (r?.book) return PRICES[r.book.body] ?? PRICES.book; // magic's books, by their body
  if (r?.kind === 'food') return 2;
  return { tiny: 1, small: 2, medium: 3, large: 4 }[r?.size] ?? 2;
}

definePage('lords.goods', {
  options: (g, e) => {
    const L = lordOf(g, e);
    return L ? goodsOf(g, L).map((it) => ({ label: it.label, kind: 'item', run: 'lords.good', arg: it.key })) : [];
  },
});
defineRun('lords.good', (g, e, o, ev) => {
  const L = lordOf(g, e);
  const it = L && goodsOf(g, L).find((x) => x.key === o.arg);
  if (!it) return;
  const desc = it.thing ? TEXT.items.slot[it.thing.key] : null;
  openPage(g, { id: 'lords.good', lord: L.id, good: it.key, title: it.label, passages: lines(desc) }, ev, { parent: e });
});
definePage('lords.good', {
  options: (g, e) => [{ label: T().choice.buy, kind: 'action', run: 'lords.buy' }],
});
defineRun('lords.buy', (g, e, o, ev) => {
  const L = lordOf(g, e);
  const it = L && goodsOf(g, L).find((x) => x.key === e.good);
  if (!it || !pay(g, L, it.price, ev)) return;
  if (it.thing) {
    L.goods.splice(L.goods.indexOf(it.thing), 1);
    if (canCarry(g, it.thing.key)) gain(g, { ...it.thing }, TEXT.items.log.take(itemName(it.thing)));
    else layDown(currentRoom(g), { ...it.thing }, g.x, g.y);
  } else if (it.key === 'unnoticed') {
    // its touch: violet's good face; bought again before it fades, poisoned (its record)
    const again = (L.touchUntil ?? -1) > g.turn;
    apply(g, g, { line: again ? 'poisoned' : 'unnoticed', does: 'sets', much: again ? 'heavy' : 'plain', long: { dose: C().unnoticedFor }, source: 'lords.guide' }, { ev });
    L.touchUntil = g.turn + C().unnoticedFor;
  } else if (it.key === 'map') {
    for (const room of g.levels[L.depth].rooms) room.seen.fill(true);
  } else if (it.key === 'mend') {
    const broken = g.items.find((x) => gone(x));
    if (broken) {
      broken.ruin = 0;
      sayIf(g, T().log.mended(itemName(broken)));
    }
  } else if (it.key === 'bury') {
    g.body.traumas.shift();
  }
  e.passages = lines(T().says.pay);
  g.event = e.parentEvent ?? null;
});

// ---- secrets (rule 19) ------------------------------------------------------------------------------

// What it will tell: the weakness of each other lord of the game but its kin, cheapest for the one
// whose colour undoes its own; the Guide also which lords are in the game, how one sleeps, and the
// ways down. Each told once.
export function secretsOf(g, L) {
  const R = row(L);
  const S = C().secret;
  const told = (L.told ??= {});
  const out = [];
  const guide = !!R.round;
  if (guide && !told.lords) out.push({ key: 'lords', label: T().secret.lords, price: S.lords });
  for (const o of g.lords) {
    if (o === L || o.dead || o.kind === R.kin) continue;
    const hated = row(o).color === R.bane;
    if (!told[`weakness:${o.kind}`]) out.push({ key: `weakness:${o.kind}`, label: T().secret.weakness(callOf(o)), price: guide ? S.weakness : hated ? S.hated : S.other, of: o });
    if (guide && row(o).depth != null && !told[`sleep:${o.kind}`]) out.push({ key: `sleep:${o.kind}`, label: T().secret.sleep(callOf(o)), price: S.sleep, of: o });
  }
  if (guide && !told.ways) out.push({ key: 'ways', label: T().secret.ways, price: S.ways });
  return out;
}
definePage('lords.secrets', {
  options: (g, e) => {
    const L = lordOf(g, e);
    return L ? secretsOf(g, L).map((s) => ({ label: s.label, kind: 'action', run: 'lords.tell', arg: s.key })) : [];
  },
});
defineRun('lords.tell', (g, e, o, ev) => {
  const L = lordOf(g, e);
  const s = L && secretsOf(g, L).find((x) => x.key === o.arg);
  if (!s || !pay(g, L, s.price, ev)) return;
  L.told[s.key] = true;
  ((g.sys.lords ??= {}).told ??= {})[s.key] = true;
  if (s.key === 'lords') for (const x of g.lords) x.named = true;
  if (s.of) {
    s.of.named = true;
    // what the Guide sells you of a lord it has sold that lord of you: it sleeps lighter a day
    if (row(L).round) s.of.toldUntil = g.turn + 250;
  }
  if (s.key === 'ways') {
    for (const room of g.level.rooms) room.t.forEach((t, i) => {
      if (t === 'stairs' || t === 'hole') room.seen[i] = true;
    });
  }
  e.passages = lines(T().says.secret);
  e.now = 0;
});

// ---- what the Guide buys (its list) ----------------------------------------------------------------

const sellable = (g) => g.items.filter((it) => it.at !== 'worn' && itemRow(it.key));
definePage('lords.sell', {
  options: (g) => sellable(g).map((it, k) => ({ label: itemName(it), kind: 'item', run: 'lords.sell', arg: g.items.indexOf(it) })),
});
defineRun('lords.sellPage', (g, e, o, ev) => openPage(g, { id: 'lords.sell', lord: e.lord, title: e.title, passages: [] }, ev, { parent: e }));
defineRun('lords.sell', (g, e, o, ev) => {
  const L = lordOf(g, e);
  const it = g.items[o.arg];
  if (!L || !it) return;
  const price = C().buys[itemRow(it.key)?.size] ?? 1;
  removeItem(g, it);
  const { at, inHand, lit, ...rest } = it;
  (L.goods ??= []).push(rest);
  gainLove(g, price, 'raw', ev);
  sayIf(g, T().log.gotPaid, 'good');
  g.event = e.parentEvent ?? null;
});
const STATS = ['strength', 'will', 'speed', 'perception'];
// A stat with nothing left to give is not on the list (review fixes).
definePage('lords.sellStat', {
  options: (g) => STATS.filter((s) => (statOf(g, g, s) ?? 0) > 0).map((s) => ({ label: TEXT.body.condition?.[s] ?? s, kind: 'action', run: 'lords.sellStat', arg: s })),
});
defineRun('lords.sellStatPage', (g, e, o, ev) => openPage(g, { id: 'lords.sellStat', lord: e.lord, title: e.title, passages: lines(T().says.sellSelf) }, ev, { parent: e }));
defineRun('lords.sellStat', (g, e, o, ev) => {
  const L = lordOf(g, e);
  if (!L) return;
  // each sale its own point, for good (review fixes: two sales in one turn were one dose, and paid
  // twice); paid only for a point taken
  const was = statOf(g, g, o.arg) ?? 0;
  if (was <= 0) return;
  L.sold = (L.sold ?? 0) + 1;
  apply(g, g, { line: o.arg, does: 'takes', much: 1, long: 'good', source: `lords.sold.${L.id ?? L.kind}.${L.sold}` }, { ev });
  g.event = null;
  if ((statOf(g, g, o.arg) ?? 0) >= was) return;
  gainLove(g, C().buysStat, 'raw', ev);
  say(g, T().log.poorer, 'plain');
});

// ---- the Guide's goods, set out when the game begins (spec/opus-levels.md 1.1) ---------------------
on('newGame', (g) => {
  for (const L of g.lords ?? []) if (row(L).round) L.goods = (C().guideGoods ?? []).map((it) => ({ ...it }));
}, { order: 51 });

export { injuriesOf, here, living, roomOf };
