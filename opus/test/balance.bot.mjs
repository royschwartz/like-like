// The balance bot (the polish round, December 7): a player that plays the real game through act()
// alone, from the chamber to the computer, so the game's pressures can be measured over many seeds.
// Not a test file itself: test/balance.test.mjs runs it (skipped unless BALANCE is set), and the
// scratchpad's scripts run it over hundreds of seeds.
//
// What it knows: the dungeon is made by hand and is the same every game, so the bot knows the level
// it is on as a player who has played it before would: where things lie, where the ways down are,
// what sleeps where. It reads the state to decide; every move it makes is an action, as a tap or a
// key is (move, travel, context, ability, menu, choose, back, wait, next). It never writes to the
// game.
//
// What it does, in order, each action: answer the page or menu that is open; fight what is against
// it beside it, or flee by the odds; eat when hungry (what it carries, else a fresh carcass); sleep
// in a bed of the level when tired (and, careful, when hurt); rest when hurt and nothing is against
// it; then the nearest of: a thing worth taking, a chest or closet, a crystal to break for love, an
// animal worth killing, a room not yet seen; then the way down. On the lords' levels it equips each
// lord's bane and goes for it, the door and the computer.
//
// `careful`: rests to the top before going on, sleeps whenever a bed and tiredness allow, fights
// only by wide odds and flees sooner, explores every room before going down. Otherwise reckless:
// rests only when low, fights by plain odds, goes down once nothing is near.

import { newGame, act, currentRoom } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { KINDS, on, first } from '../src/core/hooks.js';
import { terrainMasks, terrainKind, DIRS, STEP, OPP, canPass } from '../src/core/world.js';
import { eventOptions } from '../src/core/pages.js';
import { abilityIds } from '../src/core/abilities.js';
import { isStep, NEIGHBOURS } from '../src/path.js';
import { terrainGrid } from '../src/grid.js';
import { animalsIn, isHostile, maxHpOf, hitChance } from '../src/sys/animals/api.js';
import { lordAt, isHelpless as lordHelpless } from '../src/sys/lords/api.js';
import { coverOf, playerDamage, weaknessOf, topHp, energyOf, injuriesOf, topEnergy as topEnergyFn, tendings } from '../src/sys/body/api.js';
import { TEXT } from '../src/text.js';
import { placeFor } from '../src/sys/items/api.js';

const S = 7;
const idx = (x, y) => y * S + x;
const xy = (i) => [i % S, Math.floor(i / S)];
const K = (t) => terrainKind(t) ?? {};
const ITEMS = () => KINDS.items;
const rowOf = (key) => KINDS.items[key] ?? null;
const creature = (a) => KINDS.creatures[a.kind] ?? {};

// ---- the record every game keeps ----------------------------------------------------------------

let REC = null; // the game being recorded (one at a time in a process)
let hooked = false;
function hook() {
  if (hooked) return;
  hooked = true;
  on('kill', (g, victim, by) => {
    if (!REC || REC.g !== g) return;
    const lv = REC.level(g.depth);
    if (by === g || by === 'g') {
      lv.kills++;
      REC.kills.push({ depth: g.depth, kind: victim.kind, turn: g.turn });
    }
  });
  // before the body's own handler lifts what was on you
  on('died', (g, ev) => {
    if (!REC || REC.g !== g) return;
    REC.dying = { cause: causeOf(g, ev), depth: g.depth, turn: g.turn, love: g.love, weak: weakParts(g), belly: g.body?.belly ?? null };
  }, { order: -100 });
}

// What killed you, as near as the state and the turn's events say.
// Where your weakness comes from (part 08 B6): each source's share.
function weakParts(g) {
  const W = CONFIG.body.weakness;
  const b = g.body ?? {};
  const out = {};
  const put = (k, v) => {
    if (v) out[k] = (out[k] ?? 0) + v;
  };
  put('vigour', W.vigour * Math.max(0, -(b.vigour ?? 0)));
  for (const inj of Object.values(injuriesOf(g, g) ?? {})) put('injuries', Math.max(0, (CONFIG.body.injury.weakness[inj.grade] ?? 0) - (inj.tended?.bandaged || inj.tended?.set ? CONFIG.body.injury.tended : 0)));
  put('pale', Math.min(CONFIG.body.blood.most, b.pale ?? 0));
  const sick = b.sick ?? {};
  for (const [k, v] of Object.entries(sick)) {
    const w = k === 'surfeit' ? (v.stage === 'shown' ? 1 : 0) : k === 'woundFever' ? 2 : k === 'ague' ? (v.stage === 'bout' ? 2 + (v.grade ?? 0) : 0) : ['flux', 'cough'].includes(k) ? 1 : k === 'worms' ? (v.stage === 'shown' ? 1 : 0) : 0;
    put(`sick:${k}`, w);
  }
  const total = weaknessOf(g, g);
  const known = Object.values(out).reduce((n, v) => n + v, 0);
  put('rest', total - known);
  out.total = total;
  return out;
}

function causeOf(g, ev) {
  const b = g.body ?? {};
  if (b.collapsed || weaknessOf(g, g) >= CONFIG.body.weakness.exhausted) return 'exhaustion';
  if (b.out?.why === 'fainted') return 'bleeding';
  const hits = (ev ?? []).filter((e) => e.type === 'attack' && e.by !== 'player' && e.hit);
  const last = hits[hits.length - 1];
  if (last) return (g.lords ?? []).some((L) => L.id === last.by) ? `lord:${(g.lords.find((L) => L.id === last.by) ?? {}).kind}` : `animal:${last.by}`;
  const c = b.conditions ?? {};
  if (c.burning) return 'fire';
  if (c.choking) return 'air';
  const lines = g.log.slice(-4).map((l) => l.text).join(' | ');
  if (/little king/.test(lines)) return 'animal:littleKing';
  if (b.out?.why === 'knockedOut') return 'knocked out';
  if (b.out?.why === 'asleep') return 'asleep';
  const room = currentRoom(g);
  if (room && animalsIn(room).some((a) => a.kind === 'littleKing' && !a.asleep)) return 'animal:littleKing';
  if (/burn|fire|flame/.test(lines)) return 'fire';
  if (/drown|breath/.test(lines)) return 'water';
  const t = room?.t[idx(g.x, g.y)];
  if (K(t).env?.water) return `water:${t}`;
  return `other:${room?.kind}:${Object.keys(c).join(',')}`;
}

function newRecord(g, seed, careful) {
  const levels = {};
  const rec = {
    g, seed, careful, outcome: null, deaths: [], kills: [], eats: [], wakePrices: [], sleeps: 0,
    maxDepth: 0, turns: 0, actions: 0, pagesForced: 0, stuckAt: null, crowns: 0, lordsKilled: [],
    level(d) {
      return (levels[d] ??= { depth: d, firstTurn: null, loveIn: null, bellyIn: null, hpIn: null, vigourIn: null, turns: 0, deaths: 0, kills: 0, meals: 0, readyMeals: 0, weakness: 0, injuries: 0, arrivals: 0 });
    },
    levels,
  };
  return rec;
}

// ---- acting ----------------------------------------------------------------------------------------
// Every action goes through act(); the events it brings back say who struck you, and that animal
// counts as against you for a while, whatever its stance.
let CUR = null;
function A(g, a) {
  const ev = act(g, a);
  if (CUR?.debugAct) CUR.debugAct(a, ev);
  if (CUR && CUR.g === g) {
    for (const e of ev ?? []) {
      if (e.type !== 'attack' || e.by === 'player' || typeof e.by !== 'string') continue;
      CUR.struck = g.turn;
      const room = currentRoom(g);
      for (const an of animalsIn(room)) {
        if (an.kind === e.by && Math.max(Math.abs(an.x - g.x), Math.abs(an.y - g.y)) <= 2) CUR.attackers.set(an.id, g.turn);
      }
    }
  }
  return ev;
}
const against = (B, a) => isHostile(a) || (B.attackers.get(a.id) ?? -999) > B.g.turn - 30;

