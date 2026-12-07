// What the screen is given (ARCHITECTURE.md section 5): view(g), plain data. The screen draws it
// and holds no rules.

import { TEXT, isSlot } from '../text.js';
import { terrainGrid } from '../grid.js';
import { KINDS, emit } from './hooks.js';
import { grassOf } from './world.js';
import { sight, roomTint } from './sight.js';
import { thingAt, observableAt } from './observe.js';
import { menuTitle, slots } from './menu.js';
import { eventOptions, pressOut } from './pages.js';
import { rowPlaces, abilityIds, abilityColor, abilityLabel, contextId } from './abilities.js';
import { barStats, perceived } from './attributes.js';
import { logView } from './log.js';

// A page line as the screen gets it.
const lineView = (l, n) => ({
  text: l.text,
  song: l.song,
  slot: isSlot(l.text),
  passage: n,
  ...(l.bracket && { bracket: true }),
  ...(l.look && { look: l.look }),
  ...(l.heading && { heading: true }),
  ...(l.link && { link: l.link }),
  ...(l.color && { color: l.color }),
  ...(l.glyph && { glyph: l.glyph }),
});

export function view(g) {
  const { room, vis, shown } = sight(g);
  const tint = roomTint(room, g);
  const cells = [];
  for (let i = 0; i < room.t.length; i++) {
    const state = room.t[i] === 'void' ? 'unknown' : shown[i] ? 'visible' : room.seen[i] ? 'remembered' : 'unknown';
    const thing = thingAt(g, room, i, vis, shown) ?? null;
    const cell = { t: room.t[i], state, thing, more: false };
    // the same name for the map and a hold, remembered squares too
    if (state !== 'unknown' && (thing?.kind ?? cell.t) === 'grass') cell.label = observableAt(g, room, i, thing).list[0].text;
    if (room.t[i] === 'grass' && grassOf(room, i)) cell.grass = grassOf(room, i);
    // how the square itself is drawn, where its kind gives a look of its own (section 5.1)
    const glyph = KINDS.terrain[room.t[i]]?.glyph;
    if (glyph) cell.glyph = glyph;
    emit('cell', g, room, i, cell);
    // in a coloured light, while you see it
    if (tint[i] && state === 'visible') cell.tint = tint[i];
    cells.push(cell);
  }
  const ctx = contextId(g);
  let menu = null;
  if (g.menu) {
    menu = {
      id: g.menu.id,
      title: menuTitle(g, g.menu),
      options: slots(g, g.menu).map((s) => (s ? { label: s.label, kind: s.kind, disabled: s.disabled, ...(s.assumed && { assumed: true }) } : null)),
      cursor: g.menu.cursor,
    };
  }
  let event = null;
  if (g.event) {
    const e = g.event;
    // A thing you walk into titles its page with its name, underlined, above all else on it
    // (December 1), a passage of its own, in lower case but for a proper name (December 3).
    const title = e.title ? [{ text: e.title, song: false, slot: false, passage: 0, title: true }] : [];
    const shift = title.length;
    event = {
      id: e.id,
      lines: [...title, ...e.passages.flatMap((p, n) => p.map((l) => lineView(l, n + shift)))],
      now: e.now > 0 ? e.now + shift : e.now,
      page: e.page ?? null, // which of its screens, where it has several (the waking)
      color: e.color ?? null, // the page's colour, by name: a sensed room's
      lowered: !!e.lowered, // its song stands lower on the page, where it stood under its notes
      song: !!e.song, // its song comes a line at a time
      fades: !!e.fades, // it fades in, all at once
      fast: e.fast ?? null, // its first words, which fade in fast
      // `part`: a choice drawn under that passage of the page, not under all of it
      options: eventOptions(g).map((o) => ({
        label: o.label,
        kind: o.kind,
        slot: isSlot(o.label),
        ...(o.said && { said: true }),
        ...(o.more && { more: true }),
        ...(o.place && { place: o.place }),
        ...(o.apart && { apart: true }),
        ...(o.color && { color: o.color }),
        ...(o.assumed && { assumed: true }),
        ...(Number.isInteger(o.part) && { part: o.part + shift }),
      })),
      cursor: e.cursor,
      out: pressOut(g),
    };
  }
  const row = !g.menu && !g.inv && !g.event;
  return {
    seed: g.seed,
    depth: g.depth,
    turn: g.turn,
    going: !!g.going, // a travel is under way: the screen sends continue, or stop
    aiming: !!g.aiming, // an aim waits for where: the next tap on the map
    look: g.look,
    outlines: g.outlines,
    room: { id: g.room, key: room.key, size: terrainGrid(room.t).size, style: room.style ?? null },
    player: { x: g.x, y: g.y },
    cells,
    stats: {
      str: perceived(g, 'str'),
      love: perceived(g, 'love'),
      will: perceived(g, 'will'),
      hp: g.hp,
      maxHp: g.maxHp,
      bar: barStats(g),
    },
    // how stirred you are, 0 to 1: the water at the end of the stat row (December 4)
    mood: g.mood ?? 0,
    // The wide button never blinks any more (decision 116); `more` stays for the screen code.
    context: { id: ctx, label: ctx ? abilityLabel(g, ctx) : '', more: false },
    // each with its place on the row, 0 or 1, which it keeps while it is offered (December 6)
    abilities: row ? rowPlaces(g).flatMap((id, place) => (id ? [{ id, label: abilityLabel(g, id), color: abilityColor(id), place }] : [])) : [],
    // sense, on the map at the start of wait's line (December 3), when it would show something
    // new (December 5: "hide sense if sense would reveal nothing new")
    sense: row && abilityIds(g).includes('sense') ? { id: 'sense', label: abilityLabel(g, 'sense'), color: abilityColor('sense') } : null,
    // wait's colour, as an ability's
    waitColor: abilityColor('wait'),
    menu,
    inv: null,
    event,
    log: logView(g),
    fresh: g.fresh,
  };
}
