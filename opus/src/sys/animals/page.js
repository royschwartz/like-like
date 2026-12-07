// The animal's page (part 03 rule 57), opened by walking into an animal that is not against you
// (rule 26): titled with its name, underlined, lower case; what you can read of its states in single
// words; what you have learned of it, single words under plain labels (his to replace, question
// 11); and the choices that are possible now. And your three abilities that come of animals (rule
// 58): shout, lie still (learned from the fox), mud coat (learned from the inner beast).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { chebyshev } from '../../path.js';
import { KINDS, defineAbility, definePage, defineRun, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { openEvent, prose } from '../../core/pages.js';
import { attack, apply, eat, weaponInHand, blowKind, isKnockedOut } from '../body/api.js';
import { gain, canCarry, removeItem, nameOf as itemName, kindOf as itemKind, freeAnimal } from '../items/api.js';
import { st, gs, rs, NATURES } from './state.js';
import { row, fright, trustMore, isFriend, HOSTILE } from './mind.js';
import { makeNoise, tell, shownName } from './blows.js';
import { animalsIn, animalsOf, defineAnimalPage, isHostile, wordsOf, doingOf, groundAt } from './animal.js';
import { goTo, roomsNear } from './move.js';

const T = () => TEXT.animals;
const C = () => CONFIG.animals;
const today = (g) => Math.floor(g.turn / C().day);
const pageAnimal = (g, e) => animalsIn(currentRoom(g)).find((a) => a.id === e?.animal) ?? null;
const foodCarried = (g) => g.items.find((it) => itemKind(it.key) === 'food') ?? null;

// What you can read of its states, in single words; then what you have learned of its kind.
function passagesOf(g, a) {
  const P = T().page;
  const room = currentRoom(g);
  const s = st(a);
  const words = [...wordsOf(g, room, a)];
  words.push(doingOf(g, a));
  if (isFriend(a)) words.push(T().state.friendly);
  const out = [[prose(P.list([...new Set(words)]))]];
  const seen = gs(g).seen[a.kind] ?? {};
  const R = row(a);
  const named = (keys) => keys.map((k) => T().name[k] ?? k).filter(Boolean);
  const lines = [];
  if (seen.does && R.act) lines.push(P.label(P.does, T().act[R.act] ?? R.act));
  if (seen.eats) lines.push(P.label(P.eats, P.list([...new Set((R.day?.foods ?? []).map((f) => T().foods[f] ?? f))])));
  if (seen.fears && R.fears?.length) lines.push(P.label(P.fears, P.list(named(R.fears))));
  if (seen.keeps && (R.plays?.length || R.cuddles?.length)) lines.push(P.label(P.keeps, P.list([...new Set(named([...(R.plays ?? []), ...(R.cuddles ?? [])]))])));
  if (seen.hurt && R.remedy) lines.push(P.label(P.hurt, T().remedy[R.remedy] ?? R.remedy));
  if (seen.gives && R.friend) lines.push(P.label(P.gives, T().gift[R.friend]));
  for (const l of lines) out.push([prose(l)]);
  if (s.carried?.length || a.carries?.length) gs(g).seen[a.kind] = seen;
  return out;
}

export function openAnimal(g, a, ev) {
  gs(g).known[a.kind] = true;
  openEvent(g, { id: 'animal', title: T().name[a.kind] ?? shownName(g, a), passages: passagesOf(g, a), animal: a.id, color: row(a).color }, ev);
}
defineAnimalPage('animal', openAnimal);

// What it carries that you may take: when it lets you (a friend, or knocked out).
const takeable = (g, a) => (isFriend(a) || st(a).knockedOut || isKnockedOut(g, a) ? a.carries ?? [] : []);

definePage('animal', {
  fright: CONFIG.animals.pageFright,
  options: (g, e) => {
    const a = pageAnimal(g, e);
    if (!a) return [];
    const R = row(a);
    const s = st(a);
    const X = T().choice;
    const out = [{ label: X.strike, kind: 'action', run: 'animals.strike' }];
    if (foodCarried(g) && !s.knockedOut) out.push({ label: X.feed, kind: 'action', run: 'animals.feed' });
    if (!isHostile(a) && !['flee', 'panic'].includes(s.stance) && !s.knockedOut) out.push({ label: X.touch, kind: 'action', run: 'animals.touch' });
    // what it bore at the birth of the seed (part 02) was its next ~1000 turns' (the wave B merge)
    const content = s.content === today(g) && !((s.bornUntil ?? -1) > g.turn);
    if (R.friend === 'milk' && isFriend(a) && content && s.giftDay !== today(g)) out.push({ label: X.milk, kind: 'action', run: 'animals.gift', arg: 'milk' });
    if (R.friend === 'shear' && isFriend(a) && content && s.giftDay !== today(g) && weaponInHand(g) && blowKind(g) === 'sharp') out.push({ label: X.shear, kind: 'action', run: 'animals.gift', arg: 'fleece' });
    if (s.caught) out.push({ label: X.free, kind: 'action', run: 'animals.free' });
    takeable(g, a).forEach((it, i) => out.push({ label: X.take(itemName(it) ?? it.key), kind: 'action', run: 'animals.take', arg: i }));
    if (R.nature === 'greatFish' && s.onBank > g.turn) out.push({ label: X.seize, kind: 'action', run: 'animals.seize' });
    if (R.nature === 'circularSerpent' && weaponInHand(g) && blowKind(g) === 'sharp' && (s.cuts ?? 0) < 2) out.push({ label: X.cutMeat, kind: 'action', run: 'animals.cutMeat' });
    return out;
  },
});

// Strike: the page closes and you strike it, as walking into it would.
defineRun('animals.strike', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  g.event = null;
  if (a) attack(g, currentRoom(g), a, ev);
  endTurn(g, ev);
});

