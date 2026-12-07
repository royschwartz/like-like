// Corpses and their meat (part 05 rule 55, table 3.5; part 08 D5 to D7). What an animal leaves when
// it dies: a carcass where it fell, of its kind, holding what it carried (the golden toad its golden
// key, join ruling 31) and its meat: small 1 meal, medium 3, large 8, a quarter less or more for each
// step of its vigour. Standing on one, its menu offers eat and take items (decisions 264, 276), and
// with a blade the row offers cut meat (join ruling 47); stepping off it also closes the menu. Take items opens a
// page of its own. A corpse you have seen is remembered where it lay.
//
// Its meat's clock runs from the death on its level's own turns (rule 55): fresh to 150, stale to
// 300, rotten to 600, then it is gone, a helping of worms for each meal that was left (founding a
// stock on dirt, grass, mud or ash: table 3.5, no. 1), and bones. Flies come to a carcass in the open
// after 100 turns (no. 2), and meat in their room turns twice as fast. Ice keeps a carcass frozen.
// A carcass left whole, never cut or eaten from, for 320 turns (nos. 5 to 7): a grazer's killed
// without blood a hive on its square, with only bones left; a hunter's a hornets' nest; any other's
// beetles. A carcass in still water fouls it and breeds leeches in a day (no. 8). No more than 12
// lie on a level: when another falls, the oldest is bones (rule 5).
//
// Eating at a carcass: 10 turns a meal, as the belly has room; it relieves hunger and nothing else.
// Its meat carries the animal's taint: its own colour slight, or what it ate (rule 15). Cutting with
// a blade: a piece of meat in 5 turns, a meal, small, one to a pocket, on the same clock.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineAbility, defineMenu, defineOccupant, definePage, definePlacer, defineRun, on } from '../../core/hooks.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { currentRoom, setTerrain, nearestFree } from '../../core/world.js';
import { openEvent, prose, eventOptions } from '../../core/pages.js';
import { openMenu } from '../../core/menu.js';
import { awakeInSight } from '../../core/sight.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { canCarry, gain, nameOf, brokenWord, layDown } from '../items/api.js';
import { hasRoom } from '../body/api.js';
import { job } from './clock.js';
import { stockAt, addHelpings } from './stocks.js';
import { taintOf } from './day.js';
import { consume, eatingTurns, carriesBlade } from './eat.js';
import { quietTurns } from './busy.js';

const C = () => CONFIG.life;

// The newest corpse on a square is the one on top.
export function corpseAt(room, x, y) {
  for (let k = room.corpses.length - 1; k >= 0; k--) {
    const c = room.corpses[k];
    if (c.x === x && c.y === y) return c;
  }
  return null;
}
const corpseHere = (g) => corpseAt(currentRoom(g), g.x, g.y);

// ---- how far gone it is ------------------------------------------------------------------------

// 'fresh', 'stale' or 'rotten' (its meat's clock), 'frozen' in the ice, or 'bones'.
export function carcassState(c) {
  if (c.bones) return 'bones';
  if (c.frozen) return 'frozen';
  const S = C().spoil.meat;
  const age = c.age ?? 0;
  return age >= S.rotten ? 'rotten' : age >= S.stale ? 'stale' : 'fresh';
}
// The state of its meat, for eating: frozen meat is as fresh as it was when it froze.
const meatState = (c) => {
  const S = C().spoil.meat;
  const age = c.age ?? 0;
  return age >= S.rotten ? 'rotten' : age >= S.stale ? 'stale' : 'fresh';
};

// The animal's name, or none for a kind not known.
const nameOfKind = (kind) => (kind ? TEXT.animals.name[kind] ?? null : null);
const sizeOf = (kind) => KINDS.creatures[kind]?.size ?? null;

// To bones: its meat gone, what it carried still there. Worms come of the meat that was left, on
// ground fit for them.
const ROT_GROUND = ['floor', 'grass', 'mud', 'ash'];
function toBones(room, c, { worms = true } = {}) {
  const { size } = terrainGrid(room.t);
  if (worms && c.meat > 0 && ROT_GROUND.includes(room.t[c.y * size + c.x])) {
    const had = stockAt(room, 'worms');
    addHelpings(room, 'worms', Math.max(1, Math.round(c.meat * 4)), had ? {} : { on: ROT_GROUND, taint: c.taint });
  }
  c.bones = true;
  c.meat = 0;
}

// ---- the corpse on the map --------------------------------------------------------------------

