// What you do with a thing of matter, on its page (part 04 rules 9, 15 to 17, 19, 33, 34, 39, 43;
// catalogue 3.2 to 3.4). Every choice a plain stand-in, `> ` on the page:
//
//   chew          a thing that is not food: a dose of its colours (both, if two) at its strength
//                 (rule 43); some do more (ditimo, full root, illioris, zinziana, lupana, caspetres)
//   burn          with a fire beside you or a lit torch: smoke of its vapour, a step weaker (dry, no
//                 weaker), in the room; it leaves ash (rules 9, 34)
//   boil          with a pot of water and a fire beside you, 20 turns: the pot holds a dose of its
//                 liquid colour, a step weaker (rule 9)
//   sow           ash on fertile ground: the plant again, a step stronger, in 300 turns (rule 34)
//   steep, add    a stone into a vessel (never used up), a special thing (used up) (rules 15, 16)
//   take the stone out, thin with water   on a vessel's page (rules 15, 17)
//   touch to      the toad stone: what a vessel or a food holds (3.3)
//   rub on a stick, put in the eyes, hold in the mouth, press on a wound, mend, unwind, put on
//                 the lion herb and the round fish, bird flower, breath moss, cobweb and the red
//                 branch, thread, a cocoon, a leech (3.1 to 3.4)
//
// A thing's page also says how fresh it is and what you have found out of it (rule 37). Claude's,
// provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, addChoices, definePage, defineRun, emit, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { openEvent, paragraphs, prose } from '../../core/pages.js';
import { currentRoom, around, noise } from '../../core/world.js';
import { openItem, openInventory, removeItem, gain, canCarry, isVessel, liquidIn, itemRow, heldTorch, worn, atOf, isClothing } from '../items/api.js';
import { apply, cure, stanch, mendInjury, injuriesOf, unload, residueOf } from '../body/api.js';
import { fireBeside, isFood, quietTurns } from '../life/api.js';
import { waterAt } from '../environment/api.js';
import { material } from './catalogue.js';
import { freshOf, gatheredEssence } from './plants.js';
import { isEssence, partsOf, liquidOf, dosesOf } from './potions.js';
import { letOut } from './gas.js';
import { dose, facesNow } from './dose.js';
import { learn, thingLines } from './record.js';
import { tell } from './tell.js';
import { weaker, stronger } from './colours.js';
import { mr, idx, ms } from './state.js';

const C = () => CONFIG.matter;
const T = () => TEXT.matter;
const CH = () => TEXT.matter.choice;
const nameOf = (it) => TEXT.items.thing[it?.key] ?? it?.key;
const choice = (label, run, arg) => ({ label, kind: 'action', run, ...(arg !== undefined && { arg }) });
const SPECIALS = ['starDrop', 'honey', 'salt', 'crystalShard'];
const isStone = (key) => material(key)?.sort === 'stone' && key !== 'moonMilk';
const liquidVessel = (v) => isVessel(v.key) && v.key !== 'lampOil' && !itemRow(v.key)?.gas;
const gasVessel = (v) => isVessel(v.key) && !!itemRow(v.key)?.gas;
const waterNear = (g) => {
  const room = currentRoom(g);
  return [{ x: g.x, y: g.y }, ...around(room, g.x, g.y)].some((c) => waterAt(room, idx(c.x, c.y)) !== 'dry');
};
const isWaterLiquid = (l) => !!l && !isEssence(l) && l.what !== 'nothing' && !l.gas;
const torchToRub = (g) => g.items.find((t) => t.key === 'torch' && !t.lit);

// Back to the thing's page, or the inventory if it is gone.
function after(g, it, ev) {
  if (g.over || (g.event && g.event.id !== 'item' && !g.event.id.startsWith('matter.'))) return;
  const k = g.items.indexOf(it);
  if (k >= 0) openItem(g, k, ev);
  else openInventory(g, ev);
}
// One of a thing used up (a count, else the thing).
function useUp(g, it) {
  if ((it.count ?? 1) > 1) it.count--;
  else removeItem(g, it);
}

