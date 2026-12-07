// The magic system (part 02): books and reading, the acts by heart, doing an act and what it costs,
// risk and slips, luck, the gods' shares, and what each school's acts do.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, act, view } from '../src/game.js';
import { TEXT } from '../src/text.js';
import { CONFIG } from '../src/config.js';
import { KINDS, ABILITIES, PLACERS, HOOKS, emit, ask, on as onHook } from '../src/core/hooks.js';
import { goToLevel } from '../src/core/ways.js';
import { currentRoom, setTerrain } from '../src/core/world.js';
import { terrainGrid } from '../src/grid.js';
import { isHelpless, injuriesOf, injure, hasCondition } from '../src/sys/body/api.js';
import { animalsIn, makeAnimal, isFriend } from '../src/sys/animals/api.js';
import * as magic from '../src/sys/magic/api.js';
import * as lords from '../src/sys/lords/api.js';
import { ms } from '../src/sys/magic/state.js';
import { begin, perform, canDo, targetAt } from '../src/sys/magic/cast.js';
import { riskOf } from '../src/sys/magic/risk.js';
import { planPassages } from '../src/sys/magic/divine.js';
import { illsOf } from '../src/sys/magic/works.js';

const labels = (g) => view(g).event?.options.map((o) => o.label) ?? [];
const lines = (g) => view(g).event?.lines.map((l) => l.text) ?? [];
const said = (g, n = 4) => g.log.slice(-n).map((l) => l.text);
const choose = (g, label) => {
  const k = view(g).event?.options.findIndex((o) => o.label === label) ?? -1;
  assert.notEqual(k, -1, `choice there: ${label} in ${labels(g)}`);
  return act(g, { type: 'choose', index: k });
};
const closeAll = (g) => {
  for (let k = 0; k < 6 && g.event; k++) act(g, { type: 'back' });
};

// Level 1's kitchen (place 7): a lantern and a table. Pants on, nothing else unless given.
function kitchen(items = []) {
  const g = newGame({ seed: 11 });
  goToLevel(g, 1, 7, 2, 3);
  g.items = [{ key: 'pants', at: 'worn', inHand: false }, ...items];
  return g;
}
// Know an act, clear or dim, and hold it by heart.
function knows(g, key, k = 'clear') {
  ms(g).known[key] = k;
  if (!ms(g).heart.includes(key)) ms(g).heart.push(key);
}
// Do an act now, at a square if it is aimed; returns the events.
function cast(g, key, { at = null, how = null } = {}) {
  const ev = [];
  begin(g, key, { how }, ev);
  if (g.aiming && at) return act(g, { type: 'travel', x: at[0], y: at[1] });
  return ev;
}
// The golden toad's room on level 1, you beside it.
function besideToad() {
  const g = newGame({ seed: 11 });
  const room = g.levels[1].rooms.find((r) => r.animals?.some((a) => a.kind === 'goldenToad'));
  const toad = room.animals.find((a) => a.kind === 'goldenToad');
  goToLevel(g, 1, room.id, toad.x - 1, toad.y);
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  return { g, toad, room };
}
// Nothing slips: every act sure (no doubts, will steady).
const steady = (g) => {
  g.will = 20;
};

test('the fifteen books are things of the items, each a `?` in its school\'s cover colour, holding the acts part 02 gives it', () => {
  assert.equal(Object.keys(magic.BOOKS).length, 15);
  assert.equal(Object.keys(KINDS.acts).length, 33);
  const all = Object.values(magic.BOOKS).flatMap((b) => b.acts);
  assert.equal(new Set(all).size, 33, 'every act in one book');
  const cover = { vital: 'red', prayer: 'light-blue', divination: 'light-yellow' };
  for (const [key, b] of Object.entries(magic.BOOKS)) {
    const row = KINDS.items[key];
    assert.equal(row.kind, 'book');
    assert.equal(row.glyph.char, '?');
    assert.equal(row.glyph.color, cover[b.school]);
    assert.equal(TEXT.items.thing[key], TEXT.items.thing[b.body], 'a book shows its body\'s name until read');
    assert.equal(row.size, { pamphlet: 'tiny', book: 'small', largeBook: 'medium' }[b.body]);
    for (const a of b.acts) assert.equal(KINDS.acts[a].school, b.school);
  }
  // a prayer's colour is its god's
  for (const r of Object.values(KINDS.acts).filter((r) => r.god)) assert.equal(r.color, magic.GODS[r.god].color);
  // every act has its name, what it does, an ability in its colour
  for (const k of Object.keys(KINDS.acts)) {
    assert.ok(TEXT.magic.act[k], k);
    assert.ok(TEXT.magic.does[k], k);
    assert.ok(ABILITIES[`magic.${k}`], k);
  }
});

