// A treatment in a healing machine (part 08 G3; part 07 rule 51; Roy, December 6: "healing
// machines mend"). Its page lists your injuries as choices, and one to lie in it for the rest. A
// treatment costs 3 charges of the machine's battery and 50 turns lying in it, helpless, the belly
// burning; a machine does not start a job its battery cannot finish. It refills your hp, stops all
// bleeding, lifts a step of pale, and mends the injury you chose (not a grave one) with its
// festering and its fever. It mends what was broken from outside and casts out nothing inside:
// not hunger, tiredness, poison, a sickness that lives in you, the residues, the mind, love. Only
// you are treated.
//
// The machine is the items' fixture: walking into one opens the treatment page (`openTreatment(g,
// room, x, y, ev)`), or the items' own page calls `treat`/`treatment` and `treatmentChoices`.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { definePage, defineRun } from '../../core/hooks.js';
import { say, sayAnyway } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { openEvent } from '../../core/pages.js';
import { terrainGrid } from '../../grid.js';
import { batteryOf, drawCharge } from '../items/api.js';
import { topHp } from './sheet.js';
import { injuryList, injuryWord, mendInjury, injuriesOf } from './injuries.js';
import { stanch, lessPale } from './blood.js';
import { cure } from './sickness.js';

// What a treatment does, at once (G3): hp refilled, all bleeding stopped, a step of pale lifted,
// and `place`'s injury mended with its festering and fever. Returns true.
export function treat(g, place = null, ev = []) {
  g.hp = topHp(g, g);
  if (!g.body) return true;
  stanch(g, g);
  lessPale(g, g);
  // an id of the built afflictions, as the foundation's api took it, is the leg's injury
  const p = ['sprain', 'broken', 'feet'].includes(place) ? 'leg' : place;
  if (p && injuriesOf(g, g)[p]) {
    if (g.body.sick?.woundFever?.place === p) cure(g, g, 'woundFever');
    mendInjury(g, g, p);
  }
  return true;
}

// A whole treatment: 50 turns lying in the machine, helpless, the world going on; then treat. A
// death in them ends it. Returns whether you rose treated.
export function treatment(g, place = null, ev = []) {
  const b = g.body;
  if (b) b.out = { why: 'treated', until: g.turn + CONFIG.body.treatment.turns };
  const until = g.turn + CONFIG.body.treatment.turns;
  while (g.turn < until) {
    if (endTurn(g, ev).died || g.over) return false;
  }
  if (b) b.out = null;
  treat(g, place, ev);
  sayAnyway(g, TEXT.body.treat.done, 'good');
  return true;
}

// The choices a treatment page offers: each injury it can mend, then lying in it for the rest.
export function treatmentChoices(g) {
  const out = injuryList(g, g)
    .filter(({ inj }) => inj.grade !== 'grave')
    .map(({ place, inj }) => ({ label: injuryWord(place, inj), kind: 'action', run: 'body.treat', arg: place }));
  out.push({ label: TEXT.body.treat.lie, kind: 'action', run: 'body.treat', arg: null });
  return out;
}

// The machine's page: titled with its name, your injuries as choices.
export function openTreatment(g, room, x, y, ev = []) {
  openEvent(g, { id: 'body.treatment', title: TEXT.items.fixture?.healingMachine ?? null, passages: [], at: { x, y } }, ev);
}
definePage('body.treatment', { options: (g) => treatmentChoices(g) });

// Chosen: the machine draws its charges and you lie in it; with too few, it does not start.
defineRun('body.treat', (g, e, o, ev) => {
  const room = currentRoom(g);
  const at = e?.at;
  g.event = null;
  const i = at ? terrainGrid(room.t).idx(at.x, at.y) : null;
  const n = CONFIG.body.treatment.charges;
  if (i == null || !batteryOf(room, i) || batteryOf(room, i).charges < n || !drawCharge(g, room, i, n)) {
    say(g, TEXT.body.treat.dead, 'plain');
    return;
  }
  treatment(g, o.arg, ev);
});
