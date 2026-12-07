// The machines as objects, and the battery (part 07 rules 43 to 51, 88; join rulings 1, 21). Every
// machine is extra large and fixed where its level stands it (Roy: "machines are fixed"); each has
// one place for a battery, `fx.battery = { charges } | null`, read through batteryOf and spent
// through drawCharge. A battery holds 8 charges when full and is never charged again; taking one out
// of a machine or putting one in takes a turn, and out of a machine it is a battery you carry. Its
// page, and a machine's, shows a row of eight lights, as many lit as it has charges.
//
// - The refrigerator: tall (it blocks sight as the closet does); holds 8 things up to medium; while
//   its battery has charge it runs ("refrigerator, running, tile"), draws 1 charge a day while its
//   level is played, and inside it nothing changes (food keeps, live things neither age nor crawl:
//   food.js and live.js read `isCold`). With no charge it is a closed box.
// - The squeezer: low; a hopper that takes one helping; it squeezes to liquid for 1 charge and to
//   gas for 3. The squeeze itself is part 04's (matter, wave B): it adds its choices to this page
//   (`addChoices('squeezer', ...)`) and spends charge with `squeezeCharge`.
// - The healing machine: low; you lie in it for one treatment, 3 charges and 50 turns, helpless,
//   while the clock of hunger runs: your hp refilled and one injury mended (body's `treat`). Only you.
// - The computer: in the throne room, needs no battery, its screen lights 1.5 squares; walking into
//   it opens its page, the last of the game, whose words are Roy's and whose end is the lords' and
//   body's (they add the choice that ends the game: `addChoices('computer', ...)`).
// - The table: a place to read at (part 02's); nothing on its page.
// Their glyphs: his drawings once cut (11 the refrigerator, 15 under 16 the squeezer, 41 the healing
// machine, 21 the computer), and a character of the font till then.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, defineBump, defineKinds, definePage, definePlacer, defineRun, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { readout, one } from '../../core/observe.js';
import { openEvent, eventOptions, paragraphs } from '../../core/pages.js';
import { currentRoom, fxAt } from '../../core/world.js';
import { treatment, injuryList, injuryWord } from '../body/api.js';
import { atOf, canCarry, gain, nameOf, rowOf, sizeOf, isPack, isBag } from './carry.js';
import { brokenWord } from './condition.js';
import { layDown } from './ground.js';
import { stateWords } from './pages.js';

const B = () => CONFIG.items.battery;
const STUB = { walk: false, sight: true, corner: true, solid: false, lie: false, fly: false, bump: true, creature: false, meet: true, fixture: true };
const name = (key) => TEXT.items.fixture[key];

// ---- batteries --------------------------------------------------------------------------------

// The battery in a fixture on square i of a room: { charges }, or null.
export const batteryOf = (room, i) => room.fx?.[i]?.battery ?? null;

// Spend n charges of the battery in a fixture: true if it had them.
export function drawCharge(g, room, i, n = 1) {
  const b = batteryOf(room, i);
  if (!b || b.charges < n) return false;
  b.charges -= n;
  return true;
}
// A battery you carry: its charges (full when it says nothing).
export const chargesOf = (it) => it?.charges ?? rowOf('battery').charges;
// The row of lights, as the page shows them.
export const lightsOf = (charges) => TEXT.items.lights(Math.max(0, Math.min(B().full, charges)), B().full);

// ---- the machines as terrain ------------------------------------------------------------------

// What a machine reads as, held on: its name, running while it runs, and the ground under it.
const running = (room, i) => {
  const fx = room.fx?.[i];
  return fx?.kind === 'refrigerator' && (fx.battery?.charges ?? 0) > 0;
};
export const isCold = (room, i) => running(room, i);
const machineReadout = (key) => (g, room, i) => {
  const doing = running(room, i) ? TEXT.items.doing.running : null;
  const under = room.fx?.[i]?.under;
  const ground = under === 'floor' ? (room.style === 'tiled' ? TEXT.readout.ground.plainTile : null) : null;
  return one(key, readout(`readout.${key}${doing ? '.running' : ''}`, [name(key), doing, doing ? ground : null]));
};

const MACHINES = [
  ['refrigerator', { sight: false, glyph: { char: 'F', drawing: 11, ink: 'chalk' }, fx: { items: [], battery: null } }],
  ['table', { glyph: { char: 'T', ink: 'wood' }, fx: {} }],
  ['squeezer', { glyph: { char: 'S', drawing: 15, ink: 'steel' }, fx: { items: [], battery: null } }],
  ['healingMachine', { glyph: { char: 'H', drawing: 41, ink: 'chalk' }, fx: { battery: null } }],
  ['computer', { glyph: { char: '$', drawing: 21, ink: 'chalk' }, fx: {} }],
];
for (const [key, spec] of MACHINES) {
  defineKinds('terrain', [{ key, ...STUB, readout: machineReadout(key), ...spec }]);
  // walked into: its page, its name for its title; no turn
  defineBump(key, (g, room, x, y, ev) => openMachine(g, ev, key, x, y));
}

