// The log (ARCHITECTURE.md 2.12): what is said, at most two wrapped lines an action, counted
// repeats, and what comes by itself said once a game.

import { CONFIG } from '../config.js';
import { TEXT, isSlot } from '../text.js';
import { first } from './hooks.js';
import { groundWord } from './observe.js';

// The log is monospaced and wraps at spaces. Count the actual lines a status uses
// so a two-line observation leaves no room for a second status in the same action.
export function statusLines(text) {
  let lines = 1;
  let used = 0;
  for (const word of text.split(' ')) {
    let width = word.length;
    if (used > 0 && used + 1 + width <= CONFIG.logWidth) {
      used += 1 + width;
      continue;
    }
    if (used > 0) lines++;
    while (width > CONFIG.logWidth) {
      lines++;
      width -= CONFIG.logWidth;
    }
    used = width;
  }
  return lines;
}

// At most two wrapped lines per action ("2 lines at a time"). The first status an action says
// is `fresh`. kind: plain good bad observe story slot. In an action (act), a line with no room left
// for it goes unsaid, whatever system says it: the log keeps the two lines itself (the merge of the
// levels, December 7: a fall, a death, a crisis each ran to three). Lines that must be said go
// through sayAnyway, which makes room. The first line of an action is always said.
export function say(g, text, kind, force = false) {
  if (!force && g.acting && g.said > 0 && !canSay(g, text)) {
    return { id: null, actionId: g.fresh, turn: g.turn, text, kind, unsaid: true };
  }
  const id = g.nextLogId++;
  if (g.said === 0) g.fresh = id;
  g.said += statusLines(text);
  const line = { id, actionId: g.fresh, turn: g.turn, text, kind: isSlot(text) ? 'slot' : kind };
  g.log.push(line);
  return line;
}

// Has the action under way room for another line? For lines that can wait or go unsaid.
export const canSay = (g, text) => g.said + statusLines(text) <= CONFIG.saysAtMost;

// A line that must be said, within the two (dying; collapsing): if the action under way has no room
// left for it, the lines it said last are let go until there is (the player never saw them), but
// never another that had to be said.
export function sayAnyway(g, text, kind) {
  makeRoom(g, text);
  const line = say(g, text, kind, true);
  line.kept = true;
  return line;
}

// Room for a line that matters more than what the action said after it began (dying; what a dig
// found, over a "you are spent" that came in its turns): the action's latest lines are let go,
// never one that had to be said (nor, with `keepFirst`, the first it said), until the line fits or
// nothing more can go.
export function makeRoom(g, text, keepFirst = false) {
  while (!canSay(g, text)) {
    let k = g.log.length - 1;
    while (k >= 0 && g.log[k].actionId === g.fresh && g.log[k].kept) k--;
    if (k < 0 || g.log[k].actionId !== g.fresh || (keepFirst && g.log[k].id === g.fresh)) break;
    const [gone] = g.log.splice(k, 1);
    g.said = Math.max(0, g.said - statusLines(gone.text));
  }
}

// A line that comes by itself, unasked (entering a room, say), is said once a game and
// never again: "as a principle you shouldn't get messages like this repeatedly"
// (decision 375). What you ask for, by holding on something, can still be said again.
export function sayUnbidden(g, id, text) {
  if (g.observed[id]) return;
  g.observed[id] = true;
  say(g, text, 'observe');
}

// What you arrive in, going down: grass, or dirt (his two, November 20), by the square you come to;
// any other ground by its readout word in the form of his dirt line (the merge of the levels: water
// and ash read "dirt"). A tile reads as dirt, as built.
export function descendLine(g) {
  let room = g.level.places[g.room];
  const i = g.y * Math.sqrt(room.t.length) + g.x;
  // come down a rope or a ladder: the ground it stands on, kept on the hole above (review fixes:
  // it said "dirt" for any)
  if (room.t[i] === 'rope' || room.t[i] === 'ladder') {
    const up = room.ropeUp;
    const hole = (up ? g.levels?.[up.depth]?.places[up.room] : g.levels?.[g.depth - 1]?.places[g.room])?.hole;
    const under = room.t[i] === 'rope' ? hole?.under : hole?.ladderUnder;
    if (under) room = { ...room, t: room.t.map((t, k) => (k === i ? under : t)) };
  }
  if (room.t[i] === 'grass') return TEXT.log.descend.grass;
  const word = room.t[i] === 'floor' ? null : groundWord(room, i);
  return word && word !== TEXT.readout.ground.floor ? TEXT.log.descendOn(word) : TEXT.log.descend.dirt;
}
export function sayDescend(g) {
  const line = say(g, descendLine(g), 'story');
  line.arrival = true;
}

// The log as the screen shows it: a line said again and again is one row, counted (decisions
// 351, 352); a gained thing's name underlined while you still have it (the `logLink` hooks give
// its name and whether you hold it).
export function logView(g) {
  const rows = [];
  for (const line of g.log) {
    const previous = rows[rows.length - 1];
    if (previous && previous.text === line.text) {
      // Keep every occurrence in the history. The visible row belongs to the latest action.
      rows[rows.length - 1] = { ...line, count: (previous.count ?? 1) + 1 };
    } else {
      rows.push({ ...line });
    }
  }
  for (const row of rows) {
    const link = row.item ? first('logLink', g, row.item) : null;
    if (link) row.link = link;
    delete row.item;
    delete row.kept;
  }
  return rows;
}
