// Tools and their choices on an item's page (part 07 rules 23, 42, 60 to 67): mending, rags, making
// a torch, tending, the filter, the flute, salt; and the choices of lights, the rope and the
// battery, which their own modules leave to this one (their pages are made before them).
//
// Mending (rule 23): a whetstone lifts a blade a step in 10 turns; a sewing kit clothing, a bag or a
// book in 20, from ruined too, to poor; tape anything but a blade, glass, rope or a book in 5, from
// broken too, to poor; four uses each. Rope is never mended. A shirt or pants cut with a blade give
// 2 rags and are ruined; a rag, a club or a used-up torch, and a fill of oil or a dose of alcohol
// make a torch in 5 turns. A bandage or a rag tends a wound and a pill eases an injury: part 08's
// lines (bleeding; weakness, 200 turns) through body's `apply`, used up only if it took. A filter
// gives a gas mask 200 turns more. The flute is played a turn at a time, loudly. A handful of salt
// keeps a piece of meat four times as long (`salted`, life's to read).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { definePage, defineRun, emit } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { noise } from '../../core/world.js';
import { openEvent, paragraphs } from '../../core/pages.js';
import { apply } from '../body/api.js';
import { atOf, gain, hasTag, isClothing, nameOf, placeFor, placeOn, removeItem, rowOf } from './carry.js';
import { conditionOf, endsRuined, gone, hasCondition, LAST } from './condition.js';
import { refreshItem } from './pages.js';
import { addItemChoices, addMoreLines } from './registry.js';
import { bladeCarried, canCut, canJoin, cutRope, joinRope } from './rope.js';
import { canFill, canLight, fillLamp, lightIt, putOut, oilCarried } from './light.js';
import { chargesOf, lightsOf } from './machines.js';
import { liquidIn } from './vessels.js';

const I = () => TEXT.items.item;
const usesOf = (it) => it.uses ?? rowOf(it.key)?.uses ?? 1;
const useUp = (g, it) => {
  it.uses = usesOf(it) - 1;
  if (it.uses <= 0) removeItem(g, it);
};
const work = (g, ev, turns) => {
  for (let k = 0; k < turns; k++) if (endTurn(g, ev).died) return false;
  return true;
};

// ---- the battery's lights, a light's and the rope's choices ----------------------------------------

addMoreLines((it) => (it.key === 'battery' ? [{ text: lightsOf(chargesOf(it)) }] : []));

addItemChoices(20, (g, e, it) => {
  const out = [];
  if (rowOf(it.key)?.light || rowOf(it.key)?.fuse) {
    if (atOf(it) === 'hand' && canLight(g, it)) out.push({ label: I().light, kind: 'action', run: 'lightHeld' });
    if (it.lit && rowOf(it.key)?.light) out.push({ label: I().putOut, kind: 'action', run: 'putOut' });
    if (canFill(g, it)) out.push({ label: I().fill, kind: 'action', run: 'fillLamp' });
  }
  // a whole rope, with a blade to cut it (December 3); two pieces tied into one
  if (canCut(g, it)) out.push({ label: I().cut, kind: 'action', run: 'cut' });
  if (canJoin(g, it)) out.push({ label: I().join, kind: 'action', run: 'join' });
  return out;
});
defineRun('lightHeld', (g, e, o, ev) => {
  g.event = null;
  lightIt(g, ev);
});
defineRun('putOut', (g, e) => {
  putOut(g, g.items[e.item]);
  refreshItem(g, e);
});
defineRun('fillLamp', (g, e, o, ev) => {
  fillLamp(g, g.items[e.item], ev);
  refreshItem(g, e);
});
defineRun('cut', (g, e, o, ev) => cutRope(g, e.item, ev));
defineRun('join', (g, e, o, ev) => joinRope(g, e.item, ev));

// ---- mending ----------------------------------------------------------------------------------