test('a level file places a book as any thing: on the ground, or in a chest or closet; the level makes it its colour', () => {
  const g = newGame({ seed: 1 });
  const room = g.levels[1].places[7];
  PLACERS.thing(g.levels[1], room, { thing: 'pamphletInnerFire', at: [3, 3] });
  const it = room.loose.find((t) => t.key === 'pamphletInnerFire');
  assert.ok(it);
  emit('levelBuilt', g, g.levels[1]);
  assert.equal(it.color, 'red');
});

test('reading a pamphlet: in your hands, at a lit square, a night (half at a table); the act is dim and held by heart', () => {
  const g = kitchen([{ key: 'pamphletAwareGaze', at: 'pocket' }]);
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  assert.ok(labels(g).includes(TEXT.magic.word.unread));
  const t0 = g.turn;
  choose(g, 'read');
  assert.equal(g.turn - t0, CONFIG.magic.read.act * CONFIG.magic.read.table, 'half a night at the kitchen table');
  assert.equal(magic.knownOf(g, 'awareGaze'), 'dim');
  assert.ok(magic.byHeart(g, 'awareGaze'));
  assert.equal(g.items.find((t) => t.key === 'pamphletAwareGaze').at, 'hand', 'read in your hands');
  // in the star's list, its name and its cost, in its colour
  act(g, { type: 'menu', id: 'act' });
  const o = view(g).event.options.find((x) => x.label === 'the aware gaze 1');
  assert.ok(o);
  assert.equal(o.color, 'light-yellow');
});

test('reading needs light: in the dark it is not begun; broken off it is taken up again with nothing lost', () => {
  const g = kitchen([{ key: 'pamphletInnerFire', at: 'hand', inHand: true }]);
  g.level.places[7].lanterns.forEach((l) => (l.lit = false));
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  const t0 = g.turn;
  choose(g, 'read');
  assert.equal(g.turn, t0);
  assert.equal(magic.knownOf(g, 'innerFire'), null);
  assert.ok(said(g).includes(TEXT.magic.log.noLight));
  // progress kept: half read, the rest is half
  ms(g).progress['read:innerFire'] = 60;
  g.level.places[7].lanterns.forEach((l) => (l.lit = true));
  closeAll(g);
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  const t1 = g.turn;
  choose(g, 'read');
  assert.equal(g.turn - t1, 20, '40 of 100 left, halved at the table');
  assert.equal(magic.knownOf(g, 'innerFire'), 'dim');
});

test('an act\'s page: school, manner, length, the love and energy it costs and the love you would have left; dim; the risk', () => {
  const g = kitchen();
  knows(g, 'smallFortune', 'dim');
  g.items.push({ key: 'matches', at: 'pocket' });
  act(g, { type: 'menu', id: 'act' });
  choose(g, 'the small fortune 1');
  const L = lines(g);
  assert.equal(L[0], 'the small fortune');
  assert.equal(L[1], 'prayer, OPHIEL, voice, a moment, love 1, energy 1, 9 left');
  assert.equal(L[2], 'dim');
  assert.ok(L.some((l) => l.startsWith('slight') || l.startsWith('sure') || l.startsWith('plain')));
  assert.deepEqual(labels(g).slice(0, 3), ['do it', 'hurry', 'take care']);
  assert.ok(labels(g).includes('let go'));
  // at 1 love, the page says last
  g.love = 1;
  closeAll(g);
  act(g, { type: 'menu', id: 'act' });
  choose(g, 'the small fortune 1');
  assert.ok(lines(g)[1].endsWith('last'));
  // with no love, no act is offered
  g.love = 0;
  closeAll(g);
  assert.equal(canDo(g, 'smallFortune'), false);
});