// ---- the choices on a thing's page --------------------------------------------------------------------

addChoices('item', (g, e) => {
  const it = g.items[e.item];
  if (!it) return [];
  const row = material(it.key);
  const out = [];
  if (row) {
    const plantish = ['plant', 'fungus', 'ground'].includes(row.sort);
    if ((plantish || it.key === 'moonMilk') && !isFood(it) && it.key !== 'breathMoss') out.push(choice(CH().chew, 'matter.chew'));
    if (plantish && (fireBeside(g) || heldTorch(g)?.lit)) out.push(choice(CH().burn, 'matter.burn'));
    if (plantish && fireBeside(g) && g.items.some((p) => p.key === 'pot' && isWaterLiquid(liquidIn(p)))) out.push(choice(CH().boil, 'matter.boil'));
    if (it.key === 'ash' && it.of && fertileHere(g)) out.push(choice(CH().sow, 'matter.sow'));
    if (isStone(it.key) && g.items.some((v) => canSteep(v))) out.push(choice(CH().steep, 'matter.which', 'steep'));
    if (it.key === 'toadStone' && g.items.some((v) => liquidIn(v)?.doses || isFood(v))) out.push(choice(CH().touch, 'matter.which', 'touch'));
    if (it.key === 'crystalShard' || it.key === 'starDrop') if (g.items.some((v) => canAdd(v))) out.push(choice(CH().add, 'matter.which', 'add'));
    if (['lionHerb', 'roundFish'].includes(it.key) && torchToRub(g)) out.push(choice(CH().rub, 'matter.rub'));
    if (it.key === 'birdFlower' && freshOf(it) === 'fresh') out.push(choice(CH().eyes, 'matter.eyes'));
    if (it.key === 'breathMoss') out.push(choice(CH().mouth, 'matter.mouth'));
    if (['cobweb', 'redBranch'].includes(it.key)) out.push(choice(CH().press, 'matter.press'));
    if (it.key === 'thread' && wornToMend(g)) out.push(choice(CH().mend, 'matter.mend'));
    if (it.key === 'cocoon') out.push(choice(CH().unwind, 'matter.unwind'));
    if (it.key === 'leeches' && !it.drank) out.push(choice(CH().putOn, 'matter.putOn'));
  }
  // the great fish's medicines (part 03's record 54): its gall laid on the eyes; its heart and liver
  // burnt on a fire (the lords answer `matter.burnt`)
  if (it.key === 'gall' && it.of === 'greatFish') out.push(choice(CH().eyes, 'matter.eyes'));
  if (['heart', 'liver'].includes(it.key) && it.of === 'greatFish' && (fireBeside(g) || heldTorch(g)?.lit)) out.push(choice(CH().burn, 'matter.burnPart'));
  // honey and salt are another's things: added to a vessel all the same (rule 16)
  if (['honey', 'salt'].includes(it.key) && g.items.some((v) => canAdd(v))) out.push(choice(CH().add, 'matter.which', 'add'));
  // a vessel's page: its stone out; thin with water
  if (isVessel(it.key)) {
    if (it.stone) out.push(choice(CH().unsteep, 'matter.unsteep'));
    const l = liquidIn(it);
    if (isEssence(l) && waterNear(g) && l.doses < (itemRow(it.key)?.doses ?? 0)) out.push(choice(CH().thin, 'matter.thin'));
  }
  return out;
}, { order: -5 });

// A piece of clothing you wear that has worn a step (thread mends it; rope is never mended).
const wornToMend = (g) => g.items.find((x) => atOf(x) === 'worn' && x.ruin > 0 && isClothing(x.key)) ?? null;
const canSteep = (v) => (liquidVessel(v) || (gasVessel(v) && !liquidIn(v)?.doses)) && !v.stone;
const canAdd = (v) => liquidVessel(v) && !!liquidIn(v)?.doses && isEssence(liquidIn(v)) && !v.special;