defineOccupant({
  layer: 'corpse',
  order: 40,
  at: (g, room, x, y) => corpseAt(room, x, y),
  // in sight, as it is; out of sight, as you remember it
  seen: (g, room, i, vis, shown, rec) => (vis[i] ? !!rec : !!room.memCorpse[i]),
  view: (g, room, c) => ({ kind: 'corpse', glyph: c?.bones ? { char: ';', color: 'white' } : { char: '%', drawing: 'corpse', ink: 'blood-ink' } }),
  // "toad corpse, fresh, dirt"; "corpse, rotten, dirt"; "bones, dirt" (part 05 3.8)
  readout: (g, room, i) => {
    const { size } = terrainGrid(room.t);
    const c = corpseAt(room, i % size, Math.floor(i / size));
    const ground = groundWord(room, i);
    if (!c || c.bones) return one('corpse', readout('readout.bones', [TEXT.life.bones, ground]));
    const name = nameOfKind(c.kind);
    const state = carcassState(c);
    return one('corpse', readout(`readout.corpse.${state}`, [name ? TEXT.life.corpseOf(name) : TEXT.life.corpse, TEXT.life.state[state], ground]));
  },
});

// What you see now of corpses, remembered.
on('saw', (g, room, vis) => {
  const { size } = terrainGrid(room.t);
  for (let i = 0; i < room.t.length; i++) if (vis[i]) room.memCorpse[i] = !!corpseAt(room, i % size, Math.floor(i / size));
});

// ---- a death ------------------------------------------------------------------------------------

// The carcasses of a level not yet bones, oldest first.
const carcassesOn = (level) => level.rooms.flatMap((r) => r.corpses.filter((c) => !c.bones).map((c) => ({ r, c }))).sort((a, b) => (b.c.age ?? 0) - (a.c.age ?? 0));

// A new carcass in a room: no more than the level's most; the oldest goes to bones.
export function addCarcass(g, room, c) {
  room.corpses.push(c);
  const level = g.levels?.[room.depth];
  if (!level) return c;
  const all = carcassesOn(level);
  for (let k = 0; all.length - k > C().carcasses; k++) toBones(all[k].r, all[k].c, { worms: false });
  return c;
}

// An animal dies: its corpse, where it fell, of its kind, with what it carried (the golden toad its
// golden key) and its meat, by its size and vigour, in its taint.
on('kill', (g, victim) => {
  const rec = victim.record ?? {};
  const items = (victim.carries ?? rec.carries ?? []).map((it) => ({ ...it }));
  const base = C().meat[sizeOf(victim.kind)] ?? 0;
  const meat = Math.max(0, base * (1 + C().vigourMeat * (rec.vigour ?? 0)));
  const c = { kind: victim.kind ?? null, x: victim.x, y: victim.y, items, meat, age: 0, taint: victim.record ? taintOf(g, rec) : null };
  // what killed it, for what arises: shed no blood (a blow from fists or a blunt weapon, a fall, gas
  // or drowning; the body or the animals mark it `bloodless` on the record)
  if (rec.sys?.life?.bloodless || victim.bloodless) c.bloodless = true;
  addCarcass(g, victim.room, c);
});

// { corpse: 'fox', at: [x, y], age, meat, frozen, bones, items, taint }: a carcass a level is made
// with (one dead before you came: part 05's "flies on a fox's carcass, stale"). A kind not built yet
// is a carcass of medium meat unless `meat` says.
definePlacer('corpse', (level, room, put) => {
  const { corpse: kind, at, items = [], ...rest } = put;
  const size = sizeOf(kind) ?? 'medium';
  const c = { kind: kind ?? null, x: at[0], y: at[1], items: structuredClone(items), meat: C().meat[size] ?? 3, age: 0, taint: null, ...structuredClone(rest) };
  if (!c.taint && KINDS.creatures[kind]) c.taint = { color: KINDS.creatures[kind].color, weight: 'slight' };
  if (c.bones) c.meat = 0;
  room.corpses.push(c);
});

// ---- its clock ----------------------------------------------------------------------------------