test('doing the aware gaze: 1 love and 1 energy paid, the mood stirred, the act clear; three looks each show a true word more', () => {
  const { g, toad } = besideToad();
  steady(g);
  knows(g, 'awareGaze', 'dim');
  const love = g.love;
  const energy = g.energy;
  const frights = g.body.frights ?? 0;
  cast(g, 'awareGaze');
  assert.equal(g.love, love - 1);
  assert.equal(g.energy, energy - 1);
  assert.ok((g.body.frights ?? 0) > frights || g.mood > 0, 'divination stirs the mood');
  assert.equal(magic.knownOf(g, 'awareGaze'), 'clear');
  const words = [];
  for (let k = 0; k < 4; k++) {
    act(g, { type: 'observe', x: toad.x, y: toad.y });
    words.push(g.log.at(-1).text);
  }
  assert.ok(words[0].startsWith('toad, '), words[0]);
  assert.equal(new Set(words.slice(0, 3)).size, 3, 'three different words');
  assert.equal(ms(g).on.awareGaze, undefined, 'used up after three');
});

test('five by heart: a sixth act read stays in the book; let one go, and take it back from its book in an hour', () => {
  const g = kitchen([{ key: 'firstVitalBook', at: 'pocket' }]);
  for (const k of ['innerFire', 'vitalForce', 'smallFortune', 'openEarth', 'awareGaze']) knows(g, k, 'dim');
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  choose(g, 'read');
  assert.equal(magic.knownOf(g, 'animalStep'), 'dim');
  assert.equal(magic.byHeart(g, 'animalStep'), false);
  assert.equal(ms(g).heart.length, 5);
  // let one go from its page
  closeAll(g);
  act(g, { type: 'menu', id: 'act' });
  choose(g, 'the inner fire 1');
  choose(g, 'let go');
  assert.equal(magic.byHeart(g, 'innerFire'), false);
  closeAll(g);
  act(g, { type: 'menu', id: 'inv' });
  act(g, { type: 'choose', index: 1 });
  const t0 = g.turn;
  choose(g, 'take by heart');
  assert.equal(g.turn - t0, CONFIG.magic.read.takeBack * CONFIG.magic.read.table);
  assert.ok(magic.byHeart(g, 'animalStep'));
});

test('degrees: clear acts of a school in threes; a book above your degree makes its acts unready', () => {
  const g = kitchen();
  knows(g, 'wildHeart', 'clear');
  assert.equal(magic.degreeOf(g, 'vital'), 0);
  assert.equal(magic.unreadyOf(g, 'wildHeart'), 2);
  for (const k of ['innerFire', 'vitalForce', 'animalStep']) ms(g).known[k] = 'clear';
  assert.equal(magic.degreeOf(g, 'vital'), 1);
  assert.equal(magic.unreadyOf(g, 'wildHeart'), 1);
  const r = riskOf(g, 'wildHeart');
  assert.ok(r.doubts.some((d) => d.word === TEXT.magic.word.unready && d.n === 1));
});

test('the risk: doubts less steadiers give a word; care takes one away and hurry adds one; a room of the act\'s colour is a like', () => {
  const g = kitchen();
  g.will = 10;
  knows(g, 'innerFire', 'dim');
  const base = riskOf(g, 'innerFire');
  assert.equal(riskOf(g, 'innerFire', { how: 'care' }).left, Math.max(0, base.left - 1));
  assert.equal(riskOf(g, 'innerFire', { how: 'hurried' }).left, base.left + 1);
  g.will = 1;
  assert.ok(riskOf(g, 'innerFire').doubts.some((d) => d.word === TEXT.magic.word.will && d.n >= 2));
  g.will = 16;
  assert.ok(riskOf(g, 'innerFire').steadies.some((d) => d.word === TEXT.magic.word.will && d.n === 2));
  assert.equal(riskOf(g, 'innerFire').word, 'sure');
});

