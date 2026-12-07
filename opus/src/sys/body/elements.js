// The element of a magic weapon (part 08 E12): each carries one, from the harmful side of its
// colour (part 04's rule 44), and on this sheet it rides on the blow that lands. A weapon's row
// names it by its colour (`element: 'red'`), or a blow does (`blow.element`); the items' part makes
// the weapons. It is not a dose: it asks no threshold and leaves no weight. Against a lord it is the
// lords' part.
//
//   red         fire: 1 harm more, of the burning kind
//   flesh       blood: the struck bleeds, however light the wound
//   deep-green  sleep: the struck spends 1 energy more
//   light-green thorn: held through its next turn, one blow in three
//   light-yellow light: blind 2 turns, one blow in four
//   deep-yellow madness: confused 3 turns, one blow in four
//   deep-blue   weight: thrown back a square, one blow in three
//   light-blue  lightning: stunned, one blow in four
//   violet      venom: poisoned, slight
//   black       rot: the injury the blow leaves festers at once
//   white       frost: cold

import { CONFIG } from '../../config.js';
import { float } from '../../rng.js';
import { terrainGrid } from '../../grid.js';
import { rngOf } from '../../core/state.js';
import { mayStand } from '../../core/world.js';
import { apply } from './effects.js';
import { injuriesOf } from './injuries.js';
import { put, poison, chill } from './skin.js';
import { stun } from './knock.js';

const roll = (g, p) => float(rngOf(g, 'body.element')) < p;

export function rider(g, who, element, ev = [], by = null) {
  const E = CONFIG.body.elements;
  switch (element) {
    case 'red':
      return apply(g, who, { line: 'hp', does: 'takes', much: 1, kind: 'burning' }, { ev, by });
    case 'flesh':
      put(g, who, 'bleeding', CONFIG.body.blood.every);
      return true;
    case 'deep-green':
      return apply(g, who, { line: 'energy', does: 'takes', much: 1 }, { ev });
    case 'light-green':
      if (roll(g, E.thorn)) put(g, who, 'held', 1, { weight: 10 });
      return true;
    case 'light-yellow':
      if (roll(g, E.light)) put(g, who, 'blind', E.blindTurns);
      return true;
    case 'deep-yellow':
      if (roll(g, E.madness)) put(g, who, 'confused', E.confusedTurns);
      return true;
    case 'deep-blue':
      if (roll(g, E.weight) && who !== g) throwBack(g, who);
      return true;
    case 'light-blue':
      if (roll(g, E.lightning)) stun(g, who, ev);
      return true;
    case 'violet':
      return poison(g, who, 'slight', { source: 'element' }, ev);
    case 'black':
      for (const inj of Object.values(injuriesOf(g, who))) if (inj.since === g.turn) inj.festers = true;
      return true;
    case 'white':
      return chill(g, who, {}, ev);
    default:
      return false;
  }
}

// Thrown a square back, away from you, if it can stand there.
function throwBack(g, a) {
  const room = (g.levels?.[a.depth] ?? g.level).places[a.room];
  if (!room) return;
  const dx = Math.sign(a.x - g.x);
  const dy = Math.sign(a.y - g.y);
  const [x, y] = [a.x + dx, a.y + dy];
  const { size } = terrainGrid(room.t);
  if (x <= 0 || y <= 0 || x >= size - 1 || y >= size - 1) return;
  if (mayStand(g, room, x, y, a)) [a.x, a.y] = [x, y];
}
