// What you can do (ARCHITECTURE.md 2.6): the row on the map, the star's list, and the abilities
// page. Each ability is defined by its system (defineAbility), with its colour, its place in the
// lists, when it is offered and what it does. Only what would do something you haven't had from
// it is offered (December 5: "make sure extraneous abilities aren't shown").

import { TEXT } from '../text.js';
import { ABILITIES, defineAbility, definePage, defineRun } from './hooks.js';
import { openEvent, prose } from './pages.js';
import { endTurn } from './turn.js';

const verbOf = (id) => String(id ?? '').split(':')[0];
const argOf = (id) => {
  const at = String(id ?? '').indexOf(':');
  return at < 0 ? undefined : String(id).slice(at + 1);
};

// Every ability offered now, an instance each: [{ id, ab, arg }], in order: by the ability's
// order, then by the order of its instances (a push and a pull of one thing side by side), then
// by when it was defined.
function offered(g) {
  const out = [];
  for (const ab of Object.values(ABILITIES)) {
    const o = ab.offered ? ab.offered(g) : true;
    // an array: an instance an arg; a null in it is a place kept, so instances of abilities that
    // share their args (a push and a pull of the same things) go side by side
    if (Array.isArray(o)) o.forEach((arg, k) => arg != null && out.push({ id: `${ab.id}:${arg}`, ab, arg, k }));
    else if (o) out.push({ id: ab.id, ab, arg: undefined, k: 0 });
  }
  return out.sort((a, b) => a.ab.order - b.ab.order || a.k - b.k || a.ab.n - b.ab.n);
}

// What may stand on the row now, in order.
export const variableIds = (g) => offered(g).filter((x) => x.ab.row).map((x) => x.id);

// The first of what the ground you stand on offers (stairs, a corpse, grass to inspect): what the
// wide button does, or null.
export function contextId(g) {
  return offered(g).find((x) => x.ab.context)?.id ?? null;
}

// The row's two places, and what is in each: [id or null, id or null]. A thing to do keeps its
// place while it is offered, and a new one takes a free place; with none free it stays in the
// star's list (December 6: "when I pull an object or whatever and then the push becomes
// available, it should not switch places with the pull"). A new one takes the first place if it
// is free, but one whose ability asks for the second (a push) the second. So a place can be empty
// with the other full. `g.row` is the row as it was when you last acted on the map (act keeps it).
export function rowPlaces(g) {
  const ids = variableIds(g);
  const row = [0, 1].map((p) => (g.row?.[p] && ids.includes(g.row[p]) ? g.row[p] : null));
  for (const id of ids) {
    if (row.includes(id)) continue;
    const free = (ABILITIES[verbOf(id)]?.slot === 'second' ? [1, 0] : [0, 1]).find((p) => row[p] === null);
    if (free === undefined) break;
    row[free] = id;
  }
  return row;
}

// The star's list: what is on the row first, as it stands on it, then the rest of what may stand
// there, with the list's own abilities before (sense) and after (throw, wait) by their order.
export function abilityIds(g, shortcutsOnly = false) {
  const row = rowPlaces(g).filter(Boolean);
  if (shortcutsOnly) return row;
  const all = offered(g);
  const listOnly = all.filter((x) => !x.ab.row);
  return [
    ...listOnly.filter((x) => x.ab.order <= 0).map((x) => x.id),
    ...row,
    ...variableIds(g).filter((id) => !row.includes(id)),
    ...listOnly.filter((x) => x.ab.order > 0).map((x) => x.id),
  ];
}

// An ability's colour, by name, one of The Way of Tarot's eleven (December 4: "different
// abilities should have different colors. use jodos color guide to determine").
export const abilityColor = (id) => ABILITIES[verbOf(id)]?.color ?? null;

export function abilityLabel(g, id) {
  const ab = ABILITIES[verbOf(id)];
  return ab?.label ? ab.label(g, argOf(id)) : String(id ?? '');
}

export function runAbility(g, id, ev) {
  const ab = ABILITIES[verbOf(id)];
  if (ab) ab.run(g, ev, argOf(id));
}

// Is this ability (by its row id) offered now?
export const isOffered = (g, id) => abilityIds(g).includes(id);

// Waiting a turn: always offered, last in the list.
export function wait(g, ev) {
  return endTurn(g, ev);
}
defineAbility({ id: 'wait', color: 'light-blue', order: 1000, row: false, label: () => TEXT.button.waitName, run: (g, ev) => wait(g, ev) });

// The star's page: every ability offered, each in its colour; the star again closes it.
definePage('abilities', {
  options: (g) => abilityIds(g).map((id) => ({ label: abilityLabel(g, id), kind: 'action', run: 'ability', arg: id, color: abilityColor(id) })),
  closes: 'act',
});
defineRun('ability', (g, e, o, ev) => {
  g.event = null;
  runAbility(g, o.arg, ev);
});
export function openAbilities(g, ev) {
  openEvent(g, { id: 'abilities', passages: [[prose(TEXT.button.abilities)]] }, ev);
}