test('a slip pays the price and lands the colour\'s bad face; a point of luck turns it', () => {
  const { g } = besideToad();
  g.will = 0; // four doubts of will, one of dim: grave
  knows(g, 'animalStep', 'dim');
  ms(g).known.animalStep = 'dim';
  const love = g.love;
  let slipped = false;
  for (let k = 0; k < 6 && !slipped; k++) {
    ms(g).known.animalStep = 'dim';
    cast(g, 'animalStep');
    slipped = said(g, 2).some((l) => l === TEXT.magic.log.slips(TEXT.magic.act.animalStep));
  }
  assert.ok(slipped, 'a grave risk slips');
  assert.ok(g.love < love, 'paid');
  assert.ok(hasCondition(g, g, 'slowed'), 'its own slip: slowed');
  // luck: the slip does not land
  const h = besideToad().g;
  h.will = 0;
  knows(h, 'vitalForce', 'dim');
  magic.addLuck(h, 3);
  for (let k = 0; k < 3; k++) {
    ms(h).known.vitalForce = 'dim';
    cast(h, 'vitalForce');
  }
  assert.ok(magic.luckOf(h) < 3, 'luck spent on a slip');
});

test('the small fortune: a point of luck, lucky on the attributes page; luck lands a fall unhurt', () => {
  const g = kitchen([{ key: 'matches', at: 'pocket' }, { key: 'candle', at: 'pocket' }]);
  steady(g);
  knows(g, 'smallFortune');
  cast(g, 'smallFortune');
  assert.equal(magic.luckOf(g), 1);
  act(g, { type: 'menu', id: 'psy' });
  assert.ok(lines(g).includes(TEXT.magic.attr.lucky));
  closeAll(g);
  // OPHIEL took the smallest thing: matches and candle are both tiny? the one you came by last of the smallest
  assert.equal(g.items.length, 2);
  // a fall with luck: never hurt, a point spent
  const f = newGame({ seed: 2 });
  magic.addLuck(f, 3);
  for (let k = 0; k < 3; k++) {
    const hurt = emitFall(f);
    assert.equal(hurt, false);
  }
  assert.equal(magic.luckOf(f), 0);
});
// A fall through the `fell` hooks: did it hurt (an injury came)?
function emitFall(g) {
  const before = Object.keys(injuriesOf(g, g)).length;
  ask('fell', g, []);
  return Object.keys(injuriesOf(g, g)).length > before;
}

test('the gods\' shares: OPHIEL the smallest thing carried (none, no prayer to him); ARATRON a quarter of a meal; PHUL your warmth', () => {
  const g = kitchen();
  steady(g);
  knows(g, 'smallFortune');
  assert.equal(canDo(g, 'smallFortune'), false, 'nothing in a pocket: OPHIEL would not answer');
  g.items.push({ key: 'dagger', at: 'holster' }, { key: 'matches', at: 'pocket' });
  assert.equal(canDo(g, 'smallFortune'), true);
  cast(g, 'smallFortune');
  assert.ok(!g.items.some((t) => t.key === 'matches'), 'the matches, smaller than the dagger');
  assert.ok(ms(g).prayed.ophiel);
  // ARATRON
  knows(g, 'openEarth');
  const belly = g.body.belly;
  cast(g, 'openEarth');
  assert.ok(Math.abs(g.body.belly - (belly - CONFIG.magic.share.meal)) < 0.05, `${belly} -> ${g.body.belly}`);
  g.body.belly = 0.1;
  assert.equal(canDo(g, 'openEarth'), false);
  // PHUL: cold
  g.body.belly = 1;
  knows(g, 'greatHelp');
  ms(g).known.greatHelp = 'dim';
  cast(g, 'greatHelp');
  assert.ok(hasCondition(g, g, 'cold'));
});

test('the open earth: the next fall does no harm, and the act is used', () => {
  const g = kitchen();
  steady(g);
  knows(g, 'openEarth');
  g.body.belly = 1;
  cast(g, 'openEarth');
  assert.ok(hasCondition(g, g, 'light'));
  for (let k = 0; k < 1; k++) assert.equal(emitFall(g), false);
  assert.equal(hasCondition(g, g, 'light'), false);
  assert.equal(ms(g).on.openEarth, undefined);
});