// Feed: the first food you carry, from your hand (rule 27): it eats; a meal of yours is trust (its
// favourite twice); it ends a wrong; what was in the food lands on it (tasting by another mouth).
defineRun('animals.feed', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  const it = foodCarried(g);
  g.event = null;
  if (!a || !it) return;
  const s = st(a);
  if (['flee', 'panic'].includes(s.stance) || (row(a).temper === 'shy' && !isFriend(a))) {
    fright(g, a, 1, g);
    say(g, T().log.noFood, 'plain');
    endTurn(g, ev);
    return;
  }
  removeItem(g, it);
  a.ate = (a.ate ?? 0) + 1;
  a.eating = true;
  s.ateDay = today(g);
  s.fedAt = g.turn;
  s.wronged = null;
  trustMore(g, a, row(a).favourite === it.key ? 2 : 1);
  if (it.taint?.color) apply(g, a, { line: 'taint', does: 'adds', much: it.taint.weight ?? 'slight', color: it.taint.color }, { ev, by: g });
  (gs(g).seen[a.kind] ??= {}).eats = true;
  say(g, T().log.fed(shownName(g, a)), 'good');
  NATURES[row(a).nature]?.fed?.(g, g.level.places[a.room], a, ev);
  ev.push({ type: 'feed', x: a.x, y: a.y });
  endTurn(g, ev);
});

// Touch: it lets you; a point of fear goes; with a friend, it is the cuddling of part 05. The small
// toad poisons a bare hand.
defineRun('animals.touch', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  g.event = null;
  if (!a) return;
  const s = st(a);
  s.fear = Math.max(0, (s.fear ?? 0) - 1);
  if (isFriend(a)) s.companyDay = today(g);
  say(g, T().log.touched(shownName(g, a)), 'plain');
  for (const fx of row(a).touch ?? []) {
    const { else: instead, ...effect } = fx;
    if (!apply(g, g, effect, { ev, by: a }).took && instead) apply(g, g, instead, { ev, by: a });
  }
  endTurn(g, ev);
});

// A friend's gift, once a day, on a day it is content (rule 41): the goat's milk, the sheep's
// fleece. Into your hands or a pocket as items has it; otherwise the gift is said and left lying.
defineRun('animals.gift', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  g.event = null;
  if (!a) return;
  st(a).giftDay = today(g);
  (gs(g).seen[a.kind] ??= {}).gives = true;
  const key = o.arg;
  if (KINDS.items[key] && canCarry(g, key)) gain(g, { key, of: a.kind }, o.arg === 'milk' ? T().log.milked : T().log.sheared, 'good');
  else say(g, o.arg === 'milk' ? T().log.milked : T().log.sheared, 'good');
  endTurn(g, ev);
});

// Free it from a trap or a tangle: three meals of trust at once (rule 37).
defineRun('animals.free', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  g.event = null;
  if (!a) return;
  st(a).caught = false;
  freeAnimal(a, g.level.places[a.room]);
  trustMore(g, a, CONFIG.animals.freed);
  say(g, T().log.freed(shownName(g, a)), 'good');
  endTurn(g, ev);
});

// Take what it carries, where it lets you.
defineRun('animals.take', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  const it = a ? takeable(g, a)[o.arg] : null;
  if (!it) return;
  if (!canCarry(g, it.key)) return say(g, TEXT.items.log.handsFull, 'plain');
  a.carries.splice(a.carries.indexOf(it), 1);
  gain(g, { ...it }, TEXT.items.log.take(itemName(it)));
  e.passages = passagesOf(g, a);
});

// Seize the great fish lying on the bank (record 54): on land it is helpless.
defineRun('animals.seize', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  g.event = null;
  if (!a) return;
  const s = st(a);
  s.knockedOut = g.turn + CONFIG.animals.knockedOutFor;
  (a.body ??= {}).conditions ??= {};
  a.body.conditions.knockedOut = { since: g.turn, until: s.knockedOut };
  say(g, T().log.seized(shownName(g, a)), 'good');
  endTurn(g, ev);
});