// ---- reading the state ---------------------------------------------------------------------------

const isFriendly = (a) => !!a.friendly || !!a.sys?.animals?.friend;
const hungry = (g) => (g.body?.belly ?? 1) < CONFIG.body.belly.hungry;
const bellyOf = (g) => g.body?.belly ?? 1;
const tiredNow = (g) => g.turn - g.wokeAt >= CONFIG.body.sleep.tiredAfter;
const inHand = (g) => g.items.find((it) => it.at === 'hand' || it.inHand) ?? null;
const isFood = (key) => !!rowOf(key)?.food;
const isReady = (key) => !!rowOf(key)?.food?.ready;
const blowPer = (key) => rowOf(key)?.blow?.per ?? 0;
const isMagic = (key) => !!rowOf(key)?.magic;
const isWeaponKey = (key) => rowOf(key)?.kind === 'weapon';
const holds = (g, key) => g.items.some((it) => it.key === key);

// What is worth taking: weapons better than what you hold (or magic), what you wear, food, rope,
// bandages and keys. The rest is left (a pocket is small).
const KEEP = new Set(['rope', 'bandage', 'rag', 'key', 'steelKey', 'kitchenKey', 'battery']);
function wanted(g, key) {
  const row = rowOf(key);
  if (!row) return false;
  if (isMagic(key)) return true;
  if (isFood(key)) return !row.food.catches; // not the red grass's fire
  if (row.kind === 'clothing' || row.kind === 'armor') return !holds(g, key);
  if (row.on === 'back' || row.gives) return !holds(g, key);
  if (isWeaponKey(key)) {
    if (key === 'arrows' || key === 'bow' || key === 'sling' || key === 'torch') return false;
    const best = Math.max(0, ...g.items.filter((it) => isWeaponKey(it.key) && !isMagic(it.key)).map((it) => blowPer(it.key)));
    return blowPer(key) > best;
  }
  if (key === 'rope') return !holds(g, 'rope') && ['strap', 'pack', 'bag'].includes(placeFor(g, 'rope'));
  if (KEEP.has(key) || /Key$/.test(key)) return true;
  return false;
}

// The best weapon you carry against an animal: by its blow.
function bestWeapon(g, against = null) {
  let best = null;
  for (const [i, it] of g.items.entries()) {
    if (!isWeaponKey(it.key) || it.key === 'torch' || it.key === 'bow' || it.key === 'arrows' || it.key === 'sling') continue;
    if ((it.ruin ?? 0) >= 3) continue;
    let v = blowPer(it.key);
    const m = rowOf(it.key)?.magic;
    if (against && m) v *= m.color === against.bane ? 2 : (against.resists ?? []).includes(m.color) ? 0.5 : 1;
    if (against && !m) v = 0;
    if (!best || v > best.v) best = { i, it, v };
  }
  return best;
}

// ---- the planner ---------------------------------------------------------------------------------

// What a square costs to enter, or Infinity: by its ground, fire on it, and whether something
// stands there. Passages are handled by the walk itself.
function squareCost(g, room, i, { avoid = true } = {}) {
  const t = room.t[i];
  const k = K(t);
  if (!k.walk || k.bump) return Infinity;
  if (room.fire?.[i]) return Infinity;
  const w = k.env?.water;
  let c = 1;
  if (w) {
    if (w.kind === 'burning') return Infinity;
    if (w.depth === 'deep') c = w.kind === 'hot' ? Infinity : 30;
    else c = { plain: 2, foul: 5, hot: 12, strong: 6, black: 3, cold: 5 }[w.kind] ?? 3;
  }
  if (k.env?.thorny) c += k.env.bramble ? 10 : 8;
  if (k.env?.hot || k.env?.embers) c += 12;
  if (t === 'shards' || t === 'web' || t === 'mud' || t === 'sand' || t === 'rubble') c += 1;
  const gas = room.gas ? Object.values(room.gas).reduce((n, v) => n + v, 0) : 0;
  if (gas >= 4) c += 3;
  if ((CUR?.harmful.get(`${g.depth}.${room.id}`) ?? -1) > g.turn) c += 6;
  if (avoid) {
    const [x, y] = xy(i);
    for (const a of animalsIn(room)) {
      if (a.sys?.animals?.below) continue;
      if (a.x === x && a.y === y) return Infinity;
      const row = creature(a);
      if (!row.blow?.much || isFriendly(a)) continue;
      const d = Math.max(Math.abs(a.x - x), Math.abs(a.y - y));
      if (d <= 1) c += a.asleep ? (CUR?.careful ? 3 : 1) : CUR?.careful ? 8 : 3;
      // one you would not beat: give it room (its pack counted with it)
      if (CUR && d <= 2 && deadly(CUR, a)) c += CUR.careful ? 25 : 8;
    }
    if (lordAt(g, room, x, y)) return Infinity;
  }
  return c;
}

// The gap of a room on a side, and where you come in through it.
const GAP = { n: [3, 0], e: [6, 3], s: [3, 6], w: [0, 3] };
const ARRIVE = { n: [3, 1], e: [5, 3], s: [3, 5], w: [1, 3] };

// Can you go through the passage on this side now, and at what cost? Bump gaps open with a page.
function gapCost(g, room, d) {
  const nb = room.nb?.[d];
  if (nb == null) return Infinity;
  const [gx, gy] = GAP[d];
  const t = room.t[idx(gx, gy)];
  const pass = room.pass?.[d];
  const k = K(t);
  if (t === 'golddoor') return g.items.some((it) => it.key === 'key') ? 3 : Infinity;
  if (t === 'lockedDoor') return g.items.some((it) => /Key$|^key$/.test(it.key) && (it.opens == null || it.opens === pass?.lock)) ? 4 : Infinity;
  if (t === 'shutDoor') {
    if (pass?.locked && !g.items.some((it) => it.key === pass.key)) return Infinity;
    if (pass?.opensFrom != null && pass.opensFrom !== room.id) return Infinity;
    return 3;
  }
  if (t === 'bars') return pass?.raisesFrom != null && pass.raisesFrom !== room.id ? Infinity : 5;
  if (t === 'rubbleGap') return 14;
  if (!k.passage && !k.walk) return Infinity;
  if (!k.passage) return Infinity;
  const size = first('size', g, g) ?? 'medium';
  if (!canPass(room, d, size)) return Infinity;
  if (pass?.kind === 'fire') return Infinity;
  if (pass?.kind === 'flooded') return 20;
  if (pass?.kind === 'thorns' || pass?.kind === 'thornwall') return 10;
  return 1;
}