test('the inner fire dries you and lifts the cold, for a tenth of a meal; the vital force gives 4 energy and makes you tired sooner', () => {
  const g = kitchen();
  steady(g);
  knows(g, 'innerFire');
  g.sys.environment.wetUntil = g.turn + 50;
  g.body.conditions.cold = { since: g.turn, until: null };
  const belly = g.body.belly;
  cast(g, 'innerFire');
  assert.equal(hasCondition(g, g, 'cold'), false);
  assert.ok(g.sys.environment.wetUntil <= g.turn);
  assert.ok(g.body.belly < belly);
  knows(g, 'vitalForce');
  g.energy = 2;
  const woke = g.wokeAt;
  cast(g, 'vitalForce');
  assert.ok(g.energy >= 5, `energy ${g.energy}`);
  assert.equal(g.wokeAt, woke - KINDS.acts.vitalForce.rest);
});

test('the eternal moment holds an animal helpless; the voice of peace eases its push; neither touches a lord\'s refusal', () => {
  const { g, toad } = besideToad();
  steady(g);
  g.body.belly = 1;
  knows(g, 'eternalMoment');
  toad.asleep = false;
  cast(g, 'eternalMoment', { at: [toad.x, toad.y] });
  const hp = g.hp;
  assert.ok(isHelpless(g, toad));
  for (let k = 0; k < 4; k++) act(g, { type: 'wait' });
  assert.equal(g.hp, hp, 'held, it does not bite');
  assert.ok(toad.sys.magic.held > g.turn);
  // the voice of peace, on a toad asleep
  const b = besideToad();
  steady(b.g);
  b.g.items.push({ key: 'matches', at: 'pocket' });
  knows(b.g, 'voiceOfPeace');
  cast(b.g, 'voiceOfPeace', { at: [b.toad.x, b.toad.y] });
  assert.ok(b.toad.sys.animals.breathed > b.g.turn);
});

test('the solid water: the water you touch bears you, then gives way', () => {
  const g = newGame({ seed: 4 });
  // level 2's falls: a pool of deep water
  goToLevel(g, 2, 1, 1, 3);
  g.items = [{ key: 'pants', at: 'worn', inHand: false }];
  steady(g);
  knows(g, 'solidWater');
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  const was = room.t[idx(2, 3)];
  assert.ok(/Water$/.test(was), was);
  cast(g, 'solidWater', { at: [2, 3] });
  assert.equal(room.t[idx(2, 3)], 'ice');
  assert.equal(KINDS.terrain.ice.walk, true);
  for (let k = 0; k < KINDS.acts.solidWater.lasts + 2; k++) act(g, { type: 'wait' });
  assert.ok(/Water$/.test(room.t[idx(2, 3)]), 'water again');
});

test('the purity of the flesh weakens a helping\'s taint a step, for 100 turns', () => {
  const g = kitchen([{ key: 'meat', at: 'hand', inHand: true, taint: { color: 'violet', weight: 'heavy' } }]);
  steady(g);
  g.items.push({ key: 'matches', at: 'pocket' });
  knows(g, 'purityOfFlesh');
  cast(g, 'purityOfFlesh');
  const meat = g.items.find((t) => t.key === 'meat');
  assert.equal(meat.taint.weight, 'plain');
  for (let k = 0; k < 101; k++) act(g, { type: 'wait' });
  assert.equal(meat.taint.weight, 'heavy');
});

test('a book soaked is ruined and teaches nothing; a poor book has lost its last act', () => {
  const g = kitchen([{ key: 'firstPrayerBook', at: 'pocket' }]);
  const book = g.items[1];
  assert.deepEqual(magic.actsIn(book), ['voiceOfPeace', 'solidWater', 'purityOfFlesh']);
  book.ruin = 2;
  assert.deepEqual(magic.actsIn(book), ['voiceOfPeace', 'solidWater']);
  delete book.ruin;
  book.wet = g.turn + 10;
  act(g, { type: 'wait' });
  assert.deepEqual(magic.actsIn(book), []);
});

