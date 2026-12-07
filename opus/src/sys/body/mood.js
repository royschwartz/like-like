// The mood (December 4): "the waves should get stronger and fiercer if your mood shifts, if
// something scary happens, they'll be dynamic throughout the game. going through very calm (but
// still moving)". The mood is one hidden number, 0 (calm) to 1, and only the water at the end of
// the stat row shows it. What frightens raises it at once: a blow, an injury, something turning
// on you, walking into a page that frightens (its `fright`), dying. Then, turn by turn, it goes
// toward how things stand: calm, unless something hostile is awake in the room, you are wounded
// or ailing. It is worked out from what an action changed, after the action (beforeAct and
// afterAct), so nothing else in the game needs to know of it, and it uses no dice. The rules and
// the numbers are Claude's, provisional (CONFIG.body.mood).

import { CONFIG } from '../../config.js';
import { PAGES, on } from '../../core/hooks.js';
import { currentRoom } from '../../core/world.js';
import { hostileIn } from '../animals/api.js';
import { defineLine, moodHeld } from './effects.js';
import { hungerWord } from './sheet.js';

// Is something awake in the room and against you?
const threatened = (g) => hostileIn(g, currentRoom(g));

// What an action might change that you would feel, as it is now.
function feeling(g) {
  return {
    turn: g.turn,
    hp: g.hp,
    ails: g.afflictions.length,
    page: g.event?.id ?? null,
    waking: g.event?.id === 'waking' ? g.event.page : null,
  };
}

// How things stand: what the mood goes toward as turns pass. Each thing that ails you adds a
// little, the first three only (part 08 J2); hungry and starving add theirs; and so do the mood's
// doses (effects.js).
function standing(g) {
  const M = CONFIG.body.mood;
  let to = 0;
  if (threatened(g)) to += M.threat;
  to += M.wounded * (1 - g.hp / g.maxHp);
  to += M.ailing * Math.min(M.ailingAtMost, g.afflictions.length);
  if (g.body) {
    const hunger = hungerWord(g);
    if (hunger) to += M[hunger];
    to += moodHeld(g, g).adds;
  }
  return Math.min(1, to);
}

// The mood after an action, from how things were before it (`was`) and what it did.
function feel(g, was, ev) {
  if (ev.some((e) => e.type === 'restart')) return;
  const M = CONFIG.body.mood;
  let mood = g.mood ?? M.waking;
  // up from your bed: as you woke, or out of the dream
  if (was.page === 'waking' && !g.event) mood = was.waking === 'awake' ? M.dreamt : M.waking;
  // what frightens, at once
  if (ev.some((e) => e.type === 'death')) mood = Math.max(mood, M.died);
  else if (g.hp < was.hp) mood += M.hurt * (was.hp - g.hp);
  if (g.afflictions.length > was.ails) mood += M.injured;
  // (by how it was when you last acted, so it counts however the thing came to be there)
  const threat = threatened(g);
  if (threat && !g.wary) mood += M.turned;
  g.wary = threat;
  const fright = g.event && g.event.id !== was.page ? PAGES[g.event.id]?.fright : null;
  if (fright != null) mood = Math.max(mood, fright);
  mood = Math.max(0, Math.min(1, mood));
  // and with each turn, toward how things stand: quickly up to it, slowly down to it
  const turns = g.turn - was.turn;
  if (turns > 0) {
    const to = standing(g);
    mood = to + (mood - to) * (1 - (mood < to ? M.rises : M.settles)) ** turns;
  }
  // a dose that holds the mood holds it at least there while it lasts (J3)
  if (g.body) mood = Math.max(mood, moodHeld(g, g).floor);
  g.mood = Math.max(0, Math.min(1, mood));
}

on('beforeAct', (g) => feeling(g), { id: 'mood' });
on('afterAct', (g, a, ev, before) => {
  if (before.mood) feel(g, before.mood, ev);
});

// The mood line (5.4): a fright adds at once, sets puts it there; as a dose, adds is how things
// stand and sets the least it is held at, while the dose lasts (J3). On an animal, its one bit:
// stirred, or calm again.
defineLine('mood', {
  held: true,
  apply: (g, who, effect, n) => {
    if (who !== g) {
      who.stirred = effect.does !== 'takes';
      return true;
    }
    const was = g.mood ?? 0;
    if (effect.does === 'adds') g.mood = Math.min(1, was + n);
    else if (effect.does === 'takes') g.mood = Math.max(0, was - n);
    else if (effect.does === 'sets') g.mood = Math.max(0, Math.min(1, n));
    return true;
  },
});