// A thing's page says how fresh it is, and what you have found out of it.
on('afterAct', (g) => {
  const e = g.event;
  if (e?.id !== 'item') return;
  const it = g.items[e.item];
  e.passages = (e.passages ?? []).filter((p) => !p[0]?.matter);
  if (!it) return;
  const words = [];
  const f = freshOf(it);
  if (f && f !== 'fresh') words.push(T().fresh[f]);
  const known = thingLines(g, it.key);
  if (known) words.push(known);
  if (isVessel(it.key) && it.stone) words.push(T().state.steeped(TEXT.items.thing[it.stone]));
  if (words.length) e.passages.push([{ ...prose(words.join('. ')), matter: true }]);
});

// ---- chew (rule 43) ---------------------------------------------------------------------------------------

defineRun('matter.chew', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  say(g, T().log.chew(nameOf(it)), 'plain');
  chew(g, it, ev);
  endTurn(g, ev);
  after(g, it, ev);
});
export function chew(g, it, ev = []) {
  const row = material(it.key);
  const liquid = it.key === 'moonMilk' ? { color: 'white', strength: 'slight' } : gatheredEssence(it);
  const vapour = row.vapour && row.vapour !== row.color ? gatheredEssence(it, true) : null;
  // lupana wrestles: with another dose at work in its bad face, it ends that and does nothing else
  if (it.key === 'lupana') {
    const bad = facesNow(g, g).find((f) => f.face === 'bad');
    if (bad) {
      bad.until = g.turn;
      useUp(g, it);
      return;
    }
  }
  if (it.key === 'fullRoot') {
    it.chewed = (it.chewed ?? 0) + 1;
    apply(g, g, { line: 'fed', does: 'sets', long: { dose: 200 }, source: 'matter.fullRoot' });
    if (it.chewed >= (row.chewings ?? 3)) removeItem(g, it);
    learn(g, 'thing', it.key, 'liquid', row.color, ev, false);
    return;
  }
  if (liquid) dose(g, g, { ...liquid, thing: it.key }, ev);
  if (vapour) dose(g, g, { ...vapour, thing: it.key }, ev);
  if (liquid) learn(g, 'thing', it.key, 'liquid', liquid.color, ev, false);
  if (vapour) learn(g, 'thing', it.key, 'vapour', vapour.color, ev);
  // what else it does (3.2)
  if (it.key === 'ditimo' && freshOf(it) === 'fresh') {
    for (const [place, inj] of Object.entries(injuriesOf(g, g))) if (inj.grade === 'slight' && inj.kind === 'sharp') mendInjury(g, g, place);
    cure(g, g, 'flux');
  }
  if (it.key === 'zinziana') cure(g, g, 'ague');
  if (it.key === 'illioris') {
    g.body.belly = Math.max(0, g.body.belly - 1);
    cure(g, g, 'worms');
    unload(g, 'vapour', 3);
  }
  if (it.key === 'caspetres') noise(g, { room: currentRoom(g), x: g.x, y: g.y, loud: 2 }, ev);
  useUp(g, it);
}

// ---- burn, boil, sow (rules 9, 34) -----------------------------------------------------------------------