// Cut meat from the circular serpent (record 66): a meal, and its wound closes in 100 turns; every
// second meal a grade of vapour (part 08's madness).
defineRun('animals.cutMeat', (g, e, o, ev) => {
  const a = pageAnimal(g, e);
  g.event = null;
  if (!a) return;
  const s = st(a);
  s.cuts = (s.cuts ?? 0) + 1;
  s.cutAt ??= g.turn;
  s.meals = (s.meals ?? 0) + 1;
  eat(g, { meals: 1, color: 'black', weight: 'slight', source: 'circularSerpent' }, ev);
  if (s.meals % 2 === 0) apply(g, g, { line: 'taint', does: 'adds', much: 4, color: 'light-blue', source: 'circularSerpent' }, { ev, by: a });
  say(g, T().log.cutMeat, 'plain');
  endTurn(g, ev);
});

// ---- your abilities from animals (rule 58) ----------------------------------------------------------

// Shout (red, under the star): loud; a fright to every animal that hears it in your room; in the
// next rooms the curious and the hunting come; a horse that is your friend comes from anywhere in
// its range; the fish of music comes within 10 turns. Not with your voice gone.
// It would do something: an animal of a kind that fears and hears (not the golden toad, whose
// brain is the built one) in your room or the next, or a friend that comes to it on your level.
const animalsNear = (g) => {
  const near = roomsNear(g.level, g.room, 1);
  return animalsOf(g.level).some((a) => row(a).brain === 'beast' && (near.has(a.room) || (isFriend(a) && row(a).nature === 'horse')));
};
defineAbility({
  id: 'animals.shout',
  color: 'red',
  order: 880,
  row: false,
  offered: (g) => !!g.level && !(gs(g).mute > g.turn) && animalsNear(g),
  label: () => T().ability.shout,
  run: (g, ev) => {
    if (gs(g).mute > g.turn) return say(g, T().log.noVoice, 'plain');
    say(g, T().log.shout, 'plain');
    const room = currentRoom(g);
    makeNoise(g, room, g.x, g.y, CONFIG.animals.shoutLoud, ev);
    for (const a of animalsOf(g.level)) {
      const R = row(a);
      if ((R.nature === 'horse' && isFriend(a)) || (R.nature === 'fishOfMusic' && roomsNear(g.level, a.room, 2).has(g.room))) {
        st(a).mob = { room: g.room, x: g.x, y: g.y, until: g.turn + 10 };
        a.asleep = false;
      }
    }
    rs(room).sound = { turn: g.turn, x: g.x, y: g.y, shout: true };
    endTurn(g, ev);
  },
});

// Lie still (deep green), learned from seeing the fox lie as dead: you are loudness 0 and read as a
// carcass to whatever has not seen you move; it lasts until you act.
defineAbility({
  id: 'animals.lieStill',
  color: 'deep-green',
  order: 75,
  row: false,
  offered: (g) => !!gs(g).learned.lieStill && !gs(g).still,
  label: () => T().ability.lieStill,
  run: (g, ev) => {
    const G = gs(g);
    G.still = true;
    G.stillSince = g.turn;
    say(g, T().log.lieStill, 'plain');
    endTurn(g, ev);
  },
});
const STILL = new Set(['wait', 'observe', 'look', 'continue', 'stop', 'fullscreen', 'next']);
on('beforeAct', (g, a) => {
  const G = g.sys?.animals;
  if (!G?.still || !a) return;
  if (STILL.has(a.type) || (a.type === 'ability' && (a.id === 'wait' || a.id === 'animals.lieStill'))) return;
  G.still = false;
});

// Mud coat (deep green), learned from watching the inner beast: on mud, a coat at a time, two at
// most, each turning more blows (part 07's cover), until you are wet.
defineAbility({
  id: 'animals.mudCoat',
  color: 'deep-green',
  order: 76,
  row: false,
  offered: (g) => {
    const G = gs(g);
    if (!G.learned.mudCoat || (G.coats ?? 0) >= CONFIG.animals.mudCoats || !g.level) return false;
    const room = currentRoom(g);
    return groundAt(room, terrainGrid(room.t).idx(g.x, g.y)) === 'mud';
  },
  label: () => T().ability.mudCoat,
  run: (g, ev) => {
    const G = gs(g);
    G.coats = (G.coats ?? 0) + 1;
    apply(g, g, { line: 'cover', does: 'adds', much: 15, long: { dose: 500 }, source: `mudCoat${G.coats}` }, { ev });
    say(g, T().log.mudCoat, 'plain');
    endTurn(g, ev);
  },
});

// Your steps, for what hears them (rule 13), and how long you have stood still (an ambush).
on('stepped', (g, room, x, y) => {
  const G = gs(g);
  G.lastStep = { turn: g.turn, x, y, room: room.id };
  G.moved = g.turn;
});
on('enterRoom', (g) => {
  const G = gs(g);
  G.lastStep = { turn: g.turn, x: g.x, y: g.y, room: g.room };
  G.moved = g.turn;
});
on('enterLevel', (g) => {
  gs(g).moved = g.turn;
});

export { HOSTILE, chebyshev, goTo };
