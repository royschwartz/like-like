// Beds and sleep (November 28): "when you die you wake up in the last bed you slept in", "you
// cannot sleep in a bed if you are not tired". You wake beside the bed, never on it ("you should
// start next to the bed not on it", December 3). A sleep in a bed (part 08 K4) takes 100 turns,
// refills hp and energy, sets the count of waking to 0 and the mood to calm, takes a little from
// the vapour, and makes it the bed you wake beside when you die; it does not feed you (the belly
// burns its third of a meal). Dying is not a sleep (M4): death.js wakes you here, and the count of
// waking runs on.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { NEIGHBOURS } from '../../path.js';
import { defineBump, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { see } from '../../core/sight.js';
import { endTurn } from '../../core/turn.js';
import { walkable, blockerAt, fxAt } from '../../core/world.js';
import { levelAt, goToLevel } from '../../core/ways.js';
import { defineLine, settleResidues } from './effects.js';
import { topEnergy, topHp } from './sheet.js';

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

// Walking into a bed: asleep if you are tired, whole when you wake, beside it, where you were,
// and it is your bed now. Otherwise nothing but a line.
defineBump('bed', (g, room, x, y, ev) => {
  if (!tired(g)) return say(g, TEXT.body.log.notTired, 'plain');
  say(g, TEXT.body.log.sleep, 'good');
  g.turn += CONFIG.body.sleep.turns;
  g.hp = topHp(g, g);
  if (g.body) {
    g.energy = topEnergy(g, g);
    g.body.held = false;
    g.body.breath = 0;
    settleResidues(g, 0, CONFIG.body.sleep.vapour, ['vapour']);
  } else g.energy = CONFIG.body.energy.max;
  g.mood = CONFIG.body.mood.waking;
  g.bed = { depth: g.depth, room: g.room, x, y };
  g.wokeAt = g.turn;
  g.toldTired = false;
  ev.push({ type: 'sleep' });
  endTurn(g, ev);
});

// Once, each time you have been awake long enough to sleep again.
on('turn.after', (g, ev, t) => {
  if (t.died || !tired(g) || g.toldTired || !canSay(g, TEXT.body.log.tired)) return;
  g.toldTired = true;
  say(g, TEXT.body.log.tired, 'plain');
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
