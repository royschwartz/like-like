// Every registry the systems plug into (ARCHITECTURE.md section 2). A system registers from its
// own files when it is imported (src/sys/index.js imports them all, in a fixed order); nothing
// here imports a system. Registering the same id twice throws. Within one hook, handlers run
// sorted by `order` (default 0), ties in the order they were registered.
//
// This module imports nothing but the kind tables, so it is whole before any system uses it.

import { KINDS, defineKinds } from './kinds.js';

export { KINDS, defineKinds };

let made = 0; // registrations so far, for ties

const byOrder = (a, b) => a.order - b.order || a.n - b.n;
function once(table, id, what) {
  if (Object.prototype.hasOwnProperty.call(table, id)) throw new Error(`${what} "${id}" is defined twice`);
}

// ---- event hooks (2.2) ---------------------------------------------------------------------

export const HOOKS = {};

// fn(...args); `id` names its answer to beforeAct (afterAct gets them all by id).
export function on(name, fn, { order = 0, id = null } = {}) {
  if (typeof fn !== 'function') throw new Error(`hook ${name} needs a function`);
  (HOOKS[name] ??= []).push({ fn, order, id, n: made++ });
  HOOKS[name].sort(byOrder);
}

// Every handler of `name`, in order.
export function emit(name, ...args) {
  for (const h of HOOKS[name] ?? []) h.fn(...args);
}

// Every handler's answer, in order.
export function ask(name, ...args) {
  return (HOOKS[name] ?? []).map((h) => h.fn(...args));
}

// The first answer that is not null or undefined, or null.
export function first(name, ...args) {
  for (const h of HOOKS[name] ?? []) {
    const r = h.fn(...args);
    if (r != null) return r;
  }
  return null;
}

// Answers by each handler's id (its index where it has none): beforeAct's, for afterAct.
export function askById(name, ...args) {
  const out = {};
  (HOOKS[name] ?? []).forEach((h, k) => {
    out[h.id ?? k] = h.fn(...args);
  });
  return out;
}

// ---- terrain, legend, placers, occupants, bumps (2.8, 2.9, 4.1) -------------------------------

export function defineTerrain(key, spec) {
  defineKinds('terrain', [{ key, ...spec }]);
}

export const LEGEND = {};
export function defineLegend(char, spec) {
  once(LEGEND, char, 'legend character');
  LEGEND[char] = spec;
}

export const PLACERS = {};
export function definePlacer(type, fn) {
  once(PLACERS, type, 'placer');
  PLACERS[type] = fn;
}

// What stands on squares, in layers: you 0, lord 10, animal 20, item 30, corpse 40.
// { layer, order, at(g, room, x, y), all(g, room), seen(g, room, i, vis, shown, rec),
//   view(g, room, rec, i), readout(g, room, i, thing), bump(g, room, rec, ev, dir), blocks,
//   hostile(g, room, rec) }
export const OCCUPANTS = [];
export function defineOccupant(spec) {
  if (!spec?.layer || typeof spec.at !== 'function') throw new Error('an occupant needs a layer and at');
  if (OCCUPANTS.some((o) => o.layer === spec.layer)) throw new Error(`occupant "${spec.layer}" is defined twice`);
  OCCUPANTS.push({ order: 0, n: made++, ...spec });
  OCCUPANTS.sort(byOrder);
}

export const BUMPS = {};
export function defineBump(terrainKey, fn) {
  once(BUMPS, terrainKey, 'bump');
  BUMPS[terrainKey] = fn;
}

// ---- abilities (2.6) -------------------------------------------------------------------------

export const COLOURS = ['red', 'deep-yellow', 'light-yellow', 'light-green', 'deep-green', 'violet', 'flesh', 'deep-blue', 'light-blue', 'black', 'white'];

export const ABILITIES = {};
export function defineAbility(spec) {
  if (!spec?.id) throw new Error('an ability needs an id');
  once(ABILITIES, spec.id, 'ability');
  if (!COLOURS.includes(spec.color)) throw new Error(`ability "${spec.id}" needs one of the eleven colours`);
  ABILITIES[spec.id] = { order: 500, row: true, n: made++, ...spec };
}

// ---- pages, runs, choices, attributes (2.7) ---------------------------------------------------

export const PAGES = {};
export function definePage(id, spec = {}) {
  once(PAGES, id, 'page');
  PAGES[id] = { back: true, ...spec };
}

export const RUNS = {};
export function defineRun(name, fn) {
  once(RUNS, name, 'run');
  RUNS[name] = fn;
}

export const CHOICES = {};
export function addChoices(pageId, fn, { order = 0 } = {}) {
  (CHOICES[pageId] ??= []).push({ fn, order, n: made++ });
  CHOICES[pageId].sort(byOrder);
}

export const ATTRIBUTES = [];
export function defineAttribute(spec) {
  ATTRIBUTES.push({ order: 0, n: made++, ...spec });
  ATTRIBUTES.sort(byOrder);
}

// ---- aims, ways, menus (2.5, 2.11, 2.1) ------------------------------------------------------

export const AIMS = {};
export function defineAim(by, spec) {
  once(AIMS, by, 'aim');
  AIMS[by] = spec;
}

export const WAYS = {};
export function defineWay(kind, spec) {
  once(WAYS, kind, 'way');
  WAYS[kind] = spec;
}

export const MENUS = {};
export function defineMenu(id, spec) {
  once(MENUS, id, 'menu');
  MENUS[id] = spec;
}
