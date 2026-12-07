// Beds and sleep (November 28): "when you die you wake up in the last bed you slept in", "you
// cannot sleep in a bed if you are not tired". You wake beside the bed, never on it ("you should
// start next to the bed not on it", December 3). December 6: "there are a few beds throughout.
// when you're tired you can sleep in one and that becomes the new spawn point": any bed of any
// level is a `bed` square, and sleeping in one makes it yours.
//
// The count of waking (part 08 K1): tired at 300 turns awake (you can sleep), weary at 1200 (1
// weakness, perception 2 lower, the mood settles half as fast), sleepless at 2400 (2 weakness, will
// 2 lower, the vapour rising, and every 50 turns sleep takes hold against your will: you fall asleep
// where you stand for 50 turns, helpless, a blow wakes you, and you wake tired). A sleep in a bed
// (K4, G4) takes 100 turns (150 depressed or worse), refills hp and energy, sets the count to 0 and
// the mood calm, counts double time for injuries, lifts a step of pale, takes 3 from the vapour,
// and makes it the bed you wake beside when you die; it does not feed you. Not with something
// hostile in sight, not enraged, not in crisis, not with the dance (K3). Nightmares: the next three
// sleeps mend the body and not the mind (J7). A bed with fleas makes you lousy, and a lousy sleeper
// gets half of it and leaves them in the bed (3.5). A friendly animal by the bed eases the heart
// (K6). Dying is not a sleep (M4): death.js wakes you here, and the count of waking runs on.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { defineBump, on, first } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { see, awakeInSight } from '../../core/sight.js';
import { endTurn } from '../../core/turn.js';
import { walkable, blockerAt, fxAt } from '../../core/world.js';
import { levelAt, goToLevel } from '../../core/ways.js';
import { animalsIn } from '../animals/api.js';
import { apply, defineLine, settleResidues, defineModifier } from './effects.js';
import { topEnergy, topHp } from './sheet.js';
import { mendInjuries, sayHealed } from './injuries.js';
import { lessPale } from './blood.js';
import { unload, atGrade } from './residues.js';
import { inCrisis, sleepsNightmare, mindWords } from './mind.js';
import { catchSickness, lousy, dancing } from './sickness.js';

const bedRoom = (g) => levelAt(g, g.bed.depth).places[g.bed.room];

// You are tired this many turns after you last woke.
export const tired = (g) => g.turn - g.wokeAt >= CONFIG.body.sleep.tiredAfter;

// Where you wake by a bed: its `wake` square, unless a thing stands there now; else the first
// square round it you could stand on.
function besideBed(g, room) {
  const { idx, size } = terrainGrid(room.t);
  const bed = fxAt(room, g.bed.x, g.bed.y) ?? { x: g.bed.x, y: g.bed.y };
  const open = (x, y) => x >= 0 && y >= 0 && x < size && y < size && walkable(room.t[idx(x, y)]) && !blockerAt(g, room, x, y);
  if (bed.wake && open(bed.wake.x, bed.wake.y)) return bed.wake;
  for (const [dx, dy] of NEIGHBOURS) if (open(bed.x + dx, bed.y + dy)) return { x: bed.x + dx, y: bed.y + dy };
  return bed;
}

// Up (or down) to the floor of your bed, beside it, after a death. Not a sleep: the count of
// waking is left as it was (M4).
export function wakeInBed(g) {
  const room = bedRoom(g);
  const at = besideBed(g, room);
  goToLevel(g, g.bed.depth, room.id, at.x, at.y);
  see(g);
}

// Why you cannot sleep now, or null (K3): not tired; something hostile in sight; enraged; in
// crisis; the dance.
export function noSleep(g) {
  if (!tired(g)) return TEXT.body.log.notTired;
  if (!g.body) return null;
  if (awakeInSight(g) || mindWords(g)[0] === 'enraged' || inCrisis(g) || dancing(g, g)) return TEXT.body.log.notNow;
  return null;
}