export function openMachine(g, ev, key, x, y) {
  const room = currentRoom(g);
  const fx = fxAt(room, x, y);
  const passages = [];
  if (key === 'computer') passages.push(...paragraphs([TEXT.items.computerPage]));
  if (fx && 'battery' in fx && fx.battery) passages.push([{ text: lightsOf(fx.battery.charges), song: false }]);
  openEvent(g, { id: key === 'table' ? 'fixture' : key, title: name(key), passages, at: { x, y } }, ev);
}
// The table: its name, nothing on it.
definePage('fixture', {});

// The machine a page is about.
const fxOf = (g, e) => (e?.at ? fxAt(currentRoom(g), e.at.x, e.at.y) : null);
const iOf = (g, e) => e.at.y * 7 + e.at.x;
// Show the page again as it is now (its lights).
function refresh(g, e) {
  if (g.event !== e) return;
  const fx = fxOf(g, e);
  e.passages = [
    ...(e.id === 'computer' ? paragraphs([TEXT.items.computerPage]) : []),
    ...(fx?.battery ? [[{ text: lightsOf(fx.battery.charges), song: false }]] : []),
  ];
  e.now = 0;
  e.cursor = Math.min(e.cursor ?? 0, Math.max(0, eventOptions(g).length - 1));
}

// The battery you carry with the most charge, or null.
const bestBattery = (g) => g.items.filter((it) => it.key === 'battery').sort((a, b) => chargesOf(b) - chargesOf(a))[0] ?? null;

// A machine's choices about its battery: take it out (into what you carry) or put one in.
function batteryChoices(g, e) {
  const fx = fxOf(g, e);
  if (!fx || !('battery' in fx)) return [];
  const I = TEXT.items.item;
  if (fx.battery) return canCarry(g, 'battery') ? [{ label: I.batteryOut, kind: 'action', run: 'batteryOut' }] : [];
  return bestBattery(g) ? [{ label: I.batteryIn, kind: 'action', run: 'batteryIn' }] : [];
}
defineRun('batteryOut', (g, e, o, ev) => {
  const fx = fxOf(g, e);
  if (!fx?.battery || !canCarry(g, 'battery')) return;
  const { charges } = fx.battery;
  fx.battery = null;
  gain(g, { key: 'battery', charges }, TEXT.items.log.batteryOut);
  endTurn(g, ev);
  refresh(g, e);
});
defineRun('batteryIn', (g, e, o, ev) => {
  const fx = fxOf(g, e);
  const it = bestBattery(g);
  if (!fx || fx.battery || !it) return;
  g.items.splice(g.items.indexOf(it), 1);
  fx.battery = { charges: chargesOf(it) };
  say(g, TEXT.items.log.batteryIn, 'plain');
  endTurn(g, ev);
  refresh(g, e);
});

// What a machine holds (a refrigerator's food, a squeezer's hopper): each taken by pressing it, and
// things put in, up to its count, each up to medium (never a pack or a bag).
const HOLDS = { refrigerator: () => CONFIG.items.holderHolds, squeezer: () => 1 };
const fitsMachine = (g, e, key) => {
  const fx = fxOf(g, e);
  const room = HOLDS[fx?.kind]?.();
  if (!room || (fx.items ?? []).length >= room) return false;
  return !isPack(key) && !isBag(key) && ['tiny', 'small', 'medium'].includes(sizeOf(key));
};
function holdChoices(g, e) {
  const fx = fxOf(g, e);
  if (!fx?.items) return [];
  const list = fx.items.map((it, k) => ({ label: nameOf(it), kind: 'item', run: 'fromMachine', arg: k, place: brokenWord(it) ?? stateWords({ ...it, at: null }) }));
  if (g.items.some((it) => atOf(it) !== 'worn' && fitsMachine(g, e, it.key))) list.push({ label: TEXT.items.item.putThingsIn, kind: 'action', run: 'intoMachineWhich' });
  return list;
}
defineRun('fromMachine', (g, e, o) => {
  const fx = fxOf(g, e);
  const it = fx?.items?.[o.arg];
  if (!it) return;
  if (!canCarry(g, it.key)) return say(g, TEXT.items.log.handsFull, 'plain');
  fx.items.splice(o.arg, 1);
  gain(g, it, TEXT.items.log.take(nameOf(it)));
  refresh(g, e);
});
definePage('intoMachine', {
  options: (g, e) => g.items.flatMap((it, k) => (atOf(it) !== 'worn' && fitsMachine(g, e.of, it.key) ? [{ label: nameOf(it), kind: 'item', run: 'intoMachine', arg: k, place: stateWords(it) }] : [])),
});
defineRun('intoMachineWhich', (g, e, o, ev) => {
  openEvent(g, { id: 'intoMachine', of: e, title: e.title, passages: paragraphs([TEXT.items.which.putIn]) }, ev);
  g.event.parentEvent = e;
});
defineRun('intoMachine', (g, e, o) => {
  const parent = e.of;
  const fx = fxOf(g, parent);
  const it = g.items[o.arg];
  if (!fx || !it || !fitsMachine(g, parent, it.key)) return;
  g.items.splice(o.arg, 1);
  const { inHand, at, lit, ...put } = it;
  fx.items.push(put);
  say(g, TEXT.items.log.putIn(nameOf(it), name(fx.kind)), 'plain');
  g.event = parent;
  refresh(g, parent);
});

