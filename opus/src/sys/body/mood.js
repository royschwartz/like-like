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
import { KINDS, PAGES, first, on } from '../../core/hooks.js';
import { currentRoom } from '../../core/world.js';
import { roomLight } from '../../core/sight.js';
import { terrainGrid } from '../../grid.js';
import { hostileIn, animalsIn } from '../animals/api.js';
import { defineLine, moodHeld } from './effects.js';
import { hungerWord, sleepWord } from './sheet.js';
import { injuriesOf, hurtsOf } from './injuries.js';
import { sicknessWords } from './sickness.js';
import { has } from './skin.js';
import { frightScale, settleScale, frightLanded, dreadStanding, isMourning } from './mind.js';

// Is something awake in the room and against you?
const threatened = (g) => hostileIn(g, currentRoom(g));

// How much ails you, for the mood: each injury by its grade (a sprain 2, a break 3), and each
// sickness showing, blood lost, poison and fire, 1.
const RANK = { slight: 1, plain: 2, heavy: 3, grave: 4 };
function hurtCount(g) {
  if (!g.body) return 0;
  return Object.values(injuriesOf(g, g)).reduce((n, inj) => n + (RANK[inj.grade] ?? 1), 0);
}
// The things that ail you, counted (J2: the first three only count).
function ailments(g) {
  if (!g.body) return 0;
  const b = g.body;
  return Object.keys(injuriesOf(g, g)).length + sicknessWords(g, g).length + (b.pale > 0 ? 1 : 0) + (has(g, g, 'poisoned') ? 1 : 0) + (has(g, g, 'burning') ? 1 : 0);
}

// What an action might change that you would feel, as it is now.
function feeling(g) {
  return {
    turn: g.turn,
    hp: g.hp,
    hurt: hurtCount(g),
    page: g.event?.id ?? null,
    waking: g.event?.id === 'waking' ? g.event.page : null,
  };
}

// Where a fright came from, from what the action did: an animal's blow, the page you walked into.
const PAGE_OF = { toad: 'animal:goldenToad', hole: 'heights' };
function frightOf(g, ev, was) {
  for (const e of ev) {
    if (e.type !== 'attack' || e.by === 'player') continue;
    const kind = e.by === 'toad' ? 'goldenToad' : e.by;
    if (KINDS.creatures[kind]) return `animal:${kind}`;
    if (KINDS.lords?.[kind]) return `lord:${kind}`;
  }
  if (g.event && g.event.id !== was.page && PAGE_OF[g.event.id]) return PAGE_OF[g.event.id];
  return g.body?.lastFright?.turn >= was.turn ? g.body.lastFright.of : null;
}

// How things stand: what the mood goes toward as turns pass. Each thing that ails you adds a
// little, the first three only (part 08 J2); hungry and starving add theirs; and so do the mood's
// doses (effects.js).
// No light where you stand, sleepless, a dread in sight, a lord awake in the room, and a friendly
// animal in it (J2).
function standing(g) {
  const M = CONFIG.body.mood;
  let to = 0;
  if (threatened(g)) to += M.threat;
  to += M.wounded * (1 - g.hp / g.maxHp);
  to += M.ailing * Math.min(M.ailingAtMost, ailments(g));
  if (g.body) {
    const hunger = hungerWord(g);
    if (hunger) to += M[hunger];
    to += moodHeld(g, g).adds;
    const room = currentRoom(g);
    if (!roomLight(room, [], g)[terrainGrid(room.t).idx(g.x, g.y)]) to += M.dark;
    if (sleepWord(g) === 'sleepless') to += M.sleepless;
    to += dreadStanding(g);
    if (first('body.lordAwake', g)) to += M.lord;
    if (animalsIn(room).some((a) => a.friendly)) to += M.friendly;
  }
  return Math.max(0, Math.min(1, to));
}

// The mood after an action, from how things were before it (`was`) and what it did.
function feel(g, was, ev) {
  if (ev.some((e) => e.type === 'restart')) return;
  const M = CONFIG.body.mood;
  let mood = g.mood ?? M.waking;
  // up from your bed: as you woke, or out of the dream
  if (was.page === 'waking' && !g.event) mood = was.waking === 'awake' ? M.dreamt : M.waking;
  // what frightens, at once, weighed by what makes frights weigh more or less (J2, J5, F5)
  const scale = frightScale(g, g.body ? hurtsOf(g, g).frights || 1 : 1);
  const before = mood;
  let fright = 0;
  if (ev.some((e) => e.type === 'death')) mood = Math.max(mood, M.died);
  else if (g.hp < was.hp) fright += M.hurt * (was.hp - g.hp);
  if (g.body && hurtCount(g) > was.hurt) fright += M.injured;
  // (by how it was when you last acted, so it counts however the thing came to be there)
  const threat = threatened(g);
  if (threat && !g.wary) fright += M.turned;
  g.wary = threat;
  // what came by itself during the action: no air, fire, a phantom, a friend's death
  if (g.body?.frights) {
    fright += g.body.frights;
    g.body.frights = 0;
  }
  mood += fright * scale;
  const page = g.event && g.event.id !== was.page ? PAGES[g.event.id]?.fright : null;
  // a page that frightens puts the mood at least at its number (halved, half the way there)
  if (page != null && scale > 0) mood = Math.max(mood, scale >= 1 ? page : before + Math.max(0, page - before) * scale);
  mood = Math.max(0, Math.min(1, mood));
  if (g.body && mood > before + 1e-9) frightLanded(g, frightOf(g, ev, was), fright * scale);
  // and with each turn, toward how things stand: quickly up to it, slowly down to it
  const turns = g.turn - was.turn;
  if (turns > 0) {
    const to = standing(g);
    const settles = M.settles * (g.body ? settleScale(g) : 1);
    mood = to + (mood - to) * (1 - (mood < to ? M.rises : Math.min(1, settles))) ** turns;
  }
  // a dose that holds the mood holds it at least there while it lasts (J3); mourning, never calm
  // (J7)
  if (g.body) {
    mood = Math.max(mood, moodHeld(g, g).floor);
    if (isMourning(g)) mood = Math.max(mood, M.mourning);
  }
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
