// The golden toad: the first kind of animal (KINDS.creatures.goldenToad), and the 'toad' brain, the
// built one. Asleep, walking into it opens its page and its song; awake and against you, it chases
// and bites, and walking into it is a blow. Woken by you (its song, a blow, noise) it is hostile,
// whatever it was about, and stays awake until it has not seen you for its kind's `sleepsAfter`
// turns ("it should take much longer for monsters to fall asleep again", decision 193). With a day
// of its own (life's day.js) it wakes by itself when it is hungry, calm, and reads "awake" or
// "eating".

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { NEIGHBOURS, isStep } from '../../path.js';
import { chance, pick } from '../../rng.js';
import { definePage, defineRun } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { los } from '../../fov.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, masks, mayStand } from '../../core/world.js';
import { openEvent, prose, paragraphs } from '../../core/pages.js';
import { attack, harm, spend, isSpent, isHelpless, lags } from '../body/api.js';
import { wearWorn } from '../items/api.js';
import { lives, stirs, calmDown, liveOn } from '../life/api.js';
import { stepToward } from './move.js';
import { rowOf, nameOf, hitChance, wakeAnimal, defineBrain, defineAnimalPage, animalsIn } from './animal.js';
import { answer } from './blows.js';

// Its bite: it lands with its chance, for its blow's harm, and costs it a breath (part 08 B2).
// Spent (after eight bites), it is feeble: the bite costs nothing, lands half as often and does 1
// (B5). You lying helpless, it always lands (A11).
function bites(g, a, ev) {
  const feeble = isSpent(g, a);
  const roll = chance(g.rng, feeble ? hitChance(a) * CONFIG.body.swing.spent : hitChance(a));
  const hit = roll || isHelpless(g, g);
  if (!feeble) spend(g, a, CONFIG.body.effort.blow, 'blow');
  else (a.body ??= {}).actedAt = g.turn;
  const dmg = hit ? (feeble ? Math.min(rowOf(a).blow.much, CONFIG.body.swing.spentHarm) : rowOf(a).blow.much) : 0;
  ev.push({ type: 'attack', by: a.kind === 'goldenToad' ? 'toad' : a.kind, x: g.x, y: g.y, hit, dmg });
  const toad = a.kind === 'goldenToad';
  // Two lines an action at most (decision 83): a bite in an action that has said them goes unsaid
  // (a slow step's second turn), and so does every bite while you lie collapsed.
  // Said as a line about it: "it" right after your blow at it (blows.js answer).
  if (!hit) {
    answer(g, a, toad ? TEXT.animals.log.toadMisses : TEXT.animals.log.misses(nameOf(a)), TEXT.animals.log.itMisses, 'plain');
    return false;
  }
  // The blow that kills you says only that you die: two statuses at most.
  if (g.hp - dmg > 0) {
    answer(g, a, toad ? TEXT.animals.log.toadHits(dmg) : TEXT.animals.log.hits(nameOf(a), dmg), TEXT.animals.log.itHits(dmg), 'bad');
    wearWorn(g, CONFIG.items.wears.struck);
  }
  harm(g, g, { much: dmg, kind: rowOf(a).blow.kind, by: a }, ev);
  return true;
}

// The 'toad' brain, in whatever room it is. Asleep, it does nothing: only its page, a blow, noise
// or (with a day of its own) hunger wakes it. Calm, it goes about its day. Hostile, it comes for
// you while it can see you, and bites when it is beside you; out of sight it goes to where it last
// saw you, then wanders. Returns true if it hit you.
defineBrain('toad', (g, room, a, ev) => {
  const H = rowOf(a).hostile;
  const here = room === currentRoom(g);
  const alive = lives(g, a);
  if (alive) stirs(g, a);
  if (!a.asleep && !a.calm && g.turn - (a.sawAt ?? g.turn) >= H.sleepsAfter) {
    a.stirred = false;
    a.lastSeen = null;
    if (alive) calmDown(a);
    else a.asleep = true;
  }
  if (a.asleep) return false;
  if (a.calm) {
    liveOn(g, room, a);
    return false;
  }
  const m = masks(g, room);
  if (here && los(m.opaque, a.x, a.y, g.x, g.y)) {
    a.lastSeen = { x: g.x, y: g.y };
    a.sawAt = g.turn;
    if (isStep(m.corner, a.x, a.y, g.x, g.y)) return bites(g, a, ev);
    // spent, it takes two turns to a step (B5)
    if (!lags(g, a)) stepToward(g, room, a, g.x, g.y);
    return false;
  }
  if (lags(g, a)) return false;
  if (a.lastSeen) {
    const moved = stepToward(g, room, a, a.lastSeen.x, a.lastSeen.y);
    if (!moved || (a.x === a.lastSeen.x && a.y === a.lastSeen.y)) a.lastSeen = null;
    return false;
  }
  // in a room you are not in, from its own chances, so it changes none of yours
  const rng = here ? g.rng : rngOf(g, 'life');
  if (chance(rng, H.wander)) {
    const options = NEIGHBOURS.map(([dx, dy]) => [a.x + dx, a.y + dy]).filter(
      ([x, y]) => isStep(m.corner, a.x, a.y, x, y) && mayStand(g, room, x, y, a),
    );
    if (options.length) [a.x, a.y] = pick(rng, options);
  }
  return false;
});

// The toad the page you are on was opened for, if it is still in the room.
const pageToad = (g, e) => animalsIn(currentRoom(g)).find((a) => a.id === e.animal) ?? null;

// Its page: its song is not heard yet: "listen more" brings it (December 2). "you cannot talk to
// it"; you can listen, and attack it.
export function openToad(g, a, ev) {
  openEvent(g, { id: 'toad', title: TEXT.animals.title.toad, passages: paragraphs(TEXT.animals.toad.opening), heard: 0, over: false, animal: a?.id ?? null }, ev);
}
defineAnimalPage('toad', openToad);
definePage('toad', {
  fright: CONFIG.body.mood.pages.toad,
  options: (g, e) => (e.over ? [] : [
    { label: TEXT.animals.toad.listen, kind: 'action', run: 'listen' },
    { label: TEXT.animals.toad.attack, kind: 'action', run: 'attack' },
  ]),
});

// The first listen: you get closer, and its first verse. Then the old song, a verse a listen, and
// the listen after the last wakes it ("bring back the old song", December 2). A verse is one
// paragraph, in quotation marks, its lines close together.
defineRun('listen', (g, e) => {
  const W = TEXT.animals.toad;
  const toad = pageToad(g, e);
  e.heard++;
  e.now = 0;
  const verse = (n) => W.verses[n].map((t) => ({ ...prose(t), look: 'close' }));
  if (e.heard === 1) e.passages = [[prose(W.closer)], verse(0)];
  else if (e.heard === 2) {
    e.passages = [verse(1), [prose(W.stirs)]];
    if (toad) toad.stirred = true;
  } else if (e.heard === 3) e.passages = [[prose(W.growls)], verse(2)];
  else {
    e.passages = paragraphs(W.wakes);
    if (toad) wakeAnimal(g, toad);
    e.over = true;
  }
});

// The page closes and you strike it.
defineRun('attack', (g, e, o, ev) => {
  const room = currentRoom(g);
  const toad = pageToad(g, e);
  g.event = null;
  if (toad) attack(g, room, toad, ev);
  endTurn(g, ev);
});
