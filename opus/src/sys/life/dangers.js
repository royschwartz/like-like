// The standing dangers (part 05 rules 61 and 62, table 3.4): stocks that harm whoever passes, the same
// way every time and in every game; each known, each avoidable. What each does to you is a line of
// the body's (part 08: pale, the ague, lousy); until the body makes a line, applying it does nothing
// but the log still says what happened.
//
//   mosquitoes  each turn in their room without smoke (a lit torch in your hand, fire in the room),
//               a bite one turn in ten; one bite in ten gives the ague
//   leeches     each turn you stand in their water, one fastens one turn in six (half that with your
//               legs covered), three at most; each takes blood (pale) while it holds, 150 turns,
//               then lets go, full
//   fleas       caught by sleeping in a bed that has them (lousy); you give them to any bed you then
//               sleep in
//
// Hornets at their nest and the ants at their heap are hive.js's. Scorpions sting the hand that turns
// their stone, a found thing's own doing (searches.js's `life.found`).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { float } from '../../rng.js';
import { on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { worn } from '../items/api.js';
import { apply, sickWith } from '../body/api.js';
import { stockAt, addHelpings } from './stocks.js';
import { smoky } from './hive.js';

const L = (g) => (g.sys.life ??= { knows: {}, told: {}, tookWay: null });
const has = (room, kind) => (stockAt(room, kind)?.now ?? 0) > 0;
const tell = (g, line) => {
  if (canSay(g, line)) say(g, line, 'bad');
};

// Mosquitoes and leeches are the creatures' small things (sys/animals/small.js: `swarm` and
// `fasten`), which say and do what each does; this file did it too, so a turn could say a leech
// twice and take blood twice (review fixes). Their stocks are still life's.

// Fleas, caught in a bed that has them, and given to any bed you then sleep in. The sickness is the
// body's (its sleep asks `bedFleas`, so a bed's stock and its own mark are one: the merge of the
// levels, December 7; they were two, and a bed with both gave you both); the stock is daily life's.
on('bedFleas', (g, room) => (has(room, 'fleas') ? true : null));
on('afterAct', (g, a, ev) => {
  if (!ev?.some?.((e) => e.type === 'sleep') || !g.body) return;
  const room = currentRoom(g);
  const life = L(g);
  if (has(room, 'fleas')) {
    life.lousy = true;
    tell(g, TEXT.life.log.itch);
  } else if (life.lousy || sickWith(g, g, 'fleas')) addHelpings(room, 'fleas', 1, { on: ['bed'] });
});