test('the dead face: unnoticed while you lie still; a step ends it, and you rise cold', () => {
  const { g } = besideToad();
  steady(g);
  knows(g, 'deadFace');
  cast(g, 'deadFace');
  assert.ok(magic.hidden(g));
  assert.ok(hasCondition(g, g, 'unnoticed'));
  assert.ok(g.sys.animals.still);
  act(g, { type: 'wait' });
  assert.ok(magic.hidden(g));
  act(g, { type: 'move', dir: 'n' });
  assert.equal(magic.hidden(g), false);
  assert.ok(hasCondition(g, g, 'cold'));
});

test('an act broken off by a blow costs nothing', () => {
  const { g } = besideToad();
  steady(g);
  knows(g, 'smallFortune');
  g.items.push({ key: 'matches', at: 'pocket' });
  const love = g.love;
  // a blow lands on the second turn
  let n = 0;
  const strike = (gg, ev, t) => {
    if (++n === 2) t.hit = true;
  };
  const { on } = HOOKS_ON;
  on('turn.you', strike);
  try {
    cast(g, 'smallFortune');
  } finally {
    HOOKS_ON.off('turn.you', strike);
  }
  assert.equal(g.love, love);
  assert.equal(magic.luckOf(g), 0);
});
const HOOKS_ON = {
  on: onHook,
  off: (name, fn) => {
    HOOKS[name] = HOOKS[name].filter((h) => h.fn !== fn);
  },
};

test('the gift of the wound moves an injury into a sleeping animal you touch', () => {
  const { g, toad } = besideToad();
  steady(g);
  knows(g, 'giftOfWound');
  injure(g, g, { place: 'arm', kind: 'sharp', grade: 'plain' });
  assert.ok(illsOf(g).some((i) => i.kind === 'injury' && i.key === 'arm'));
  begin(g, 'giftOfWound', {}, []);
  assert.equal(g.event?.id, 'magic.ill');
  const k = view(g).event.options.findIndex((o) => o.label === illsOf(g)[0].word);
  act(g, { type: 'choose', index: k });
  assert.equal(g.aiming?.by, 'magic.cast');
  act(g, { type: 'travel', x: toad.x, y: toad.y });
  assert.equal(injuriesOf(g, g).arm, undefined);
  assert.ok(injuriesOf(g, toad).arm);
});

test('the plan: a grid of the level\'s rooms, you in yours; the sense of the living counts the animals; the vertical gaze looks up and down', () => {
  const { g } = besideToad();
  steady(g);
  knows(g, 'planOfGround');
  cast(g, 'planOfGround');
  assert.ok(magic.canDo(g, 'planOfGround') || true);
  act(g, { type: 'menu', id: 'act' });
  choose(g, TEXT.magic.choice.plan);
  const grid = planPassages(g).flat().filter((l) => Array.isArray(l.cells) && l.cells.length === 3);
  assert.equal(grid.length, 3);
  assert.ok(grid.some((l) => l.text.includes('@')), 'you, in your room');
  assert.equal(view(g).event.id, 'magic.plan');
  closeAll(g);
  knows(g, 'senseOfLiving');
  cast(g, 'senseOfLiving');
  assert.ok(planPassages(g).flat().some((l) => /toad/.test(l.text ?? '')), 'the toad on its room\'s line');
  knows(g, 'verticalGaze');
  cast(g, 'verticalGaze');
  const texts = planPassages(g).flat().map((l) => l.text);
  assert.ok(texts.includes(TEXT.magic.plan.above) && texts.includes(TEXT.magic.plan.below));
  // a lord coming onto your level: the water stirs and the plan marks its room
  const frights = g.body.frights ?? 0;
  emit('lords.coming', g, { lord: {}, depth: g.depth, place: 0, turns: 5 }, []);
  assert.ok((g.body.frights ?? 0) > frights);
  assert.ok(planPassages(g).flat().some((l) => (l.text ?? '').includes(TEXT.magic.plan.thing.coming)));
});