defineRun('matter.burn', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  const row = material(it.key);
  const v = gatheredEssence({ ...it, dry: false }, true) ?? (row.vapour ? { color: row.vapour, strength: row.strength } : null);
  const dry = freshOf(it) === 'dry';
  removeItem(g, it);
  if (canCarry(g, 'ash')) gain(g, { key: 'ash', of: it.key }, T().log.burns(nameOf(it)));
  else say(g, T().log.burns(nameOf(it)), 'plain');
  if (v) {
    const strength = dry ? v.strength : weaker(v.strength);
    if (strength) {
      letOut(g, currentRoom(g), v.color, strength, C().smokePuffs / CONFIG.environment.gas.dose, ev);
      learn(g, 'thing', it.key, 'vapour', v.color, ev);
    }
  }
  endTurn(g, ev);
  after(g, null, ev);
});
defineRun('matter.burnPart', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  removeItem(g, it);
  say(g, T().log.burns(nameOf(it)), 'plain');
  emit('matter.burnt', g, { room: currentRoom(g), thing: it }, ev);
  endTurn(g, ev);
  after(g, null, ev);
});
defineRun('matter.boil', (g, e, o, ev) => {
  const it = g.items[e.item];
  const pot = g.items.find((p) => p.key === 'pot' && isWaterLiquid(liquidIn(p)));
  if (!it || !pot) return;
  g.event = null;
  if (!quietTurns(g, C().boilTurns, T().log.stopped, ev)) return;
  const v = gatheredEssence({ ...it, dry: false });
  removeItem(g, it);
  tell(g, T().log.boiled);
  const strength = v ? (material(it.key).strength === 'slight' ? 'slight' : weaker(v.strength)) : null;
  if (v && strength) {
    const water = liquidIn(pot);
    pot.liquid = liquidOf([{ color: v.color, strength, n: 1 }], water.doses);
    learn(g, 'thing', it.key, 'liquid', v.color, ev);
  }
});
const fertileHere = (g) => {
  const room = currentRoom(g);
  const t = room.t[idx(g.x, g.y)];
  return t === 'gardenPlants' || !!room.sys?.matter?.greening?.[idx(g.x, g.y)] || (t === 'floor' && (room.sys?.matter?.fertile ?? 0) > (g.level?.clock ?? 0));
};
defineRun('matter.sow', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it?.of || !material(it.of)) return;
  const room = currentRoom(g);
  removeItem(g, it);
  mr(room).plants.push({ key: it.of, x: g.x, y: g.y, sownAt: g.level.clock, strength: stronger(material(it.of).strength) });
  say(g, T().log.sown, 'plain');
  endTurn(g, ev);
  after(g, null, ev);
});

// ---- which vessel, which thing ----------------------------------------------------------------------------

const CANDIDATES = {
  steep: (g) => g.items.filter(canSteep),
  add: (g) => g.items.filter(canAdd),
  touch: (g) => g.items.filter((v) => liquidIn(v)?.doses || isFood(v)),
};
definePage('matter.which', {
  options: (g, e) => e.list.map((v, n) => ({ label: nameOf(v), kind: 'item', run: 'matter.whichDo', arg: n })),
});
defineRun('matter.which', (g, e, o, ev) => {
  const it = g.items[e.item];
  const list = CANDIDATES[o.arg]?.(g).filter((v) => v !== it) ?? [];
  if (!it || !list.length) return;
  if (list.length === 1) return DO[o.arg](g, it, list[0], ev);
  openEvent(g, { id: 'matter.which', title: nameOf(it), list, thing: it, act: o.arg, passages: paragraphs([T().which[o.arg === 'touch' ? 'touch' : o.arg === 'steep' ? 'vessel' : 'vessel']]) }, ev);
  g.event.parentEvent = e;
});
defineRun('matter.whichDo', (g, e, o, ev) => {
  const v = e.list?.[o.arg];
  if (!v || !g.items.includes(e.thing)) return;
  DO[e.act](g, e.thing, v, ev);
});
const DO = {
  steep(g, stone, v, ev) {
    v.stone = stone.key;
    removeItem(g, stone);
    say(g, T().log.steeped(nameOf(stone)), 'plain');
    endTurn(g, ev);
    after(g, v, ev);
  },
  add(g, thing, v, ev) {
    v.special = thing.key;
    if (thing.key === 'salt') useUp(g, thing);
    else removeItem(g, thing);
    say(g, T().log.added(nameOf(thing)), 'plain');
    endTurn(g, ev);
    after(g, v, ev);
  },
  touch(g, stone, v, ev) {
    const l = liquidIn(v);
    const parts = l?.doses ? dosesOf(l) : [];
    const food = isFood(v) ? KINDS.items[v.key]?.food : null;
    const words = parts.length
      ? parts.map((p) => `${T().color[p.color]} ${T().strength[p.strength]}`).join(', ')
      : food?.color ? `${T().color[food.color]} ${T().strength[food.weight] ?? ''}`.trim() : T().log.nothingIn;
    tell(g, T().log.holds(words));
    endTurn(g, ev);
    after(g, stone, ev);
  },
};