// Each turn on the level you are on: every carcass ages (frozen in ice, it does not; flies double
// it); flies come and go with what lies in the open; what is gone past rotten is bones; and what a
// whole carcass gives rise to comes at its time.
job('carcasses', (g, level, turns) => {
  for (const room of level.rooms) {
    const { size } = terrainGrid(room.t);
    const flies = (stockAt(room, 'flies')?.now ?? 0) > 0;
    let fed = false; // something lies here old enough to keep flies
    for (const c of room.corpses) {
      if (c.bones) continue;
      const i = c.y * size + c.x;
      if (room.t[i] === 'ice') c.frozen = true;
      if (!c.frozen) c.age = (c.age ?? 0) + turns * (flies ? C().keep.flies : 1);
      if (c.frozen) continue;
      if ((c.age ?? 0) >= C().flies && !WATER.has(room.t[i])) fed = true;
      arise(g, room, c, i);
      if (!c.bones && c.age >= C().spoil.meat.gone) toBones(room, c);
    }
    const s = stockAt(room, 'flies');
    if (fed && !s) addHelpings(room, 'flies', C().stocks.flies?.holds ?? 4);
    else if (fed && s) s.now = s.holds;
    else if (!fed && s && s.on?.includes?.('carcass')) room.stocks.splice(room.stocks.indexOf(s), 1);
  }
}, { order: 45 });

// Still water, for what lies in it (table 3.5, no. 8).
const WATER = new Set(['shallowWater', 'deepWater', 'foulWater']);
const nicheOf = (kind) => KINDS.creatures[kind]?.niche ?? null;
const bigEnough = (kind) => ['medium', 'large'].includes(sizeOf(kind));

// What a whole carcass gives rise to, once (nos. 5 to 8). A hive or a nest stands only where its
// fixture is built (hive.js); else beetles, as any other.
function arise(g, room, c, i) {
  const A = C().arise;
  c.arose ??= {};
  if (WATER.has(room.t[i]) && c.age >= A.leeches && !c.arose.leeches) {
    c.arose.leeches = true;
    addHelpings(room, 'leeches', C().stocks.leeches.holds);
  }
  if (c.cut || c.age < A.beetles || c.arose.whole) return;
  c.arose.whole = true;
  const niche = nicheOf(c.kind);
  if (niche === 'grazer' && bigEnough(c.kind) && c.bloodless && KINDS.terrain.hive && !WATER.has(room.t[i])) {
    toBones(room, c, { worms: false });
    makeFixture(g, room, i, 'hive');
  } else if (niche === 'hunter' && bigEnough(c.kind) && KINDS.terrain.nest && !WATER.has(room.t[i])) {
    makeFixture(g, room, i, 'nest');
    // its hornets: the creatures' small things, a stock on its square that stings what comes within
    // one (sys/animals/small.js `nest`), the one sting of a nest (the polish of the log)
    const s = addHelpings(room, 'hornets', C().hornets.helpings, { holds: C().hornets.helpings });
    if (s.x == null) Object.assign(s, { x: room.fx[i].x, y: room.fx[i].y, reach: 0 });
  } else addHelpings(room, 'beetles', 4, { on: ['bones', 'carcass'] });
}

// A fixture where a carcass lay (the hive, the nest): its record, on the ground that was there.
// Whatever stood on the square makes way to the nearest it may stand on (the merge of the levels,
// December 7: the inner beast was left standing on the nest of the beast of tears it killed).
function makeFixture(g, room, i, kind) {
  const { size } = terrainGrid(room.t);
  const under = room.t[i];
  const [x, y] = [i % size, Math.floor(i / size)];
  setTerrain(room, i, kind);
  room.fx[i] = { kind, x, y, under, ...structuredClone(KINDS.terrain[kind].fx ?? {}) };
  for (const a of room.animals ?? []) {
    if (a.x !== x || a.y !== y) continue;
    const to = nearestFree(g, room, x, y, a);
    if (to) [a.x, a.y] = to;
  }
  if (g.level?.places?.[g.room] === room && g.x === x && g.y === y) {
    const to = nearestFree(g, room, x, y, g);
    if (to) [g.x, g.y] = to;
  }
}

// ---- the corpse's menu (esoteric, decision 264) -------------------------------------------------

// Eat it, or take what it has on a page of its own (decision 276). Cutting meat from it is a thing to
// do on the row beside it, with a blade.
const hasMeat = (c) => !!c && !c.bones && c.meat > 0;
defineMenu('corpse', {
  overMap: true,
  title: () => TEXT.context.corpse,
  entries: (g) => {
    const c = corpseHere(g);
    return [
      { label: TEXT.menu.eat, kind: 'action', disabled: !hasMeat(c) || !!c?.frozen, run: 'eat' },
      { label: TEXT.menu.takeItems, kind: 'action', disabled: false, run: 'loot' },
    ];
  },
});
defineAbility({
  id: 'corpse',
  color: 'violet', // sacrifice, death
  order: 20,
  context: true,
  offered: (g) => !!corpseHere(g),
  label: () => TEXT.context.corpse,
  run: (g) => openMenu(g, 'corpse'),
});