// A sleep in a bed: the turns it takes go by, and you wake whole, the bed yours.
export function sleepIn(g, room, x, y, ev) {
  const S = CONFIG.body.sleep;
  const b = g.body;
  const fx = fxAt(room, x, y);
  // fleas: in a bed that has them you rise lousy; lousy, you leave them in the bed
  // (a bed has them by its own mark or by daily life's flea stock on it, the `bedFleas` hook: one
  // sickness either way, the merge of the levels)
  if (b) {
    if (fx?.fleas || first('bedFleas', g, room, fx)) catchSickness(g, g, 'fleas', {}, ev);
    else if (lousy(g) && fx) fx.fleas = true;
  }
  const half = b && lousy(g);
  const turns = b && atGrade(g, 'gall', 2) ? CONFIG.body.waking.slowSleep : S.turns;
  say(g, TEXT.body.log.sleep, 'good');
  g.turn += turns;
  const top = topHp(g, g);
  g.hp = half ? Math.min(top, g.hp + Math.ceil((top - g.hp) / 2)) : top;
  if (b) {
    const nightmare = sleepsNightmare(g);
    // injuries mend twice as fast asleep in a bed (G4): the turns slept count again
    const gone = mendInjuries(g, g, turns * (half ? 0.5 : 1));
    sayHealed(g, gone);
    if (!half) lessPale(g, g);
    g.energy = topEnergy(g, g);
    b.held = false;
    b.breath = 0;
    if (!nightmare) settleResidues(g, 0, half ? S.vapour / 2 : S.vapour, ['vapour']);
    // a friendly animal by the bed eases the heart (K6)
    if (animalsIn(room).some((a) => a.friendly && Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) <= 1)) unload(g, 'gall', 2);
    g.mood = CONFIG.body.mood.waking;
    // a troubled sleep: you wake anxious (J7), held there as you rise
    if (nightmare) apply(g, g, { line: 'mood', does: 'sets', much: CONFIG.body.nightmareMood, long: { dose: 2 }, source: 'nightmare' });
  } else {
    g.energy = CONFIG.body.energy.max;
    g.mood = CONFIG.body.mood.waking;
  }
  g.bed = { depth: g.depth, room: g.room, x, y };
  g.wokeAt = g.turn;
  g.toldTired = false;
  ev.push({ type: 'sleep' });
  endTurn(g, ev);
}

// Walking into a bed: asleep if you can sleep, whole when you wake, beside it, where you were, and
// it is your bed now. Otherwise nothing but a line.
defineBump('bed', (g, room, x, y, ev) => {
  const no = noSleep(g);
  if (no) return say(g, no, 'plain');
  sleepIn(g, room, x, y, ev);
});

// Once, each time you have been awake long enough to sleep again.
on('turn.after', (g, ev, t) => {
  if (t.died || !tired(g) || g.toldTired || !canSay(g, TEXT.body.log.tired)) return;
  g.toldTired = true;
  say(g, TEXT.body.log.tired, 'plain');
});

// Weary, perception 2 lower; sleepless, will 2 lower (K1).
defineModifier((g, who) => {
  if (who !== g || !g.body) return [];
  const W = CONFIG.body.waking;
  const a = g.turn - g.wokeAt;
  if (a >= W.sleepless) return [{ line: 'will', does: 'takes', much: 2, source: 'sleepless' }, { line: 'perception', does: 'takes', much: 2, source: 'weary' }];
  if (a >= W.weary) return [{ line: 'perception', does: 'takes', much: 2, source: 'weary' }];
  return [];
});

// The rest line (5.4): the count of waking. Adds makes you longer awake; takes is so many turns
// off it (part 07's soda); sets.
defineLine('rest', {
  apply: (g, who, effect, n) => {
    if (who !== g) return false;
    if (effect.does === 'adds') g.wokeAt -= n;
    else if (effect.does === 'takes') g.wokeAt = Math.min(g.turn, g.wokeAt + n);
    else if (effect.does === 'sets') g.wokeAt = g.turn - n;
    return true;
  },
});
