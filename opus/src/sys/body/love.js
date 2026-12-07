// Love (part 08 L): one number, whole points, 0 and up, no top; you wake with 10. In: a kill by
// your doing, by the animal's size (small 1, medium 2, the golden toad; large 4: L2), a crystal
// broken (1, 3, 6: L3, part 01 places them), a lord (part 06). What comes in is cut by the heart's
// residue (L4, 3.6), and nothing comes in while part 04's flesh in excess represses you. Out: every
// waking after a death (M2), magic (part 02), the lords (part 06; each taking loads the heart and
// frightens), part 04's lovers, and unloved's leak. At 0 you live, empty; the next death is the
// last (L8, N1).
//
// The price of waking (M2): 1, and 1 more for each grave thing that ails you: each grave injury,
// each residue at its last word (putrid, unloved, fool), indifferent. Claude's, provisional.

import { CONFIG } from '../../config.js';
import { KINDS, on } from '../../core/hooks.js';
import { defineLine } from './effects.js';
import { heartsTax, load, residueWords } from './residues.js';
import { injuriesOf } from './injuries.js';
import { isIndifferent } from './mind.js';
import { has, frighten } from './skin.js';

// Love comes in, cut by the heart's tax; repressed, none. `why` 'raw' passes untaxed (a test, a
// lord's gift the lords' part has taxed itself). Returns what came in.
export function gainLove(g, n, why = null, ev = []) {
  let k = Math.max(0, Math.floor(n));
  if (g.body && why !== 'raw') {
    if (has(g, g, 'repressed')) return 0;
    k = heartsTax(g, k);
  }
  g.love += k;
  return k;
}

// Love goes out, never below 0. A lord's taking (`why` 'lord') loads the heart 1 and frightens
// (I7, J2). Returns what went.
export function loseLove(g, n, why = null, ev = []) {
  const had = g.love;
  g.love = Math.max(0, had - Math.max(0, Math.floor(n)));
  if (why === 'lord' && had > g.love && g.body) {
    load(g, 'gall', 1);
    frighten(g, CONFIG.body.mood.lordTakes, null);
  }
  return had - g.love;
}

// The grave things that ail you (M2): each grave injury, each residue at its last word,
// indifferent.
export function graveThings(g) {
  if (!g.body) return 0;
  let n = Object.values(injuriesOf(g, g)).filter((inj) => inj.grade === 'grave').length;
  n += residueWords(g).filter((w) => ['putrid', 'unloved', 'fool'].includes(w)).length;
  if (isIndifferent(g)) n++;
  return n;
}

// Love from a crystal broken (L3): small 1, plain 3, great 6. The environment's crystals call it.
export const breakCrystal = (g, size, ev = []) => gainLove(g, CONFIG.body.love.crystal[size] ?? 0, 'crystal', ev);

// The price of your next waking (M2).
// Each waking costs more than the last (review fixes: at 1 a death was nearly free).
export const wakingPrice = (g) => CONFIG.body.wake.price + (CONFIG.body.wake.perWaking ?? 0) * (g.body?.wakings ?? 0) + graveThings(g);

// A kill by your doing (your blow, a thing you threw, a wound that bled it out): love by its size.
// An animal killed by anything else gives none (L2).
on('kill', (g, victim, by, ev) => {
  if (by !== 'g' && by !== g) return;
  const size = KINDS.creatures[victim.kind]?.size;
  gainLove(g, CONFIG.body.love.kill[size] ?? 0, 'kill', ev);
});

// The love line (5.4): adds, takes, sets.
defineLine('love', {
  apply: (g, who, effect, n, { ev }) => {
    if (who !== g) return false;
    if (effect.does === 'adds') return gainLove(g, n, effect.source, ev) > 0;
    if (effect.does === 'takes') return loseLove(g, n, effect.source, ev) > 0;
    g.love = Math.max(0, Math.floor(n));
    return true;
  },
});