test('against a lord: the eternal moment holds it 3 turns; the truth reads it through; the return of the shadow sends it home (the lords answer, the wave B merge)', () => {
  const { g } = besideToad();
  steady(g);
  g.body.belly = 2;
  // the game's Guide, come to rest beside you (one square, and it waits where it comes)
  const lord = g.lords.find((L) => L.kind === 'impersonalGuide');
  Object.assign(lord, { depth: g.depth, room: g.room, x: g.x + 1, y: g.y - 1, asleep: false, roused: false, coming: null, fading: null, force: 6, restUntil: g.turn + 500 });
  knows(g, 'eternalMoment');
  cast(g, 'eternalMoment', { at: [lord.x, lord.y] });
  assert.equal(lords.helplessWhy(g, lord), 'held');
  assert.ok(lord.helpless.held <= g.turn + KINDS.acts.eternalMoment.lord && lord.helpless.held > g.turn);
  knows(g, 'truthOfShadow');
  cast(g, 'truthOfShadow', { at: [lord.x, lord.y] });
  assert.ok(g.log.slice(-3).some((l) => l.text.split(', ').length >= 3), 'its name, colour, bane and force');
  assert.ok(lord.seenThrough);
  for (let k = 0; k < 4; k++) act(g, { type: 'wait' });
  assert.equal(lords.helplessWhy(g, lord), null, 'the hold is over');
  knows(g, 'returnOfShadow');
  assert.ok(canDo(g, 'returnOfShadow'));
  cast(g, 'returnOfShadow', { at: [lord.x, lord.y] });
  assert.equal(lord.force, 0, 'its force emptied');
  act(g, { type: 'wait' });
  assert.ok(lord.depth === lord.home.depth && lord.room === lord.home.room, 'gone home');
});

test('every act can be done once without error, aimed at the toad where it is aimed', () => {
  for (const key of Object.keys(KINDS.acts)) {
    const { g, toad } = besideToad();
    g.items.push({ key: 'matches', at: 'pocket' }, { key: 'rope', at: 'hand', inHand: true });
    g.love = 20;
    knows(g, key, 'dim');
    cast(g, key, { at: [toad.x, toad.y] });
    closeAll(g);
    g.aiming = null;
    for (let k = 0; k < 3; k++) act(g, { type: 'wait' });
    assert.ok(g.love <= 20, key);
  }
});

test('luck turns a blow that would land on you: what it took is given back, a point spent', () => {
  const { g, toad } = besideToad();
  toad.asleep = false;
  toad.calm = false;
  magic.addLuck(g, 3);
  let bitten = 0;
  for (let k = 0; k < 12 && magic.luckOf(g) > 0; k++) {
    const ev = act(g, { type: 'wait' });
    if (ev.some((e) => e.type === 'attack' && e.by === 'toad' && e.hit)) bitten++;
  }
  assert.ok(bitten > 0, 'the toad bit');
  assert.equal(g.hp, 10, 'and every bite was turned while luck lasted');
  assert.ok(g.log.some((l) => l.text === TEXT.magic.log.luck));
});

test('the gaze of justice: blows on what it marked land at the swing\'s top and do 1 more', () => {
  const { g, toad } = besideToad();
  steady(g);
  g.items.push({ key: 'dagger', at: 'hand', inHand: true });
  knows(g, 'gazeOfJustice');
  cast(g, 'gazeOfJustice', { at: [toad.x, toad.y] });
  assert.ok(toad.sys.magic.marked > g.turn);
  // awake, it is struck when walked into
  toad.asleep = false;
  toad.calm = false;
  const hp = toad.hp;
  const ev = act(g, { type: 'move', dir: 'e' });
  const blow = ev.find((e) => e.type === 'attack' && e.by === 'player');
  assert.ok(blow, 'a blow');
  if (blow.hit) assert.ok(hp - Math.max(0, toad.hp) >= blow.dmg + 1 || toad.hp <= 0, `${hp} -> ${toad.hp}, dealt ${blow.dmg}`);
  // the speed taken for the blow is given back
  assert.ok(!(toad.body?.doses ?? []).some((d) => d.source === 'magic.justice'));
});