// What a mending thing lifts a step: whether `t` can be mended by `tool` now.
function mends(tool, t) {
  if (!hasCondition(t.key) || !(t.ruin > 0)) return false;
  const row = rowOf(t.key);
  if (t.key === 'rope' || row?.climbs) return false; // rope is never mended
  switch (rowOf(tool.key)?.mends) {
    case 'whetstone':
      return hasTag(t.key, 'blade') && !gone(t);
    case 'sewingKit':
      return isClothing(t.key) || row.kind === 'book' || (row.kind === 'pack' && endsRuined(t.key));
    case 'tape':
      return !hasTag(t.key, 'blade') && !row.glass && row.kind !== 'book';
    default:
      return false;
  }
}
const MEND_WORD = { whetstone: 'sharpen', sewingKit: 'sew', tape: 'tape' };
addItemChoices(50, (g, e, it) => {
  const kind = rowOf(it.key)?.mends;
  if (!kind || !g.items.some((t) => t !== it && mends(it, t))) return [];
  return [{ label: I()[MEND_WORD[kind]], kind: 'action', run: 'mendWhich' }];
});
definePage('mendWhich', {
  options: (g, e) => {
    const tool = g.items[e.tool];
    return tool ? g.items.flatMap((t, k) => (t !== tool && mends(tool, t) ? [{ label: nameOf(t), kind: 'item', run: 'mend', arg: k }] : [])) : [];
  },
});
defineRun('mendWhich', (g, e, o, ev) => {
  openEvent(g, { id: 'mendWhich', tool: e.item, title: nameOf(g.items[e.item]), passages: paragraphs([TEXT.items.which.mend]) }, ev);
  g.event.parentEvent = e;
});
defineRun('mend', (g, e, o, ev) => {
  const tool = g.items[e.tool];
  const t = g.items[o.arg];
  if (!tool || !t || !mends(tool, t)) return;
  g.event = null;
  // from broken or ruined, to poor; else a step
  t.ruin = t.ruin >= LAST ? LAST - 1 : t.ruin - 1;
  if (!t.ruin) delete t.ruin;
  const kind = rowOf(tool.key).mends;
  useUp(g, tool);
  say(g, TEXT.items.log.mended(nameOf(t), conditionOf(t)), 'plain');
  work(g, ev, CONFIG.items.mend[kind]);
});

// ---- rags and a torch ---------------------------------------------------------------------------

const RAGGED = new Set(['shirt', 'pants']);
addItemChoices(55, (g, e, it) => (RAGGED.has(it.key) && atOf(it) !== 'worn' && !gone(it) && bladeCarried(g) ? [{ label: I().rags, kind: 'action', run: 'rags' }] : []));
defineRun('rags', (g, e, o, ev) => {
  const it = g.items[e.item];
  if (!it || !bladeCarried(g)) return;
  g.event = null;
  it.ruin = LAST;
  say(g, TEXT.items.log.rags, 'plain');
  // the first rag taken is said; the rest come with it, unsaid (two lines an action: wave A merge)
  for (let k = 0; k < CONFIG.items.rags.per; k++) {
    if (k === 0) gain(g, { key: 'rag' }, TEXT.items.log.take(TEXT.items.thing.rag));
    else placeOn(g, { key: 'rag' }, placeFor(g, 'rag') ?? 'kept');
  }
  endTurn(g, ev);
});

