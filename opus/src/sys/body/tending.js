// Tending (part 08 G2, F6 to F8, part 07 rule 66): three acts, each on the page of the thing you
// tend with ("> bandage the cut arm"), as cutting the rope is on the rope's page. Each needs its
// thing, 5 quiet turns and nothing hostile in sight; each is done once to an injury, halves the time
// it has left, takes a point off its weakness, and is shown after its word ("cut arm, bandaged").
//
//   bandage  a sharp injury, with a bandage (clean) or a rag (not clean: the wound may still fester
//            until it is washed); it stops the bleeding
//   set      a broken arm or leg, with a stick (a staff, a club, a torch, a spear) and something to
//            tie it (tape, a bandage, a rag); it will not mend crooked; the stick and the tie are
//            used up
//   wash     a burn, or any wound that festers or might, with clean water, alcohol or a salve; it
//            ends the festering and prevents it, and the wound-fever it brought
//
// And a pill lifts an injury's slowing and weakness for 200 turns (part 07). What tends is a list of
// item keys (CONFIG.body.tend); the items' part makes the things. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { addChoices, defineRun } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { awakeInSight } from '../../core/sight.js';
import { removeItem, hasItem } from '../items/api.js';
import { injuriesOf, injuryWord, injuryList, isOpen } from './injuries.js';
import { cure } from './sickness.js';

const T = () => CONFIG.body.tend;
const brokenLimb = (place, inj) => (place === 'arm' || place === 'leg') && inj.kind === 'blunt' && inj.grade === 'heavy';

// What a thing you carry can do for your injuries: [{ act, place }].
export function tendings(g, it) {
  if (!g.body || !it) return [];
  const out = [];
  const key = it.key;
  for (const { place, inj } of injuryList(g, g)) {
    if (inj.grade === 'grave') continue;
    const t = inj.tended ?? {};
    if (T().bandage.includes(key) && inj.kind === 'sharp' && !t.bandaged) out.push({ act: 'bandage', place });
    if (T().stick.includes(key) && brokenLimb(place, inj) && !t.set && g.items.some((o) => o !== it && T().tie.includes(o.key))) out.push({ act: 'set', place });
    if (T().wash.includes(key) && !t.washed && (inj.kind === 'burning' || inj.festers || isOpen(inj))) out.push({ act: 'wash', place });
    if (key === 'pills' && !(inj.eased > g.turn) && inj.grade !== 'slight') out.push({ act: 'pill', place });
  }
  return out;
}

// The choices, on the page of the thing.
addChoices('item', (g, e) => {
  const it = g.items[e.item];
  return tendings(g, it).map(({ act, place }) => ({
    label: TEXT.body.tend[act](injuryWord(place, injuriesOf(g, g)[place])),
    kind: 'action',
    run: 'body.tend',
    arg: { act, place, key: it.key },
  }));
}, { order: 50 });

// Something used up by tending: one of a count, or the thing.
function useUp(g, it) {
  if (!it) return;
  if ((it.count ?? 1) > 1) it.count--;
  else removeItem(g, it);
}

// Tend: 5 quiet turns, then the act. Something hostile in sight, not now.
export function tend(g, act, place, it, ev = []) {
  const inj = injuriesOf(g, g)[place];
  if (!inj) return false;
  if (awakeInSight(g)) {
    say(g, TEXT.body.tend.watched, 'plain');
    return false;
  }
  for (let k = 0; k < T().turns && !g.over; k++) {
    endTurn(g, ev);
    if (awakeInSight(g)) return false;
  }
  if (!injuriesOf(g, g)[place]) return false;
  const word = injuryWord(place, inj);
  inj.tended ??= {};
  if (act !== 'pill' && !inj.tended[act === 'bandage' ? 'bandaged' : act === 'set' ? 'set' : 'washed']) inj.left = inj.left / 2;
  if (act === 'bandage') {
    inj.tended.bandaged = true;
    if (T().clean.includes(it.key)) inj.tended.clean = true;
    useUp(g, it);
  } else if (act === 'set') {
    inj.tended.set = true;
    inj.crooked = false;
    useUp(g, g.items.find((o) => o !== it && T().tie.includes(o.key)));
    useUp(g, it);
  } else if (act === 'wash') {
    inj.tended.washed = true;
    inj.festers = false;
    if (g.body.sick?.woundFever?.place === place) cure(g, g, 'woundFever');
    if (T().usedUp.includes(it.key)) useUp(g, it);
  } else if (act === 'pill') {
    inj.eased = g.turn + T().pill;
    useUp(g, it);
  }
  say(g, TEXT.body.tend.done(TEXT.body.tend.acts[act], word), 'good');
  return true;
}

defineRun('body.tend', (g, e, o, ev) => {
  const { act, place, key } = o.arg ?? {};
  const it = g.items[e.item]?.key === key ? g.items[e.item] : g.items.find((x) => x.key === key);
  g.event = null;
  if (!it || !hasItem(g, key)) return;
  tend(g, act, place, it, ev);
});