// Eating it: a meal of its meat at a time, or what the belly has room for, in 10 turns a meal, as
// the turns allow (something coming into sight stops you, and nothing is eaten). It relieves hunger
// and nothing else: no hp (Roy, December 6). With no room in the belly, nothing, and no turn.
defineRun('eat', (g, e, o, ev) => {
  const c = corpseHere(g);
  if (!hasMeat(c) || c.frozen) return;
  if (!hasRoom(g)) return say(g, TEXT.body.log.full, 'plain');
  const state = meatState(c);
  const fill = state === 'rotten' ? C().rotten.meals : 1;
  const portion = Math.min(1, c.meat, Math.max(0, CONFIG.body.belly.holds - g.body.belly) / fill);
  if (!quietTurns(g, eatingTurns(portion, C().eat.carcass), TEXT.life.log.eatStopped, ev)) return;
  if (corpseHere(g) !== c || !hasMeat(c)) return;
  const eaten = consume(g, Math.min(portion, c.meat), { taint: c.taint ?? { color: KINDS.creatures[c.kind]?.color ?? null, weight: 'slight' }, state: meatState(c), source: `meat:${c.kind}` }, ev);
  if (!eaten) return say(g, TEXT.body.log.full, 'plain');
  c.meat = Math.max(0, c.meat - eaten);
  c.cut = true;
  makeRoom(g, TEXT.life.log.eat);
  say(g, TEXT.life.log.eat, 'good');
  ev.push({ type: 'eat', x: g.x, y: g.y });
});

// Cutting meat: with a blade, standing on the carcass, a piece in 5 turns, a meal (or what is left, if
// less), small, on the carcass's clock and in its taint; into a pocket or a hand, or at your feet.
function cutMeat(g, ev) {
  const c = corpseHere(g);
  if (!hasMeat(c) || !carriesBlade(g)) return;
  if (!quietTurns(g, C().cut, TEXT.life.log.cutStopped, ev)) return;
  if (corpseHere(g) !== c || !hasMeat(c)) return;
  const meals = Math.min(1, c.meat);
  c.meat = Math.max(0, c.meat - meals);
  c.cut = true;
  const piece = { key: 'meat', of: c.kind, age: c.age ?? 0, ...(meals < 1 && { meals }), ...(c.taint && { taint: { ...c.taint } }) };
  makeRoom(g, TEXT.life.log.cutMeat);
  if (canCarry(g, 'meat')) gain(g, piece, TEXT.life.log.cutMeat, 'plain');
  else {
    layDown(currentRoom(g), piece, g.x, g.y);
    say(g, TEXT.life.log.cutMeat, 'plain');
    if (canSay(g, TEXT.items.log.handsFull)) say(g, TEXT.items.log.handsFull, 'plain');
  }
  ev.push({ type: 'cut', x: g.x, y: g.y });
}
defineAbility({
  id: 'life.cutMeat',
  color: 'deep-green', // the join's ruling 47: one name, cut meat, deep green
  order: 21,
  offered: (g) => {
    const c = corpseHere(g);
    return hasMeat(c) && !c.frozen && carriesBlade(g) && !awakeInSight(g);
  },
  label: () => TEXT.life.choice.cutMeat,
  run: (g, ev) => cutMeat(g, ev),
});

// Take items: its things, and back to the corpse's menu.
const lootPassages = (e) => {
  e.passages = [[prose(TEXT.context.corpse)]];
};
defineRun('loot', (g, e, o, ev) => {
  openEvent(g, { id: 'loot', passages: [] }, ev, true); // back returns to the corpse's menu
  lootPassages(g.event);
});
definePage('loot', {
  options: (g) => (corpseHere(g)?.items ?? []).map((it, i) => ({ label: nameOf(it), kind: 'item', run: 'take', arg: i, place: brokenWord(it) })),
});
defineRun('take', (g, e, o) => {
  const items = corpseHere(g)?.items ?? [];
  if (!items[o.arg]) return;
  if (!canCarry(g, items[o.arg].key)) return say(g, TEXT.items.log.handsFull, 'plain');
  const [it] = items.splice(o.arg, 1);
  gain(g, it, TEXT.items.log.take(nameOf(it)));
  lootPassages(e);
  e.cursor = Math.min(e.cursor, eventOptions(g).length - 1);
});