// A torch made from a rag: a used-up torch or a club to bind it on, and a fill of oil or a dose of
// alcohol to soak it in.
const stickFor = (g) => g.items.find((s) => (s.key === 'club' && !gone(s)) || (s.key === 'torch' && (s.burnt ?? 0) >= CONFIG.items.torch.burns)) ?? null;
const fuelFor = (g) => oilCarried(g) ?? g.items.find((v) => liquidIn(v)?.what === 'alcohol' && liquidIn(v).doses > 0) ?? null;
addItemChoices(56, (g, e, it) => (it.key === 'rag' && stickFor(g) && fuelFor(g) ? [{ label: I().makeTorch, kind: 'action', run: 'makeTorch' }] : []));
defineRun('makeTorch', (g, e, o, ev) => {
  const rag = g.items[e.item];
  const stick = stickFor(g);
  const fuel = fuelFor(g);
  if (!rag || !stick || !fuel) return;
  g.event = null;
  removeItem(g, rag);
  if (fuel.key === 'lampOil') fuel.fills = (fuel.fills ?? rowOf('lampOil').fills) - 1;
  else {
    const l = liquidIn(fuel);
    fuel.liquid = l.doses > 1 ? { ...l, doses: l.doses - 1 } : null;
  }
  // the stick is a fresh torch
  stick.key = 'torch';
  delete stick.burnt;
  delete stick.ruin;
  delete stick.lit;
  say(g, TEXT.items.log.madeTorch, 'plain');
  work(g, ev, CONFIG.items.makeTorch.turns);
});

// ---- tending, the filter, the flute, salt --------------------------------------------------------

const TEND_WORD = { bandage: 'bandage', rag: 'bandage', pills: 'takePill' };
addItemChoices(60, (g, e, it) => (rowOf(it.key)?.tend ? [{ label: I()[TEND_WORD[it.key] ?? 'bandage'], kind: 'action', run: 'tend' }] : []));
defineRun('tend', (g, e, o, ev) => {
  const it = g.items[e.item];
  const tend = rowOf(it?.key)?.tend;
  if (!tend) return;
  const took = tend.map((eff) => apply(g, g, { ...eff, source: eff.source ?? it.key }, { ev }).took).some(Boolean);
  if (!took) return say(g, TEXT.items.log.nothing, 'plain');
  if (rowOf(it.key).count) {
    it.count = (it.count ?? rowOf(it.key).count) - 1;
    if (it.count <= 0) removeItem(g, it);
  } else removeItem(g, it);
  g.event = e.parentEvent ?? null;
  endTurn(g, ev);
});

const maskFor = (g) => g.items.find((m) => m.key === 'gasMask' && !gone(m)) ?? null;
addItemChoices(62, (g, e, it) => (it.key === 'filter' && maskFor(g) ? [{ label: I().fitFilter, kind: 'action', run: 'fitFilter' }] : []));
defineRun('fitFilter', (g, e) => {
  const it = g.items[e.item];
  const mask = maskFor(g);
  if (!it || !mask) return;
  mask.filter = rowOf('gasMask').filter;
  removeItem(g, it);
  g.event = e.parentEvent ?? null;
});

addItemChoices(64, (g, e, it) => (rowOf(it.key)?.work?.includes('play') ? [{ label: I().play, kind: 'action', run: 'play' }] : []));
defineRun('play', (g, e, o, ev) => {
  say(g, TEXT.items.log.played, 'plain');
  noise(g, { room: g.room, x: g.x, y: g.y, loud: CONFIG.items.flute.loud }, ev);
  ev.push({ type: 'music' });
  emit('body.music', g); // music ends the dance (the body's; wave A merge)
  endTurn(g, ev);
});

// Salt on a piece of meat (a row of life's that says `meat`), a handful a piece.
const unsalted = (g) => g.items.find((m) => rowOf(m.key)?.meat && !m.salted) ?? null;
addItemChoices(66, (g, e, it) => (it.key === 'salt' && unsalted(g) ? [{ label: nameOf(it), kind: 'action', run: 'saltMeat' }] : []));
defineRun('saltMeat', (g, e) => {
  const salt = g.items[e.item];
  const meat = unsalted(g);
  if (!salt || !meat) return;
  meat.salted = true;
  salt.count = (salt.count ?? rowOf('salt').count) - 1;
  if (salt.count <= 0) removeItem(g, salt);
  refreshItem(g, e);
});