// Dijkstra over the level from where you stand: costs and the first step to each square.
// A node is room * 49 + i. `stand` for a bump target is the square beside it you bump from.
function plan(g) {
  const level = g.level;
  const N = 9 * 49;
  const dist = new Float64Array(N).fill(Infinity);
  const firstStep = new Array(N).fill(null);
  const start = g.room * 49 + idx(g.x, g.y);
  dist[start] = 0;
  const heap = [[0, start]];
  const push = (d, n) => {
    heap.push([d, n]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  const cornerOf = new Map();
  const corner = (room) => {
    if (!cornerOf.has(room)) cornerOf.set(room, terrainMasks(room.t).corner);
    return cornerOf.get(room);
  };
  while (heap.length) {
    const [d, n] = pop();
    if (d > dist[n]) continue;
    const r = Math.floor(n / 49);
    const i = n % 49;
    const room = level.places[r];
    if (!room) continue;
    const [x, y] = xy(i);
    const relax = (nn, cost, step) => {
      const nd = d + cost;
      if (nd < dist[nn]) {
        dist[nn] = nd;
        firstStep[nn] = n === start ? step : firstStep[n];
        push(nd, nn);
      }
    };
    for (const [dx, dy] of NEIGHBOURS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
      const ni = idx(nx, ny);
      const t = room.t[ni];
      const k = K(t);
      const straight = !dx || !dy;
      if (k.passage || ['shutDoor', 'bars', 'rubbleGap', 'golddoor', 'lockedDoor'].includes(t)) {
        if (!straight) continue;
        const dir = DIRS.find((q) => STEP[q][0] === dx && STEP[q][1] === dy);
        if (!dir || nx !== GAP[dir][0] || ny !== GAP[dir][1]) continue;
        const c = gapCost(g, room, dir);
        if (!Number.isFinite(c)) continue;
        const nb = room.nb[dir];
        const [ax, ay] = ARRIVE[OPP[dir]];
        relax(nb * 49 + idx(ax, ay), c, { dir, x: nx, y: ny, room: r });
        continue;
      }
      if (!isStep(corner(room), x, y, nx, ny)) continue;
      const c = squareCost(g, room, ni);
      if (!Number.isFinite(c)) continue;
      relax(r * 49 + ni, c + (straight ? 0 : 0.01), { x: nx, y: ny, room: r });
    }
  }
  return { dist, firstStep };
}

// The cheapest square from which a bump reaches (tx, ty) in room r: a straight step for stairs and
// gaps, any legal step otherwise.
function bumpFrom(g, P, r, tx, ty, straightOnly = false) {
  const room = g.level.places[r];
  let best = null;
  for (const [dx, dy] of NEIGHBOURS) {
    if (straightOnly && dx && dy) continue;
    const x = tx + dx;
    const y = ty + dy;
    if (x < 1 || y < 1 || x > 5 || y > 5) continue;
    const n = r * 49 + idx(x, y);
    const d = (g.room === r && g.x === x && g.y === y) ? 0 : P.dist[n];
    if (!Number.isFinite(d)) continue;
    if (!isStep(terrainMasks(room.t).corner, x, y, tx, ty)) continue;
    if (!best || d < best.d) best = { d, x, y, r };
  }
  return best;
}

// Take one step toward node n (by the plan), or bump (tx, ty) if standing beside it.
function stepToward(g, P, n) {
  const s = P.firstStep[n];
  if (!s) return false;
  return stepTo(g, s);
}
function stepTo(g, s) {
  const dx = s.x - g.x;
  const dy = s.y - g.y;
  if (!dx && !dy) return false;
  if (!dx || !dy) {
    const dir = DIRS.find((q) => STEP[q][0] === Math.sign(dx) && STEP[q][1] === Math.sign(dy));
    A(g, { type: 'move', dir });
  } else A(g, { type: 'travel', x: s.x, y: s.y });
  return true;
}
function bump(g, tx, ty) {
  const dx = tx - g.x;
  const dy = ty - g.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1) return false;
  if (!dx || !dy) {
    const dir = DIRS.find((q) => STEP[q][0] === dx && STEP[q][1] === dy);
    A(g, { type: 'move', dir });
  } else A(g, { type: 'travel', x: tx, y: ty });
  return true;
}

// ---- pages ---------------------------------------------------------------------------------------

const choose = (g, i) => A(g, { type: 'choose', index: i });
const findOpt = (g, test) => eventOptions(g).findIndex(test);
const byLabel = (g, ...labels) => findOpt(g, (o) => labels.includes(o.label));
function leavePage(B) {
  const g = B.g;
  const opts = eventOptions(g);
  const back = opts.findIndex((o) => o.kind === 'back');
  if (back >= 0) return choose(g, back);
  const before = g.event;
  A(g, { type: 'next' });
  if (g.event === before && g.event) {
    // a page that will not go (none should): count it and go on
    B.rec.pagesForced++;
    A(g, { type: 'back' });
    if (g.event === before) g.event = null;
  }
}

// Answer the page that is open, by what the bot is about (B.intent).
function onPage(B) {
  const g = B.g;
  const e = g.event;
  const id = e.id;
  const opts = eventOptions(g);
  const label = (i) => opts[i]?.label;
  const intent = B.intent ?? {};
  if (id === 'end') return;
  if (id === 'waking') {
    const up = opts.findIndex((o) => o.run === 'rise' || o.run === 'heavy');
    if (up >= 0) return choose(g, up);
    return A(g, { type: 'next' });
  }
  if (id === 'hole') {
    if (intent.kind === 'down') {
      const climb = byLabel(g, 'climb down', 'climb down the ladder');
      if (climb >= 0) return choose(g, climb);
      const jump = byLabel(g, 'jump down');
      if (jump >= 0) return choose(g, jump);
    }
    return leavePage(B);
  }
  if (id === 'chest' || id === 'closet' || id === 'loot' || id === 'refrigerator' || id === 'fixture' || id === 'squeezer') {
    let take = -1;
    let rank = 99;
    opts.forEach((o, i) => {
      if (o.kind !== 'item' || B.refused.has(`${g.turn}:${o.label}`)) return;
      const r = labelRank(g, o.label);
      if (r < rank) {
        rank = r;
        take = i;
      }
    });
    if (take >= 0) {
      const n = g.items.length;
      choose(g, take);
      if (g.items.length === n) B.refused.add(`${g.turn}:${opts[take].label}`);
      return;
    }
    B.looted.add(B.intent?.key ?? `${g.depth}.${g.room}.${g.x}.${g.y}`);
    return leavePage(B);
  }
  if (id === 'animal' || id === 'toad') {
    if (intent.kind === 'fight') {
      const s = findOpt(g, (o) => o.run === 'animals.strike' || o.run === 'attack');
      if (s >= 0) return choose(g, s);
    }
    return leavePage(B);
  }
  if (id === 'lords.lord') {
    if (intent.kind === 'lord') {
      const s = findOpt(g, (o) => o.run === 'lords.strike');
      if (s >= 0) return choose(g, s);
    }
    return leavePage(B);
  }
  if (id === 'environment.door' || id === 'environment.bars' || id === 'environment.rubble' || id === 'locked') {
    const a = opts.findIndex((o) => o.kind === 'action');
    if (a >= 0 && !B.triedGap.has(`${g.turn}:${id}`)) {
      B.triedGap.add(`${g.turn}:${id}`);
      return choose(g, a);
    }
    return leavePage(B);
  }
  if (id === 'computer') {
    const use = opts.findIndex((o) => o.run === 'lords.useComputer');
    if (use >= 0) return choose(g, use);
    return leavePage(B);
  }
  if (id === 'healingMachine' && intent.kind === 'treat') {
    const lie = byLabel(g, 'lie down');
    if (lie >= 0) return choose(g, lie);
    return leavePage(B);
  }
  if (id === 'treatWhich') {
    const a = opts.findIndex((o) => o.kind !== 'back');
    if (a >= 0) return choose(g, a);
    return leavePage(B);
  }
  if (id === 'inventory') {
    if (intent.kind === 'eat' || intent.kind === 'equip' || intent.kind === 'wear') {
      const i = g.items.indexOf(intent.item);
      if (i >= 0 && opts[i]?.run === 'item') return choose(g, i);
    }
    B.intent = null;
    return leavePage(B);
  }
  if (id === 'item') {
    const it = g.items[e.item];
    if (it && intent.item === it) {
      if (intent.kind === 'eat') {
        const o = byLabel(g, 'open it');
        if (o >= 0 && !intent.opened) {
          intent.opened = true;
          return choose(g, o);
        }
        const ea = byLabel(g, 'eat');
        if (ea >= 0) {
          const belly = bellyOf(g);
          const turn = g.turn;
          choose(g, ea);
          const got = bellyOf(g) - belly;
          if (got > 0 || g.turn > turn) recordEat(B, it.key, got);
          B.intent = null;
          if (g.event?.id === 'item') leavePage(B);
          if (g.event?.id === 'inventory') leavePage(B);
          return;
        }
      }
      if (intent.kind === 'equip') {
        const eq = byLabel(g, 'equip');
        if (eq >= 0) {
          choose(g, eq);
          B.intent = null;
          return;
        }
      }
      if (intent.kind === 'wear') {
        const w = byLabel(g, 'put on');
        if (w >= 0) {
          choose(g, w);
          B.intent = null;
          B.noWear.add(it);
          return;
        }
      }
    }
    B.intent = null;
    if (it && intent.kind === 'wear') B.noWear.add(it);
    if (it && intent.kind === 'equip') B.noEquip.add(it);
    return leavePage(B);
  }
  if (id === 'abilities' || id === 'psyche' || id === 'stats' || id === 'options' || id === 'sense') return leavePage(B);
  B.unknownPages[id] = (B.unknownPages[id] ?? 0) + 1;
  return leavePage(B);
}

// What to take first from a box: a magic weapon, a weapon, a pack, what you wear, food, the rest.
function rankOf(g, key) {
  if (!wanted(g, key)) return 99;
  const row = rowOf(key);
  if (isMagic(key)) return 0;
  if (isWeaponKey(key)) return 1;
  if (row.on === 'back') return 2;
  if (row.kind === 'clothing' || row.kind === 'armor') return 3;
  if (isFood(key)) return 4;
  return 5;
}
function labelRank(g, label) {
  wantedLabel(g, label);
  return Math.min(99, ...(NAMES.get(label) ?? []).map((k) => rankOf(g, k)));
}

// A thing on a chest's page, by its name: wanted if any kind of that name is.
let NAMES = null;
function wantedLabel(g, label) {
  if (!NAMES) {
    NAMES = new Map();
    for (const key of Object.keys(ITEMS())) {
      const n = TEXT.items.thing[key];
      if (!n) continue;
      if (!NAMES.has(n)) NAMES.set(n, []);
      NAMES.get(n).push(key);
    }
  }
  return (NAMES.get(label) ?? []).some((k) => wanted(g, k));
}

function recordEat(B, key, got) {
  const g = B.g;
  const lv = B.rec.level(g.depth);
  lv.meals += Math.max(0, got);
  if (isReady(key)) lv.readyMeals += Math.max(0, got);
  B.rec.eats.push({ depth: g.depth, key, meals: got, ready: isReady(key), turn: g.turn });
}

// ---- the menu over the map (a carcass) --------------------------------------------------------------
function onMenu(B) {
  const g = B.g;
  if (g.menu.id === 'corpse' && B.intent?.kind === 'eatCorpse') {
    const belly = bellyOf(g);
    A(g, { type: 'choose', index: 0 });
    const got = bellyOf(g) - belly;
    if (got > 0) {
      const lv = B.rec.level(g.depth);
      lv.meals += got;
      B.rec.eats.push({ depth: g.depth, key: 'carcass', meals: got, ready: false, turn: g.turn });
    } else B.noCorpse.add(`${g.depth}.${g.room}.${g.x}.${g.y}`);
    B.intent = null;
    if (g.menu) A(g, { type: 'back' });
    return;
  }
  A(g, { type: 'back' });
  if (g.menu) A(g, { type: 'choose', index: 3 });
}

// ---- odds ------------------------------------------------------------------------------------------

// What a fight with this animal would cost you in hp, expected: its blows while you kill it.
function fightCost(g, a) {
  const row = creature(a);
  const dmg = Math.max(1, playerDamage(g));
  const swing = a.asleep ? 1 : 0.8;
  const turns = Math.ceil(a.hp / dmg) / swing;
  const lands = Math.max(0, hitChance(a));
  const much = row.blow?.much ?? 1;
  const first = a.asleep ? 1 : 0; // asleep, your first blow comes free
  const twice = row.twoBites ? 2 : 1;
  const cover = Math.min(CONFIG.body.cover.most, coverOf(g, g) ?? 0) / 100;
  return Math.max(0, turns - first) * lands * (1 - cover) * much * twice;
}

// An animal you would not beat: its fight, and its pack's (the others of its kind in reach), cost
// more of your hp than you would spend.
function deadly(B, a) {
  const g = B.g;
  if (B.deadlyTurn !== g.turn || B.deadlyHp !== g.hp) {
    B.deadlyTurn = g.turn;
    B.deadlyHp = g.hp;
    B.deadlyOf = new Map();
  }
  if (B.deadlyOf.has(a)) return B.deadlyOf.get(a);
  const v = deadlyNow(B, a);
  B.deadlyOf.set(a, v);
  return v;
}
function deadlyNow(B, a) {
  const g = B.g;
  if (isFriendly(a)) return false;
  const row = creature(a);
  if (!row.blow?.much) return false;
  const pack = row.lives === 'pack' ? animalsIn(g.level.places[a.room] ?? currentRoom(g)).filter((b) => b.kind === a.kind).length : 1;
  return fightCost(g, a) * Math.max(1, pack) >= topHp(g, g) * (B.careful ? 0.5 : 0.8);
}
// A room with something deadly in it, asleep or awake.
const deadlyRoom = (B, room) => animalsIn(room).some((a) => !a.sys?.animals?.below && deadly(B, a));
// A room beside one with something deadly in it, that hunts (bold or fierce): the careful bot keeps
// out of its reach, and leaves the level by the way farthest from it.
function nearDanger(B, room) {
  const g = B.g;
  if (!B.careful) return false;
  for (const r of g.level.rooms) {
    if (Math.abs(r.gx - room.gx) + Math.abs(r.gy - room.gy) > 1) continue;
    if (animalsIn(r).some((a) => !a.sys?.animals?.below && ['bold', 'fierce'].includes(creature(a).temper) && deadly(B, a))) return true;
  }
  return false;
}

// ---- one game ----------------------------------------------------------------------------------------

export const _internal = { bestWeapon, wanted, plan, waysDown };

export function play(seed, opts = {}) {
  hook();
  const careful = !!opts.careful;
  const maxActions = opts.maxActions ?? 80000;
  const maxTurns = opts.maxTurns ?? 40000;
  const g = newGame({ seed, opening: true });
  const rec = newRecord(g, seed, careful);
  REC = rec;
  const B = {
    g, rec, careful, intent: null, looted: new Set(), refused: new Set(), triedGap: new Set(), noWear: new Set(),
    noEquip: new Set(), noCorpse: new Set(), attackers: new Map(), harmful: new Map(), dropped: new Set(), visited: new Set(), unknownPages: {}, failed: new Map(), lastPos: null, still: 0,
    trace: opts.trace ? [] : null, lastDepth: -1,
  };
  rec.unknownPages = B.unknownPages;
  CUR = B;
  B.debugAct = opts.debugAct ?? null;
  // rise from the waking, through its pages, as a press does
  for (let k = 0; k < 40 && g.event; k++) onPage(B);
  // an experiment's start (the scratchpad's lord fights): never in a measured run
  opts.setup?.(g, B);
  let actions = 0;
  for (; actions < maxActions && !g.over; actions++) {
    if (g.turn > maxTurns) {
      rec.outcome = 'timeout';
      break;
    }
    arrive(B);
    if (rec.dying) {
      const d = rec.dying;
      rec.dying = null;
      if (B.trace) d.before = B.trace.slice(-14);
      rec.deaths.push(d);
      rec.level(d.depth).deaths++;
      if (!g.over) rec.wakePrices.push(d.love - g.love);
      B.intent = null;
    }
    if (g.event) {
      const before = g.event;
      onPage(B);
      if (g.event === before && g.event?.id !== 'end') {
        B.pageStall = (B.pageStall ?? 0) + 1;
        if (B.pageStall > 6) {
          rec.pagesForced++;
          B.unknownPages[`stall:${g.event.id}`] = (B.unknownPages[`stall:${g.event.id}`] ?? 0) + 1;
          g.event = null;
        }
      } else B.pageStall = 0;
      continue;
    }
    if (g.menu) {
      onMenu(B);
      continue;
    }
    if (g.aiming) {
      A(g, { type: 'back' });
      continue;
    }
    const turn = g.turn;
    const logAt = g.nextLogId;
    const hpBefore = g.hp;
    const roomKey = `${g.depth}.${g.room}`;
    decide(B);
    opts.each?.(B, actions);
    // hp lost with nothing striking you: the room hurts (water that bites, a look, the air)
    if (g.hp < hpBefore && B.struck !== g.turn && `${g.depth}.${g.room}` === roomKey && !B.fighting) B.harmful.set(roomKey, g.turn + 300);
    B.fighting = false;
    if (B.trace) {
      if (B.trace.length > 40) B.trace.splice(0, 20);
      const said = g.log.filter((l) => l.id >= logAt).map((l) => l.text).join(' / ');
      B.trace.push(`a${actions} t${g.turn} L${g.depth} r${g.room} (${g.x},${g.y}) hp${g.hp} e${g.energy} b${bellyOf(g).toFixed(2)} love${g.love} w${weaknessOf(g, g)} inj${Object.entries(injuriesOf(g, g) ?? {}).map(([p, j]) => p[0] + (j.grade ?? '?')[0]).join('')} [${inHand(g)?.key ?? "-"}|${g.items.map((i) => i.key).join(",")}] ${B.target ?? ''} ${B.intent?.kind ?? ''} :: ${said}`);
      if (opts.trace === 'live') console.log(B.trace[B.trace.length - 1]);
    }
    // nothing happened: a turn of waiting, so the game goes on
    const pos = `${g.depth}.${g.room}.${g.x}.${g.y}`;
    if (g.turn === turn && !g.event && !g.menu) {
      B.noTurn = (B.noTurn ?? 0) + 1;
      if (B.noTurn > 3) {
        if (B.target) B.failed.set(B.target, actions + 400);
        A(g, { type: 'wait' });
        B.noTurn = 0;
      }
    } else B.noTurn = 0;
    if (pos === B.lastPos) B.still++;
    else B.still = 0;
    B.lastPos = pos;
    // a target that brings no turn for many actions running (a page that opens and is left): given
    // up for a while
    if (g.turn === B.watchTurn) {
      if (++B.watch > 12) {
        if (B.target) B.failed.set(B.target, actions + 400);
        A(g, { type: 'wait' });
        B.watch = 0;
      }
    } else {
      B.watch = 0;
      B.watchTurn = g.turn;
    }
  }
  if (rec.dying) {
    rec.deaths.push(rec.dying);
    rec.level(rec.dying.depth).deaths++;
    rec.dying = null;
  }
  rec.actions = actions;
  rec.turns = g.turn;
  rec.outcome ??= g.over === 'won' ? 'won' : g.over === 'lost' ? 'lost' : actions >= maxActions ? 'actions' : 'stopped';
  rec.endDepth = g.depth;
  rec.loveEnd = g.love;
  rec.crowns = (g.crowns ?? []).filter(Boolean).length;
  rec.lordsKilled = (g.lords ?? []).filter((L) => L.dead).map((L) => L.kind);
  delete rec.g;
  delete rec.level;
  REC = null;
  return rec;
}

// The first time on a level, and every arrival: the record.
function arrive(B) {
  const g = B.g;
  if (g.depth === B.lastDepth) {
    B.rec.level(g.depth).turns++;
    return;
  }
  B.lastDepth = g.depth;
  const lv = B.rec.level(g.depth);
  lv.arrivals++;
  if (lv.firstTurn == null) {
    lv.firstTurn = g.turn;
    lv.loveIn = g.love;
    lv.bellyIn = bellyOf(g);
    lv.hpIn = g.hp;
    lv.vigourIn = g.body?.vigour ?? 0;
    lv.weaknessIn = weaknessOf(g, g);
    lv.injuriesIn = Object.keys(injuriesOf(g, g) ?? {}).length;
    lv.wakingsIn = g.body?.wakings ?? 0;
    lv.foodIn = g.items.filter((it) => isFood(it.key)).length;
    lv.weaponIn = inHand(g)?.key ?? null;
  }
  B.rec.maxDepth = Math.max(B.rec.maxDepth, g.depth);
  B.downTried = new Set();
}

// ---- deciding ----------------------------------------------------------------------------------------

function decide(B) {
  const g = B.g;
  const room = currentRoom(g);
  B.visited.add(`${g.depth}.${g.room}`);
  const top = topHp(g, g);
  const near = animalsIn(room).filter((a) => !a.sys?.animals?.below && !(a.sys?.animals?.hidden && !a.sys.animals.found));
  const hostile = near.filter((a) => against(B, a));
  const beside = hostile.filter((a) => Math.max(Math.abs(a.x - g.x), Math.abs(a.y - g.y)) <= 1);
  const lordsHere = (g.lords ?? []).filter((L) => !L.dead && !L.coming && L.depth === g.depth && L.room === g.room);
  const energy = energyOf(g, g);

  // 0. on fire: put out the flames (a turn and two breaths), as a player would at once
  if (g.body?.conditions?.burning && abilityIds(g).includes('environment.smother')) {
    A(g, { type: 'ability', id: 'environment.smother' });
    return;
  }
  // held fast (a trap, a pinch, mud): break free when the game offers it
  for (const id of ['breakFree', 'body.free']) {
    if (abilityIds(g).includes(id) && (B.freeTry ?? -1) !== g.turn) {
      B.freeTry = g.turn;
      A(g, { type: 'ability', id });
      return;
    }
  }

  // 1. what is against you, beside you: fight or flee by the odds
  if (beside.length) {
    const a = beside.sort((p, q) => p.hp - q.hp)[0];
    const cost = beside.reduce((n, b) => n + fightCost(g, b), 0);
    const margin = B.careful ? 0.6 : 1;
    if (cost < g.hp * margin || !flee(B, hostile)) {
      if (equipBest(B)) return;
      B.intent = { kind: 'fight' };
      B.fighting = true;
      bump(g, a.x, a.y);
    }
    return;
  }
  // a room that hurts you as you stand in it: out, to the nearest that does not
  if ((B.harmful.get(`${g.depth}.${g.room}`) ?? -1) > g.turn && leaveRoom(B, hostile)) return;
  // something against you in the room, coming, that you would not beat: out of the room
  const dangerous = hostile.filter((a) => fightCost(g, a) >= g.hp * (B.careful ? 0.5 : 0.9));
  if (dangerous.length && flee(B, hostile)) return;
  // a lord awake in the room, against you: away, unless it is the bot's to fight
  const roused = lordsHere.filter((L) => L.roused && !lordHelpless(g, L));
  if (roused.length && !bestWeapon(g, KINDS.lords?.[roused[0].kind])?.v && flee(B, [])) return;
  // a lord roused in this room, and a weapon that harms it: the fight comes first
  if (roused.length && g.depth >= 11 && lordWork(B)) return;

  // 2. hungry: eat; and what spoils, or anything, once a meal fits in the belly
  if (bellyOf(g) < (B.careful ? 0.6 : 0.5)) {
    if (eatSomething(B)) return;
  } else if (!hostile.length && bellyOf(g) <= 1) {
    if (eatSomething(B, true)) return;
    if (eatCorpseNear(B, 12)) return;
  }
  // a fresh carcass under you, and a blade: cut a meal to carry (two at most)
  if (!hostile.length && cutMeat(B)) return;
  // 3. an injury to tend, with what you carry
  if (!hostile.length && tendSomething(B)) return;
  // 4. tired: a bed on this level (careful, always; reckless, when hurt, weakened or weary)
  const weak = weaknessOf(g, g);
  if (tiredNow(g) && (B.careful || g.hp < top || weak > 0 || g.turn - g.wokeAt > CONFIG.body.waking.weary)) {
    if (goSleep(B)) return;
  }
  // 5. rest, with nothing against you: hp and breath (careful to the top; reckless when low)
  if (!hostile.length) {
    const wantHp = B.careful ? top : Math.min(4, top - 1);
    const wantEnergy = B.careful ? Math.min(6, topEnergyOf(g)) : 2;
    const restsHp = g.hp < wantHp && !starving(g) && (B.restFor ?? 0) < 400;
    if (restsHp || energy < wantEnergy) {
      B.restFor = (B.restFor ?? 0) + 1;
      A(g, { type: 'wait' });
      return;
    }
    B.restFor = 0;
  }
  // 6. put on what you carry and do not wear, hold the best weapon
  if (!hostile.length && dropJunk(B)) return;
  if (wearSomething(B)) return;
  if (equipBest(B)) return;
  // 7. the lords' levels
  if (g.depth >= 11 && lordWork(B)) return;
  // 8. the nearest of what is worth doing on this level, else down
  if (goForTarget(B)) return;
  if (goDown(B)) return;
  // nothing at all: wait
  B.rec.stuckAt ??= `L${g.depth} r${g.room} (${g.x},${g.y}) t${g.turn}`;
  A(g, { type: 'wait' });
}

// Out of this room, into the nearest other that is not marked as hurting.
function leaveRoom(B, hostile) {
  const g = B.g;
  const P = plan(g);
  let best = null;
  for (const room of g.level.rooms) {
    if (room.id === g.room || (B.harmful.get(`${g.depth}.${room.id}`) ?? -1) > g.turn || deadlyRoom(B, room)) continue;
    for (const [ax, ay] of Object.values(ARRIVE)) {
      const n = room.id * 49 + idx(ax, ay);
      if (Number.isFinite(P.dist[n]) && (!best || P.dist[n] < best.d)) best = { n, d: P.dist[n] };
    }
  }
  if (!best) return false;
  B.intent = { kind: 'leave' };
  return stepToward(g, P, best.n);
}
// To the nearest square of the room that costs nothing to stand on, away from animals.
function toSafeSquare(B) {
  const g = B.g;
  const room = currentRoom(g);
  const P = plan(g);
  let best = null;
  for (let i = 0; i < 49; i++) {
    const [x, y] = xy(i);
    if (x < 1 || y < 1 || x > 5 || y > 5) continue;
    if (squareCost(g, room, i) > 1.5) continue;
    const n = g.room * 49 + i;
    if (Number.isFinite(P.dist[n]) && (!best || P.dist[n] < best.d)) best = { n, d: P.dist[n] };
  }
  if (!best || best.d === 0) return false;
  return stepToward(g, P, best.n);
}

const topEnergyOf = (g) => {
  try {
    return topEnergyFn(g, g);
  } catch {
    return CONFIG.body.energy.max;
  }
};

// Tend an injury with what you carry: bandage a cut, set a break, wash a wound, a pill.
function tendSomething(B) {
  const g = B.g;
  if (!g.body) return false;
  for (const [i, it] of g.items.entries()) {
    if (B.noTend?.has(it)) continue;
    const t = tendings(g, it);
    if (!t.length) continue;
    B.noTend ??= new Set();
    B.intent = { kind: 'tend', item: it };
    A(g, { type: 'menu', id: 'inv' });
    if (g.event?.id === 'inventory') choose(g, i);
    if (g.event?.id === 'item') {
      const o = findOpt(g, (x) => x.run === 'body.tend');
      if (o >= 0) {
        const turn = g.turn;
        choose(g, o);
        if (g.turn === turn) B.noTend.add(it);
      } else B.noTend.add(it);
    } else B.noTend.add(it);
    B.intent = null;
    for (let k = 0; k < 3 && g.event; k++) leavePage(B);
    return true;
  }
  return false;
}

const starving = (g) => bellyOf(g) <= 0;

// Flee from what is against you: to the passage farthest from them, out of the room. False if there
// is nowhere to go.
function flee(B, hostile) {
  const g = B.g;
  const room = currentRoom(g);
  const P = plan(g);
  // keep to the way already chosen while it holds
  if (B.fleeTo && B.fleeTo.depth === g.depth && B.fleeTo.until > g.turn && B.fleeTo.room !== g.room) {
    const n = B.fleeTo.n;
    if (Number.isFinite(P.dist[n])) {
      B.intent = { kind: 'flee' };
      return stepToward(g, P, n);
    }
  }
  let best = null;
  for (const r of g.level.rooms) {
    if (r.id === g.room || deadlyRoom(B, r)) continue;
    for (const [d, [ax, ay]] of Object.entries(ARRIVE)) {
      const n = r.id * 49 + idx(ax, ay);
      const cost = P.dist[n];
      if (!Number.isFinite(cost)) continue;
      // the first step must take you away from them, not past them
      const s = P.firstStep[n];
      const near = s && s.room === g.room ? Math.min(99, ...hostile.map((a) => Math.max(Math.abs(a.x - s.x), Math.abs(a.y - s.y)))) : 99;
      if (near <= 1 && hostile.length) continue;
      const score = cost + (near <= 2 ? 10 : 0) - (Math.abs(r.gx - room.gx) + Math.abs(r.gy - room.gy) >= 2 ? 4 : 0);
      if (!best || score < best.score) best = { n, score, room: r.id };
      void d;
    }
  }
  if (!best) return false;
  B.fleeTo = { depth: g.depth, room: best.room, n: best.n, until: g.turn + 30 };
  B.intent = { kind: 'flee' };
  return stepToward(g, P, best.n);
}

// Eat what you carry (meat first, it spoils), else a fresh carcass in reach.
const spoils = (key) => !!rowOf(key)?.food?.keeps;
function eatSomething(B, carriedOnly = false) {
  const g = B.g;
  const foods = g.items.filter((it) => isFood(it.key) && !B.noEat?.has(it) && (!carriedOnly || bellyOf(g) + (rowOf(it.key).food.meals ?? 1) <= CONFIG.body.belly.holds + 0.01));
  if (carriedOnly && !foods.length) return false;
  if (foods.length) {
    foods.sort((a, b) => (spoils(b.key) ? 1 : 0) - (spoils(a.key) ? 1 : 0) || (isReady(a.key) ? 1 : 0) - (isReady(b.key) ? 1 : 0));
    const it = foods[0];
    B.noEat ??= new Set();
    B.intent = { kind: 'eat', item: it };
    const before = g.items.length;
    const belly = bellyOf(g);
    A(g, { type: 'menu', id: 'inv' });
    // the pages answer the rest; if nothing came of it, not again
    for (let k = 0; k < 6 && g.event; k++) onPage(B);
    if (bellyOf(g) <= belly && g.items.length === before) B.noEat.add(it);
    return true;
  }
  return eatCorpseNear(B, 60);
}
function eatCorpseNear(B, reach) {
  const g = B.g;
  // a carcass in this level's rooms, fresh enough
  const P = plan(g);
  let best = null;
  for (const room of g.level.rooms) {
    for (const c of room.corpses ?? []) {
      if (!(c.meat > 0) || c.frozen || c.bones) continue;
      if ((c.age ?? 0) >= CONFIG.life.spoil.meat.rotten) continue;
      const key = `${g.depth}.${room.id}.${c.x}.${c.y}`;
      if (B.noCorpse.has(key) || deadlyRoom(B, room) || nearDanger(B, room)) continue;
      const n = room.id * 49 + idx(c.x, c.y);
      const d = room.id === g.room && c.x === g.x && c.y === g.y ? 0 : P.dist[n];
      if (!Number.isFinite(d)) continue;
      if (!best || d < best.d) best = { d, n, room, c };
    }
  }
  if (!best || best.d > reach) return false;
  if (best.d === 0) {
    B.intent = { kind: 'eatCorpse' };
    A(g, { type: 'ability', id: 'corpse' });
    if (!g.menu) B.noCorpse.add(`${g.depth}.${g.room}.${g.x}.${g.y}`);
    return true;
  }
  return stepToward(g, P, best.n);
}

function cutMeat(B) {
  const g = B.g;
  if (g.items.filter((it) => it.key === 'meat').length >= 2) return false;
  const key = `cut:${g.depth}.${g.room}.${g.x}.${g.y}`;
  if (B.failed.has(key) && B.failed.get(key) > B.rec.actions) return false;
  const c = (currentRoom(g).corpses ?? []).find((k) => k.x === g.x && k.y === g.y && k.meat > 0 && !k.frozen && (k.age ?? 0) < CONFIG.life.spoil.meat.stale);
  if (!c) return false;
  const n = g.items.length;
  A(g, { type: 'ability', id: 'life.cutMeat' });
  if (g.items.length === n) B.failed.set(key, B.rec.actions + 100);
  return true;
}

// To a bed of this level, and into it.
function goSleep(B) {
  const g = B.g;
  if ((B.noSleepUntil ?? -1) > g.turn) return false;
  const P = plan(g);
  let best = null;
  for (const room of g.level.rooms) {
    for (const f of Object.values(room.fx ?? {})) {
      if (f.kind !== 'bed') continue;
      const from = bumpFrom(g, P, room.id, f.x, f.y);
      if (from && (!best || from.d < best.d)) best = { ...from, f, room };
    }
  }
  if (!best || best.d > 200) return false;
  if (g.room === best.r && g.x === best.x && g.y === best.y) {
    const wokeAt = g.wokeAt;
    bump(g, best.f.x, best.f.y);
    if (g.wokeAt !== wokeAt) B.rec.sleeps++;
    else B.noSleepUntil = g.turn + 15;
    return true;
  }
  return stepToward(g, P, best.r * 49 + idx(best.x, best.y));
}

// What a player would not carry: anything that is no weapon worth holding, no food, nothing worn
// or to be worn, no rope, no key, no more than three bandages. A thing in your hand that is no
// weapon is junk whatever it is (it keeps the weapon out).
function junkOf(g) {
  const best = bestWeapon(g);
  let bandages = 0;
  const magic = new Set();
  for (const it of g.items) {
    const row = rowOf(it.key);
    if (!row) continue;
    const hand = it.at === 'hand' || it.inHand;
    if (it.at === 'worn') continue;
    if (isFood(it.key)) {
      if (hand && best && best.it !== it) return it;
      continue;
    }
    if (isMagic(it.key)) {
      if (magic.has(it.key)) return it;
      magic.add(it.key);
      continue;
    }
    if (isWeaponKey(it.key)) {
      if (it === best?.it) continue;
      if ((it.ruin ?? 0) >= 3) return it;
      if (best && blowPer(it.key) < best.v) return it;
      continue;
    }
    if (row.kind === 'clothing' || row.kind === 'armor' || row.on) {
      // a second of what you already wear in that place
      if (g.items.some((o) => o !== it && o.at === 'worn' && rowOf(o.key)?.on === row.on)) return it;
      continue;
    }
    if (it.key === 'rope') {
      if (hand && best) return it;
      continue;
    }
    if (it.key === 'bandage' || it.key === 'rag' || it.key === 'pills' || it.key === 'alcohol') {
      if (++bandages > 3) return it;
      if (hand && best) return it;
      continue;
    }
    if (/[Kk]ey$/.test(it.key)) {
      if (hand && best) return it;
      continue;
    }
    return it;
  }
  return null;
}
function dropJunk(B) {
  const g = B.g;
  const it = junkOf(g);
  if (!it || B.noDrop?.has(it)) return false;
  return dropItem(B, it);
}
function dropItem(B, it) {
  const g = B.g;
  B.noDrop ??= new Set();
  const i = g.items.indexOf(it);
  A(g, { type: 'menu', id: 'inv' });
  if (g.event?.id === 'inventory') choose(g, i);
  if (g.event?.id === 'item') {
    const d = byLabel(g, 'drop');
    const n = g.items.length;
    if (d >= 0) choose(g, d);
    if (g.items.length === n) B.noDrop.add(it);
    else B.dropped.add(`${g.depth}.${it.key}`);
  } else B.noDrop.add(it);
  for (let k = 0; k < 3 && g.event; k++) leavePage(B);
  return true;
}

// Put on what you carry and do not wear (armour is put on by choosing to).
function wearSomething(B) {
  const g = B.g;
  const it = g.items.find((t) => t.at !== 'worn' && (rowOf(t.key)?.kind === 'armor' || rowOf(t.key)?.kind === 'clothing' || rowOf(t.key)?.on) && !B.noWear.has(t));
  if (!it) return false;
  B.intent = { kind: 'wear', item: it };
  A(g, { type: 'menu', id: 'inv' });
  for (let k = 0; k < 4 && g.event; k++) onPage(B);
  B.noWear.add(it);
  return true;
}

// Hold the best weapon you carry (by its blow), unless it is already in hand.
function equipBest(B, against = null) {
  const g = B.g;
  const best = bestWeapon(g, against);
  if (!best) return false;
  const now = inHand(g);
  if (now === best.it || B.noEquip.has(best.it)) return false;
  if (now && isWeaponKey(now.key) && blowPer(now.key) >= best.v && !against) return false;
  B.intent = { kind: 'equip', item: best.it };
  A(g, { type: 'menu', id: 'inv' });
  for (let k = 0; k < 4 && g.event; k++) onPage(B);
  if (inHand(g) !== best.it) B.noEquip.add(best.it);
  return true;
}

// The nearest thing worth doing on this level: a thing to take, a box to open, a crystal, an animal
// worth the fight, a room not seen. The careful bot sees every room first.
function goForTarget(B) {
  const g = B.g;
  if (B.restep) {
    const r = B.restep;
    if (r.depth !== g.depth || r.n++ > 6) B.restep = null;
    else if (g.room === r.r && g.x === r.x && g.y === r.y) {
      const room = currentRoom(g);
      for (const [dx, dy] of NEIGHBOURS) {
        const i = idx(g.x + dx, g.y + dy);
        if (g.x + dx < 1 || g.y + dy < 1 || g.x + dx > 5 || g.y + dy > 5) continue;
        if (Number.isFinite(squareCost(g, room, i)) && isStep(terrainMasks(room.t).corner, g.x, g.y, g.x + dx, g.y + dy)) {
          stepTo(g, { x: g.x + dx, y: g.y + dy });
          return true;
        }
      }
      B.restep = null;
    } else if (g.room === r.r && Math.max(Math.abs(g.x - r.x), Math.abs(g.y - r.y)) === 1) {
      stepTo(g, { x: r.x, y: r.y });
      B.restep = null;
      return true;
    } else B.restep = null;
  }
  const P = plan(g);
  const level = g.level;
  const cands = [];
  const add = (kind, key, r, x, y, bumpIt, weight = 0) => {
    if ((B.failed.get(key) ?? -1) > B.rec.actions) return;
    if (bumpIt) {
      const from = bumpFrom(g, P, r, x, y);
      if (from) cands.push({ kind, key, r, x, y, bump: true, d: from.d + weight, stand: from });
    } else {
      const n = r * 49 + idx(x, y);
      const d = r === g.room && x === g.x && y === g.y ? 0 : P.dist[n];
      if (Number.isFinite(d)) cands.push({ kind, key, r, x, y, bump: false, d: d + weight, n });
    }
  };
  for (const room of level.rooms) {
    const risky = (deadlyRoom(B, room) && (B.careful || room.id !== g.room)) || nearDanger(B, room);
    for (const it of risky ? [] : room.loose ?? []) {
      if (it.hidden || it.set) continue;
      if (!wanted(g, it.key) || B.dropped.has(`${g.depth}.${it.key}`)) continue;
      if (!placeFor(g, it.key) && !isMagic(it.key)) continue;
      add('take', `take:${g.depth}.${room.id}.${it.x}.${it.y}.${it.key}`, room.id, it.x, it.y, false);
    }
    for (const f of Object.values(risky ? {} : room.fx ?? {})) {
      const key = `${g.depth}.${room.id}.${f.x}.${f.y}`;
      if ((f.kind === 'chest' || f.kind === 'closet' || f.kind === 'refrigerator') && !B.looted.has(key) && (f.items ?? []).some((it) => wanted(g, it.key))) add('box', key, room.id, f.x, f.y, true);
      if (f.kind === 'crystal') add('crystal', `crystal:${key}`, room.id, f.x, f.y, true, 4);
    }
    // an animal worth the fight: by the odds, fresh, and never one whose bite does more than harm
    const needMeat = bellyOf(g) < 0.8 && !g.items.some((it) => isFood(it.key));
    const fresh = B.careful ? g.hp >= topHp(g, g) * (needMeat ? 0.7 : 1) && energyOf(g, g) >= (needMeat ? 4 : 6) : g.hp >= topHp(g, g) * 0.5 && energyOf(g, g) >= 3;
    if (fresh && (B.huntsLeft ?? 1) > 0) {
      for (const a of animalsIn(room)) {
        if (a.sys?.animals?.below || (a.sys?.animals?.hidden && !a.sys.animals.found)) continue;
        const row = creature(a);
        if (!row.blow || row.blow.rider || isFriendly(a)) continue;
        const cost = fightCost(g, a);
        const budget = (B.careful ? g.hp * 0.3 : g.hp * 0.6) * (needMeat ? 1.5 : 1);
        if (cost > budget) continue;
        const pts = CONFIG.body.love.kill[row.size] ?? 1;
        add('hunt', `hunt:${a.id}`, room.id, a.x, a.y, true, (needMeat ? -10 : 8) - 2 * pts);
      }
    }
    const seen = B.visited.has(`${g.depth}.${room.id}`);
    if (!seen && !risky) add('room', `room:${g.depth}.${room.id}`, room.id, 3, 3, false, 2);
  }
  if (!cands.length) return false;
  cands.sort((a, b) => a.d - b.d);
  const c = cands[0];
  // the reckless bot leaves for the way down once it is cheaper than anything left but rooms
  if (!B.careful && c.kind === 'room' && downCost(B, P) < c.d) return false;
  B.target = c.key;
  if (c.bump) {
    const s = c.stand;
    if (g.room === s.r && g.x === s.x && g.y === s.y) {
      B.intent = c.kind === 'hunt' ? { kind: 'fight' } : { kind: c.kind, key: c.key.replace(/^crystal:/, '') };
      if (c.kind === 'hunt') equipBest(B);
      if (g.event) return true;
      bump(g, c.x, c.y);
      return true;
    }
    return stepToward(g, P, s.r * 49 + idx(s.x, s.y));
  }
  if (c.kind === 'room') {
    // into the room is enough: aim at its middle or anything open
    if (g.room === c.r) {
      B.visited.add(`${g.depth}.${c.r}`);
      return true;
    }
  }
  if (g.room === c.r && g.x === c.x && g.y === c.y) {
    // standing on a magic weapon you have no room for: put down what keeps it out, and step off
    // and on again to take it up
    const here = (currentRoom(g).loose ?? []).find((it) => it.x === g.x && it.y === g.y && isMagic(it.key));
    if (here && !placeFor(g, here.key) && !B.restep) {
      const hand = inHand(g);
      if (hand && !isMagic(hand.key)) {
        dropItem(B, hand);
        B.restep = { depth: g.depth, r: g.room, x: g.x, y: g.y, n: 0 };
        return true;
      }
    }
    B.failed.set(c.key, B.rec.actions + 200);
    return false;
  }
  return stepToward(g, P, c.n);
}

// The ways down of this level, each with how to take it.
function waysDown(B) {
  const g = B.g;
  const out = [];
  for (const room of g.level.rooms) {
    room.t.forEach((t, i) => {
      const [x, y] = xy(i);
      if (t === 'stairs') out.push({ kind: 'stairs', r: room.id, x, y, straight: true, w: 0 });
      if (t === 'slope') {
        const below = g.levels[g.depth + 1]?.places[room.id];
        if (below?.t[i] === 'slope') out.push({ kind: 'slope', r: room.id, x, y, w: 2 });
      }
    });
    const h = room.hole;
    if (h) {
      const t = room.t[idx(h.x, h.y)];
      const landing = g.levels[h.below.depth]?.places[h.below.room];
      const lt = landing?.t[idx(h.below.x, h.below.y)];
      const bad = lt && (K(lt).env?.water?.kind === 'burning' || landing?.fire?.[idx(h.below.x, h.below.y)]);
      const roped = h.rope === 'down';
      const rope = roped || g.items.some((it) => it.key === 'rope');
      if (t === 'hole' || t === 'hatch') out.push({ kind: t, r: room.id, x: h.x, y: h.y, w: (rope ? 1 : B.careful ? 40 : 6) + (bad && !roped ? 200 : 0) });
      if (t === 'abyss') out.push({ kind: 'abyss', r: room.id, x: h.x, y: h.y, w: 8 });
    }
  }
  return out;
}
function downCost(B, P) {
  const g = B.g;
  let best = Infinity;
  for (const w of waysDown(B)) {
    const from = bumpFrom(g, P, w.r, w.x, w.y, w.straight);
    if (from) best = Math.min(best, from.d + w.w);
  }
  return best;
}

function goDown(B) {
  const g = B.g;
  if (g.depth >= 12) return false;
  const P = plan(g);
  let best = null;
  for (const w of waysDown(B)) {
    if (B.downTried.has(`${w.r}.${w.x}.${w.y}`) && (B.downTried.size < waysDown(B).length)) continue;
    const from = bumpFrom(g, P, w.r, w.x, w.y, w.straight);
    if (!from) continue;
    const d = from.d + w.w + (nearDanger(B, g.level.places[w.r]) ? 40 : 0) + (deadlyRoom(B, g.level.places[w.r]) ? 40 : 0);
    if (!best || d < best.d) best = { ...w, d, from };
  }
  if (!best) return false;
  const s = best.from;
  if (g.room === s.r && g.x === s.x && g.y === s.y) {
    B.intent = { kind: 'down' };
    const depth = g.depth;
    bump(g, best.x, best.y);
    if (g.event) onPage(B);
    if (g.depth === depth && !g.event) B.downTried.add(`${best.r}.${best.x}.${best.y}`);
    return true;
  }
  return stepToward(g, P, s.r * 49 + idx(s.x, s.y));
}

// ---- the lords ---------------------------------------------------------------------------------------

function lordWork(B) {
  const g = B.g;
  const P = plan(g);
  // the computer, once the door is open
  if ((g.crowns ?? []).length && g.crowns.every(Boolean)) {
    for (const room of g.level.rooms) {
      for (const f of Object.values(room.fx ?? {})) {
        if (f.kind !== 'computer') continue;
        const from = bumpFrom(g, P, room.id, f.x, f.y);
        if (!from) continue;
        if (g.room === from.r && g.x === from.x && g.y === from.y) {
          B.intent = { kind: 'computer' };
          bump(g, f.x, f.y);
          return true;
        }
        return stepToward(g, P, from.r * 49 + idx(from.x, from.y));
      }
    }
  }
  // a living lord on this level that the bot can harm: with its bane or any magic weapon; fresh,
  // asleep or roused alike (the careful bot rests to the top first: decide's rest)
  const ready = g.hp >= topHp(g, g) * (B.careful ? 1 : 0.7) && energyOf(g, g) >= (B.careful ? 6 : 3);
  for (const L of g.lords ?? []) {
    if (!ready && !(L.roused && L.depth === g.depth && L.room === g.room)) continue;
    if (L.dead || L.coming || L.depth !== g.depth) continue;
    const row = KINDS.lords?.[L.kind] ?? {};
    const best = bestWeapon(g, row);
    if (!best || best.v <= 0) continue;
    // its blow against your hp: go only with a weapon that can finish it
    const room = g.level.places[L.room];
    const from = bumpFrom(g, P, L.room, L.x, L.y);
    if (!from) continue;
    if (inHand(g) !== best.it && !B.noEquip.has(best.it)) {
      B.intent = { kind: 'equip', item: best.it };
      A(g, { type: 'menu', id: 'inv' });
      for (let k = 0; k < 4 && g.event; k++) onPage(B);
      if (inHand(g) !== best.it) B.noEquip.add(best.it);
      return true;
    }
    if (g.room === from.r && g.x === from.x && g.y === from.y) {
      B.intent = { kind: 'lord' };
      bump(g, L.x, L.y);
      if (g.event) onPage(B);
      return true;
    }
    void room;
    return stepToward(g, P, from.r * 49 + idx(from.x, from.y));
  }
  return false;
}
