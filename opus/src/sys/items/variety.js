// One of a generic thing's variations (December 4: "shirts will be shirts, pants will be pants,
// though amount of pocket and pocket size may differ"): how many pockets it has, their size if it is
// not the plain one (its row's `variety`), and the condition it comes in if it is not good
// (CONFIG.items.condition). The levels are made by hand, so nothing calls this while a level is
// made; it is kept for what makes things by chance later (from gen.js, F2).

import { CONFIG } from '../../config.js';
import { pick } from '../../rng.js';
import { KINDS } from '../../core/hooks.js';

export function variation(rng, key) {
  const v = KINDS.items[key]?.variety ?? {};
  const it = { key };
  if (v.pockets) it.pockets = pick(rng, v.pockets);
  if (it.pockets && v.pocketSize) {
    const size = pick(rng, v.pocketSize);
    if (size !== 'plain') it.pocketSize = size;
  }
  const ruin = pick(rng, CONFIG.items.condition);
  if (ruin) it.ruin = ruin;
  return it;
}
