// What you know of magic, and the books (part 02 rules 11 to 16): reading an act from a book in
// your hands at a lit square with a quiet mind (a night; half at a table), studying a dim act
// clear, holding five acts by heart, letting one go and taking it back, degrees by school, and what
// water does to a book. A book's page lists its acts (unread, or by name, dim or clear) and offers
// `> read`, `> study`, `> take by heart` before the item's own choices.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, RUNS, defineRun, on } from '../../core/hooks.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { roomLight } from '../../core/sight.js';
import { atOf, itemRow, gone, LAST, addItemChoices, looseIn } from '../items/api.js';
import { hasCondition, carefulWork, residueOf, load, gradeOf } from '../body/api.js';
import { thingWet, isWet } from '../environment/api.js';
import { ms, standing, liftOn } from './state.js';
import { BOOKS, BOOK_OF_ACT, SCHOOLS } from './acts.js';
import { workTurns } from './work.js';

const M = () => CONFIG.magic;
const T = () => TEXT.magic;
export const actRow = (key) => KINDS.acts[key] ?? null;
export const actName = (key) => T().act[key] ?? key;

// ---- knowing ----------------------------------------------------------------------------------

export const knownOf = (g, act) => ms(g).known[act] ?? null;
export const isClear = (g, act) => knownOf(g, act) === 'clear';
export const byHeart = (g, act) => ms(g).heart.includes(act);
export const heartFull = (g) => ms(g).heart.length >= M().heart;

// Your degree in a school (rule 15): its clear acts, by heart or not, counted in threes.
export const clearIn = (g, school) => Object.entries(ms(g).known).filter(([a, k]) => k === 'clear' && actRow(a)?.school === school).length;
export const degreeOf = (g, school) => Math.min(3, Math.floor(clearIn(g, school) / M().degreeEvery));
// The degrees an act's book asks that you lack: one doubt, unready, each (rule 15).
export const unreadyOf = (g, act) => {
  const row = actRow(act);
  return row ? Math.max(0, (M().asks[row.book] ?? 0) - degreeOf(g, row.school)) : 0;
};

export function makeClear(g, act) {
  if (!knownOf(g, act)) return false;
  ms(g).known[act] = 'clear';
  return true;
}
// Into your heart if there is room (rule 14).
export function takeToHeart(g, act) {
  if (byHeart(g, act) || heartFull(g)) return false;
  ms(g).heart.push(act);
  return true;
}
export function letGo(g, act) {
  const s = ms(g);
  const k = s.heart.indexOf(act);
  if (k < 0) return false;
  s.heart.splice(k, 1);
  return true;
}

// ---- books --------------------------------------------------------------------------------------

export const bookRowOf = (it) => (it ? itemRow(it.key)?.book ?? null : null);
export const isBook = (it) => !!bookRowOf(it);
export const bookKeyOf = (act) => BOOK_OF_ACT[act] ?? null;
// What a book still teaches (rule 16): ruined, nothing; poor, all but its last act.
export function actsIn(it) {
  const b = bookRowOf(it);
  if (!b || gone(it)) return [];
  return (it.ruin ?? 0) >= 2 ? b.acts.slice(0, -1) : b.acts;
}
export const booksCarried = (g) => g.items.filter(isBook);

// A book's cover colour on the thing, so the inventory writes its name in it (rule 11; items'
// colorOf reads `color`).
function colourBook(it) {
  const b = bookRowOf(it);
  if (b && !it.color) it.color = b.color;
}
on('levelBuilt', (g, level) => {
  for (const room of level.rooms ?? []) {
    for (const it of room.loose ?? []) colourBook(it);
    for (const fx of Object.values(room.fx ?? {})) for (const it of fx.items ?? []) colourBook(it);
  }
});
// a book come by otherwise (bought, given) takes its colour as you carry it
on('afterAct', (g) => {
  for (const it of g.items ?? []) colourBook(it);
});

// ---- reading (rule 12) ------------------------------------------------------------------------------

// Is a table beside you (or under you)? At one, study takes half the time.
function atTable(g) {
  const room = currentRoom(g);
  const { size, idx } = terrainGrid(room.t);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const [x, y] = [g.x + dx, g.y + dy];
      if (x >= 0 && y >= 0 && x < size && y < size && room.t[idx(x, y)] === 'table') return true;
    }
  }
  return false;
}
// Is your square lit by the place (your hands hold the book, so no torch)? The dark gaze's own
// light does not count (rule 3.4: "reading still needs light").
export function litForReading(g) {
  const room = currentRoom(g);
  const s = ms(g);
  s.reading = true;
  try {
    return !!roomLight(room, [], g)[terrainGrid(room.t).idx(g.x, g.y)];
  } finally {
    s.reading = false;
  }
}
// Why you cannot read now, or null: the light, your sight, a quiet mind (rule 12: careful work,
// barred to the stirred, the confused, and the mad from the heavy grade on).
export function cannotRead(g) {
  if (!litForReading(g)) return T().log.noLight;
  if (g.body && hasCondition(g, g, 'blind')) return T().log.cannot;
  if (g.body && (carefulWork(g) == null || hasCondition(g, g, 'confused') || gradeOf(residueOf(g, 'vapour')) >= 3)) return T().log.noMind;
  return null;
}
const turnsFor = (g, base) => Math.max(1, Math.round(base * (atTable(g) ? M().read.table : 1)));

// The next act a book teaches that you have not read, or null.
export const unreadIn = (g, it) => actsIn(it).find((a) => !knownOf(g, a)) ?? null;
// The next dim act in it, or null.
export const dimIn = (g, it) => actsIn(it).find((a) => knownOf(g, a) === 'dim') ?? null;
// The next act of it you know but do not hold, while there is room, or null.
export const backIn = (g, it) => (heartFull(g) ? null : actsIn(it).find((a) => knownOf(g, a) && !byHeart(g, a)) ?? null);

