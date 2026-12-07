// The attributes page (ARCHITECTURE.md 2.7), which the whole stat row opens (December 4:
// "clicking on this entire bar will lead you to psyche"; "change psyche to attributes"): its
// title, the stats on the row, then every provider's lines in order (defineAttribute: what ails
// you, and later how tired you are and your state of mind), and `> more` only where there is more
// to see ("we should only have more be there if there is indeed more to see"). In the code it is
// still the psyche.

import { TEXT } from '../text.js';
import { ATTRIBUTES, definePage, defineRun } from './hooks.js';
import { openEvent, prose } from './pages.js';

// The stats on the stat row, in order: love and hp ("remove str, you can keep love (but the
// stats can come in and out)", December 3).
export const barStats = () => ['love', 'hp'];

// A stat as you make it out: its number while you perceive yourself, else null.
export const perceived = (g, stat) => (g.turn < g.selfUntil ? g[stat] : null);

// A stat as a line: its name and what you make of it (?? until you can read it).
const statLine = (g, stat) => prose(stat === 'hp' ? `${TEXT.stat.hp} ${g.hp}/${g.maxHp}` : `${TEXT.stat[stat]} ${perceived(g, stat) ?? TEXT.stat.unknown}`);

// Every provider's lines, as passage lines.
function provided(g) {
  return ATTRIBUTES.flatMap((a) => a.lines(g) ?? []).map((l) => ({
    ...prose(l.text),
    ...(l.color && { color: l.color }),
    ...(l.bracket && { bracket: true }),
  }));
}

// Is there an attribute to see that the page does not show? One you perceive now, which is not
// on the stat row (str and will, while you perceive yourself).
const moreAttributes = (g) => ['str', 'will', 'love', 'hp'].some((stat) => !barStats(g).includes(stat) && perceived(g, stat) != null);

// The page: its title, the stats and what the providers say, a passage of their own; `> more`
// under that passage (`part`), and back, always shown, to the game.
const STATS = 1;
export function openPsyche(g, ev) {
  const lines = [...barStats(g).map((stat) => statLine(g, stat)), ...provided(g)];
  // Keep what was open under it for back.
  const returnScreen = { inv: g.inv, menu: g.menu };
  openEvent(g, { id: 'psyche', passages: [[prose(TEXT.button.psyche)], lines], returnScreen }, ev);
}
definePage('psyche', {
  options: (g) => (moreAttributes(g) ? [{ label: TEXT.menu.more, kind: 'action', run: 'stats', part: STATS }] : []),
  // it keeps its back, shown, with nothing else to choose on it too (December 4)
  out: () => false,
});

// All the stats, the page's more: str, will, love, hp and what the providers say, under the
// same title. Back is to the page it came from.
export function openStats(g, ev) {
  const lines = [...['str', 'will', 'love', 'hp'].map((stat) => statLine(g, stat)), ...provided(g)];
  openEvent(g, { id: 'stats', passages: [[prose(TEXT.button.psyche)], lines] }, ev);
}
definePage('stats', {});
defineRun('stats', (g, e, o, ev, i) => {
  e.cursor = i;
  openStats(g, ev);
  g.event.parentEvent = e;
});
