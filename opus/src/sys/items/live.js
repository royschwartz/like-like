// Small live things carried (part 07 rule 14; Roy, December 6: "worms and insects crawl out of
// pockets"). Worms, insects and the like (rows that say `alive`; the worms are built, part 04's
// creatures are matter's) are the only living things carried. Where they are decides what they do:
// - in your hand, or in a closed pack, a jar with holes in its lid or a pouch: they stay, alive;
// - in a pocket, an open satchel or an open sack: they crawl out, each kind at its own pace (its
//   row's `crawl`, else one in 40 turns), and lie hidden where they fall, to be found again by
//   inspecting: the `items.crawledOut` hook (life's and matter's, who keep what is hidden in the
//   ground) says where; the log says so once, if there is room;
// - shut in a jar with a tight lid, a box or a plastic bag: they stay, and die in 100 turns, and a
//   dead creature is nothing to a squeezer (`dead`);
// - in a running refrigerator: nothing changes (they are not carried: nothing here runs on them).
// Swimming washes them out of what is open one stroke in two: environment's, with `crawlOut`.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { float } from '../../rng.js';
import { emit, on } from '../../core/hooks.js';
import { rngOf } from '../../core/state.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { atOf, packWorn, rowOf, worn } from './carry.js';
import { addStateWords } from './registry.js';

const isAlive = (it) => !!rowOf(it?.key)?.alive && !it.dead;
const paceOf = (it) => rowOf(it.key)?.crawl ?? CONFIG.items.live.crawl;
addStateWords((it) => (rowOf(it.key)?.alive && it.dead ? TEXT.items.state.dead : null));

// A live thing crawls out of you onto your square, hidden: said once an action, if there is room.
export function crawlOut(g, it, from, ev = []) {
  const k = from.indexOf(it);
  if (k >= 0) from.splice(k, 1);
  const { at, inHand, lit, ...rest } = it;
  emit('items.crawledOut', g, { room: currentRoom(g), x: g.x, y: g.y, thing: rest }, ev);
  if (canSay(g, TEXT.items.log.crawls)) say(g, TEXT.items.log.crawls, 'plain');
}

on('turn.you', (g, ev) => {
  const rng = rngOf(g, 'items.live');
  const pack = packWorn(g);
  const openPack = !!pack && worn(g).some((w) => w.key === pack.key && w.open);
  const airless = CONFIG.items.live.airless;
  // on you: in a pocket, or in an open pack
  for (const it of [...g.items]) {
    if (!isAlive(it)) continue;
    const at = atOf(it);
    if (at === 'pocket' || (at === 'pack' && openPack)) {
      if (float(rng) < 1 / paceOf(it)) crawlOut(g, it, g.items, ev);
    }
  }
  // inside what you carry: an open bag lets them out, a closed airless one kills them in time
  for (const box of g.items) {
    const h = rowOf(box.key)?.holds;
    if (!h || !box.inside?.length) continue;
    for (const t of [...box.inside]) {
      if (!isAlive(t)) continue;
      const shut = h.airless && !(box.key === 'jar' && box.holes);
      if (shut) {
        t.shutSince ??= g.turn;
        if (g.turn - t.shutSince >= airless) t.dead = true;
      } else if (h.open && float(rng) < 1 / paceOf(t)) crawlOut(g, t, box.inside, ev);
    }
  }
}, { order: 40 });
