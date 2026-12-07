// What is learned is kept for good (part 04 rules 35 to 37): properties are the same in every game;
// the game keeps a list of what you have found out and carries it into every later game (a `keep`
// event, which main.js stores; newGame hands it back as g.kept.matter). It stands on the attributes
// page, titled known (his slot; part 04's stand-in), the three latest lines and a way to the rest;
// the same lines stand on a thing's own page under its plain words. Nothing in it is prose: a
// colour's lines are its state words, a thing's are colour words and one of slight, plain, heavy.
//
// A colour's five lines: measure, excess, place, bane, weapon. A thing's: liquid, vapour, strength,
// manner (a stone's or a special thing's). A line not yet found shows `?`.

import { TEXT } from '../../text.js';
import { addChoices, defineAttribute, definePage, defineRun, on } from '../../core/hooks.js';
import { keep } from '../../core/state.js';
import { openEvent, prose } from '../../core/pages.js';
import { ms } from './state.js';
import { later } from './tell.js';
import { COLOURS } from './colours.js';

const T = () => TEXT.matter;
// a thing's name, without the brackets of a name still his to write (the built worms' "[worms]")
const nameOf = (key) => String(TEXT.items.thing[key] ?? T().name[key] ?? key).replace(/^\[(.*)\]$/, '$1');
const condWord = (key) => TEXT.body.condition[key] ?? key;

// What a recorded value reads as: a colour by name, a strength, a state word.
function word(line, value) {
  if (value == null) return T().unknown;
  if (['liquid', 'vapour', 'bane'].includes(line)) return T().color[value] ?? value;
  if (line === 'strength') return T().strength[value] ?? value;
  if (line === 'place') return T().placeWord[value] ?? value;
  if (line === 'weapon') return T().weaponWord[value] ?? value;
  if (line === 'manner') return T().manner[value] ?? value;
  return condWord(value) ?? T().color[value] ?? value;
}

// Learn one line: `kind` 'colour' or 'thing', its key, the line, the value. Said once an action if
// new (his slot), kept across games. Returns whether it was new.
export function learn(g, kind, key, line, value, ev = [], say_ = true) {
  if (key == null || value == null) return false;
  const K = ms(g).known;
  const table = kind === 'colour' ? K.colours : K.things;
  const rec = (table[key] ??= {});
  if (rec[line] === value) return false;
  rec[line] = value;
  const label = kind === 'colour' ? T().color[key] : nameOf(key);
  ms(g).latest.unshift(`${label}, ${T().line[line]}: ${word(line, value)}`);
  ms(g).latest.length = Math.min(ms(g).latest.length, 12);
  keep(g, 'matter', { colours: K.colours, things: K.things, latest: ms(g).latest }, ev);
  if (say_ && kind === 'thing') {
    const l = T().log.learn(nameOf(key));
    if (!ms(g).toldLearn?.[key]) {
      later(g, l, 'plain');
      (ms(g).toldLearn ??= {})[key] = true;
    }
  }
  return true;
}
export const knownOf = (g, kind, key) => (kind === 'colour' ? ms(g).known.colours[key] : ms(g).known.things[key]) ?? {};

// A new game takes up what the last games found out.
on('newGame', (g) => {
  const kept = g.kept?.matter;
  if (!kept) return;
  ms(g).known = { colours: structuredClone(kept.colours ?? {}), things: structuredClone(kept.things ?? {}) };
  // the latest lines too, kept or made again from the record (review fixes: the heading stood alone)
  ms(g).latest = Array.isArray(kept.latest) && kept.latest.length ? kept.latest.slice(0, 12) : linesOfRecord(ms(g).known).slice(-12).reverse();
}, { order: -50 });
// Every line of a record, in the order it holds them.
function linesOfRecord(K) {
  const out = [];
  for (const [c, rec] of Object.entries(K.colours ?? {})) for (const [l, v] of Object.entries(rec)) out.push(`${T().color[c] ?? c}, ${T().line[l]}: ${word(l, v)}`);
  for (const [key, rec] of Object.entries(K.things ?? {})) for (const [l, v] of Object.entries(rec)) out.push(`${nameOf(key)}, ${T().line[l]}: ${word(l, v)}`);
  return out;
}

// ---- on the attributes page -------------------------------------------------------------------------

// Its title and the three latest lines (order 90: after what ails you and the other states).
defineAttribute({
  order: 90,
  lines: (g) => {
    const latest = ms(g).latest ?? [];
    const any = Object.keys(ms(g).known.colours).length + Object.keys(ms(g).known.things).length;
    if (!any || !latest.length) return [];
    return [{ text: T().known }, ...latest.slice(0, 3).map((text) => ({ text }))];
  },
});
// `> known` on the attributes page, when anything is known: every colour and every thing met.
addChoices('psyche', (g) => {
  const any = Object.keys(ms(g).known.colours).length + Object.keys(ms(g).known.things).length;
  return any ? [{ label: T().choice.known, kind: 'action', run: 'matter.known' }] : [];
});
defineRun('matter.known', (g, e, o, ev) => {
  openEvent(g, { id: 'matter.known', title: T().known, passages: knownPassages(g) }, ev);
  g.event.parentEvent = e;
});
definePage('matter.known', {});

// The whole record: the eleven colours, each with its five lines (only those met), then every thing.
export function knownPassages(g) {
  const out = [];
  const K = ms(g).known;
  for (const c of COLOURS) {
    const rec = K.colours[c];
    if (!rec) continue;
    const lines = ['measure', 'excess', 'place', 'bane', 'weapon'].map((l) => `${T().line[l]} ${word(l, rec[l])}`);
    out.push([{ ...prose(T().color[c]), color: c }, prose(lines.join(', '))]);
  }
  for (const [key, rec] of Object.entries(K.things)) {
    const lines = Object.keys(rec).map((l) => `${T().line[l]} ${word(l, rec[l])}`);
    out.push([prose(nameOf(key)), prose(lines.join(', '))]);
  }
  return out;
}
// A thing's lines as its own page shows them: what has been found, or nothing.
export function thingLines(g, key) {
  const rec = ms(g).known.things[key];
  if (!rec) return null;
  return Object.keys(rec).map((l) => `${T().line[l]} ${word(l, rec[l])}`).join(', ');
}