definePage('refrigerator', { options: (g, e) => [...holdChoices(g, e), ...batteryChoices(g, e)] });
definePage('squeezer', { options: (g, e) => [...holdChoices(g, e), ...batteryChoices(g, e)] });
definePage('healingMachine', {
  options: (g, e) => {
    const fx = fxOf(g, e);
    const list = [];
    if ((fx?.battery?.charges ?? 0) > 0) list.push({ label: TEXT.items.item.lieDown, kind: 'action', run: 'lieDown' });
    return [...list, ...batteryChoices(g, e)];
  },
});
// The computer: its page is Roy's ([PAGE: THE COMPUTER], left off until he writes it); the lords
// add what ends the game.
definePage('computer', {});

// ---- the squeezer's charge, for matter --------------------------------------------------------

// A squeeze at the squeezer a page is about (or at square i of the room you are in): it draws 1
// charge for a liquid, 3 for a gas; a machine does not start a job its battery cannot finish (rule
// 44): with too little it says so and draws nothing. Returns true if it ran.
export function squeezeCharge(g, room, i, gas = false) {
  const n = gas ? B().gas : B().liquid;
  if (drawCharge(g, room, i, n)) return true;
  if (canSay(g, TEXT.items.log.noCharge)) say(g, TEXT.items.log.noCharge, 'plain');
  return false;
}

// ---- the healing machine ----------------------------------------------------------------------

// Lie down: with what ails you (the body's injuries it can mend, never a grave one), which to mend
// (a page of them); with nothing, at once.
const mendable = (g) => (g.body ? injuryList(g, g).filter(({ inj }) => inj.grade !== 'grave') : []);
defineRun('lieDown', (g, e, o, ev) => {
  if (!mendable(g).length) return lie(g, e, null, ev);
  openEvent(g, { id: 'treatWhich', of: e, title: e.title, passages: [] }, ev);
  g.event.parentEvent = e;
});
definePage('treatWhich', {
  options: (g) => mendable(g).map(({ place, inj }) => ({ label: injuryWord(place, inj), kind: 'action', run: 'treatIt', arg: place })),
});
defineRun('treatIt', (g, e, o, ev) => lie(g, e.of, o.arg, ev));

// One treatment: 3 charges, then 50 turns lying in it, helpless, in which the world goes on and
// hunger runs; then hp full and the injury chosen mended (part 08's G3, body's `treatment`).
function lie(g, e, choice, ev) {
  const fx = fxOf(g, e);
  if (!fx) return;
  g.event = null;
  const room = currentRoom(g);
  if (!drawCharge(g, room, iOf(g, e), B().treat)) return say(g, TEXT.items.log.noCharge, 'plain');
  say(g, TEXT.items.log.treated, 'plain');
  if (!treatment(g, choice, ev)) return;
  ev.push({ type: 'treated' });
}

// ---- running ------------------------------------------------------------------------------------

// A refrigerator running on the level you are on draws a charge a day; frozen levels draw nothing.
on('turn.world', (g, ev, t) => {
  if (!t.day) return;
  for (const room of g.level.rooms) {
    for (const fx of Object.values(room.fx ?? {})) {
      if (fx.kind === 'refrigerator' && (fx.battery?.charges ?? 0) > 0) fx.battery.charges -= B().fridgeDaily;
    }
  }
});
// The computer's screen lights round it (rule 88).
on('lights', (g, room) => Object.values(room?.fx ?? {}).filter((f) => f.kind === 'computer').map((f) => ({ x: f.x, y: f.y, reach: 1.5 })));

// ---- things a level lays down ------------------------------------------------------------------

// { thing: 'dagger', at: [x, y] | in: [x, y], ...its fields }: a thing lying on the ground (clothing
// piles, anything else its own square, as anything laid down), or inside the fixture on that square.
definePlacer('thing', (level, room, put) => {
  const { thing, at, in: inside, ...fields } = put;
  if (!KINDS.items[thing]) throw new Error(`level ${level.depth}: no kind of thing "${thing}"`);
  const it = { key: thing, ...structuredClone(fields) };
  if (inside) {
    const fx = fxAt(room, inside[0], inside[1]);
    if (!fx || !Array.isArray(fx.items)) throw new Error(`level ${level.depth}: nothing at ${inside} to hold a ${thing}`);
    fx.items.push(it);
  } else layDown(room, it, at[0], at[1]);
});