// ---- a vessel's own choices ---------------------------------------------------------------------------------

defineRun('matter.unsteep', (g, e, o, ev) => {
  const v = g.items[e.item];
  if (!v?.stone || !canCarry(g, v.stone)) return;
  const key = v.stone;
  delete v.stone;
  if (v.liquid) delete v.liquid.stone;
  gain(g, { key }, T().log.unsteeped(TEXT.items.thing[key]));
  endTurn(g, ev);
  after(g, v, ev);
});
// Water thins (rule 17): every dose becomes two, each a step weaker; a slight one is lost.
defineRun('matter.thin', (g, e, o, ev) => {
  const v = g.items[e.item];
  const l = v && liquidIn(v);
  if (!isEssence(l)) return;
  const cap = itemRow(v.key)?.doses ?? 0;
  const parts = partsOf(l).map((p) => ({ ...p, strength: weaker(p.strength) })).filter((p) => p.strength);
  const doses = Math.min(cap, l.doses * 2);
  v.liquid = parts.length ? liquidOf(parts, doses) : { what: 'shallowWater', color: 'light-blue', doses };
  say(g, T().log.thinned, 'plain');
  endTurn(g, ev);
  after(g, v, ev);
});

// ---- the rest: rubbed, in the eyes, in the mouth, pressed, mended, unwound, put on --------------------------

defineRun('matter.rub', (g, e, o, ev) => {
  const it = g.items[e.item];
  const torch = torchToRub(g);
  if (!it || !torch) return;
  // the lion herb: a spent torch burns again for 100 turns; the round fish: it shines as a torch
  // with no flame for 300 (record 57)
  const n = it.key === 'roundFish' ? C().coldTorch : 100;
  torch.burnt = Math.max(0, (torch.burnt ?? 0) - n);
  if (it.key === 'roundFish') torch.cold = g.turn + n;
  removeItem(g, it);
  say(g, T().log.rubbed, 'plain');
  endTurn(g, ev);
  after(g, torch, ev);
});
defineRun('matter.eyes', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  apply(g, g, { line: 'blind', does: 'lifts' });
  removeItem(g, it);
  endTurn(g, ev);
  after(g, null, ev);
});
// Breath moss held in the mouth halves a gas breathed, as a cloth mask does, for 100 turns.
defineRun('matter.mouth', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  ms(g).mouthUntil = g.turn + 100;
  removeItem(g, it);
  endTurn(g, ev);
  after(g, null, ev);
});
defineRun('matter.press', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  stanch(g, g);
  say(g, T().log.pressed, 'plain');
  if (it.key === 'cobweb') removeItem(g, it);
  endTurn(g, ev);
  after(g, it, ev);
});
defineRun('matter.mend', (g, e, o, ev) => {
  const it = g.items[e.item];
  const w = wornToMend(g);
  if (!it || !w) return;
  w.ruin--;
  removeItem(g, it);
  say(g, T().log.mended(nameOf(w)), 'plain');
  endTurn(g, ev);
  after(g, null, ev);
});
defineRun('matter.unwind', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  g.event = null;
  if (!quietTurns(g, 10, T().log.stopped, ev)) return;
  if (!g.items.includes(it)) return;
  it.key = 'thread';
});
// A leech put on by choice draws out the dose at work in you in its bad face, and takes 3 off the
// fullest seat, for 1 hp; full, it has drunk your colour (3.1).
defineRun('matter.putOn', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it) return;
  const bad = facesNow(g, g).find((f) => f.face === 'bad' && !f.fixed);
  if (bad) bad.until = g.turn;
  const fullest = ['tartar', 'gall', 'vapour'].reduce((a, b) => (residueOf(g, b) > residueOf(g, a) ? b : a), 'tartar');
  unload(g, fullest, 3);
  apply(g, g, { line: 'hp', does: 'takes', much: 1 }, { ev, by: 'world' });
  it.drank = { color: bad?.color ?? 'red', strength: 'plain' };
  endTurn(g, ev);
  after(g, it, ev);
});