// The book into your hands (reading needs it there), as the item page's equip does.
function inHands(g, e) {
  const it = g.items[e.item];
  if (!it || atOf(it) === 'hand') return true;
  RUNS.equip?.(g, e, {}, []);
  return atOf(g.items[e.item] ?? it) === 'hand';
}

// A night's reading, an hour's taking back: the turns pass, and are kept where it broke off.
// `what` names the work ('read:act', 'study:act', 'back:act'). Returns whether it was finished.
function study(g, what, base, ev) {
  const s = ms(g);
  const need = turnsFor(g, base);
  const left = Math.max(1, need - Math.round((s.progress[what] ?? 0) * (need / base)));
  const r = workTurns(g, left, ev, { quiet: true, keep: (gg) => !cannotRead(gg) });
  if (r.broken) {
    // kept as turns of a whole reading, so a table later still halves what is left
    s.progress[what] = (s.progress[what] ?? 0) + Math.round(r.done * (base / need));
    if (!r.died) {
      makeRoom(g, T().log.stopped);
      say(g, T().log.stopped, 'plain');
    }
    return false;
  }
  delete s.progress[what];
  return true;
}

// Start a reading from a book's page: e is the item page.
function beginRead(g, e, ev, kind) {
  const it = g.items[e.item];
  if (!it) return;
  const act = kind === 'read' ? unreadIn(g, it) : kind === 'study' ? dimIn(g, it) : backIn(g, it);
  if (!act) return;
  const no = cannotRead(g);
  if (no) return say(g, no, 'plain');
  if (!inHands(g, e)) return;
  g.event = null;
  const base = kind === 'back' ? M().read.takeBack : kind === 'study' ? M().read.study : M().read.act;
  if (!study(g, `${kind}:${act}`, base, ev)) return;
  const s = ms(g);
  const name = actName(act);
  let line;
  if (kind === 'read') {
    s.known[act] = 'dim';
    // the meaning of the letter: the next act read is clear at once
    if (standing(g, 'meaningOfLetter')) {
      s.known[act] = 'clear';
      liftOn(g, 'meaningOfLetter');
    }
    // deep study loads the head (rule 12)
    if (bookRowOf(it)?.body === 'largeBook' && g.body) load(g, 'vapour', M().largeVapour);
    line = takeToHeart(g, act) ? T().log.byHeart(name) : `${T().log.read(name)}, ${T().log.heartFull}`;
  } else if (kind === 'study') {
    makeClear(g, act);
    line = T().log.studied(name);
  } else {
    takeToHeart(g, act);
    line = T().log.byHeart(name);
  }
  makeRoom(g, line);
  say(g, line, 'good');
}
defineRun('magic.read', (g, e, o, ev) => beginRead(g, e, ev, 'read'));
defineRun('magic.study', (g, e, o, ev) => beginRead(g, e, ev, 'study'));
defineRun('magic.back', (g, e, o, ev) => beginRead(g, e, ev, 'back'));

// A book's page: its acts (unread, or by name with dim or clear), then read, study, take by heart.
addItemChoices(5, (g, e, it) => {
  const b = bookRowOf(it);
  if (!b) return [];
  const s = ms(g);
  const C = T().choice;
  const W = T().word;
  const list = actsIn(it).map((act) => {
    const k = knownOf(g, act);
    if (!k) {
      // unread: its name only once the meaning of the letter has shown it
      return { label: s.named[it.key] ? actName(act) : W.unread, kind: 'item', place: s.named[it.key] ? W.unread : null, disabled: true };
    }
    const place = [W[k], byHeart(g, act) ? W.byHeart : null].filter(Boolean).join(', ');
    return { label: actName(act), kind: 'item', run: 'magic.actPage', arg: act, place, color: actRow(act).color };
  });
  if (unreadIn(g, it)) list.push({ label: C.read, kind: 'action', run: 'magic.read' });
  if (dimIn(g, it)) list.push({ label: C.study, kind: 'action', run: 'magic.study' });
  if (backIn(g, it)) list.push({ label: C.takeBack, kind: 'action', run: 'magic.back' });
  return list;
});

// The meaning of the letter: the next unread book you open shows its acts' names (rule 3.4).
on('afterAct', (g) => {
  const e = g.event;
  if (e?.id !== 'item' || !standing(g, 'meaningOfLetter')) return;
  const it = g.items[e.item];
  if (!isBook(it) || ms(g).named[it.key] || !unreadIn(g, it)) return;
  if (actsIn(it).some((a) => knownOf(g, a))) return;
  ms(g).named[it.key] = true;
  liftOn(g, 'meaningOfLetter');
  if (canSay(g, T().log.names)) say(g, T().log.names, 'plain');
});

// ---- what water does to a book (rule 16) ---------------------------------------------------------

// A book you carry that has been soaked is ruined at once; one lying in water too. Wading does not
// wet it (the environment soaks you only in deep water).
function ruin(it) {
  it.ruin = LAST;
}
on('turn.after', (g) => {
  for (const it of g.items) {
    if (!isBook(it) || gone(it) || !thingWet(g, it)) continue;
    ruin(it);
    const line = T().log.ruined(TEXT.items.thing[it.key]);
    if (canSay(g, line)) say(g, line, 'bad');
  }
  const room = currentRoom(g);
  const { idx } = terrainGrid(room.t);
  for (const it of looseIn(room) ?? []) if (isBook(it) && !gone(it) && isWet(room, idx(it.x, it.y))) ruin(it);
}, { order: 40 });

export { SCHOOLS, BOOKS };
