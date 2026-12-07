// Corpses: what an animal leaves when it dies, holding what it carried (the golden toad its
// golden key, join ruling 31). Standing on one, its menu offers eat and take items (decisions
// 264, 276); stepping off it also closes the menu. Take items opens a page of its own, its things
// and back, which goes back to the corpse's menu. A corpse you have seen is remembered where it
// lay.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineAbility, defineMenu, defineOccupant, definePage, defineRun, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom } from '../../core/world.js';
import { openEvent, prose, eventOptions } from '../../core/pages.js';
import { openMenu } from '../../core/menu.js';
import { readout, one, groundWord } from '../../core/observe.js';
import { canCarry, gain, nameOf, brokenWord } from '../items/api.js';
import { eat } from '../body/api.js';

// The newest corpse on a square is the one on top.
export function corpseAt(room, x, y) {
  for (let k = room.corpses.length - 1; k >= 0; k--) {
    const c = room.corpses[k];
    if (c.x === x && c.y === y) return c;
  }
  return null;
}
const corpseHere = (g) => corpseAt(currentRoom(g), g.x, g.y);

defineOccupant({
  layer: 'corpse',
  order: 40,
  at: (g, room, x, y) => corpseAt(room, x, y),
  // in sight, as it is; out of sight, as you remember it
  seen: (g, room, i, vis, shown, rec) => (vis[i] ? !!rec : !!room.memCorpse[i]),
  view: () => ({ kind: 'corpse', glyph: { char: '%', drawing: 'corpse', ink: 'blood-ink' } }),
  readout: (g, room, i) => one('corpse', readout('readout.corpse', [TEXT.life.corpse, groundWord(room, i)])),
});

// What you see now of corpses, remembered.
on('saw', (g, room, vis) => {
  const { size } = terrainGrid(room.t);
  for (let i = 0; i < room.t.length; i++) if (vis[i]) room.memCorpse[i] = !!corpseAt(room, i % size, Math.floor(i / size));
});

// An animal dies: its corpse, where it fell, of its kind, with what it carried (the golden toad its
// golden key) and its meat, by its size.
on('kill', (g, victim) => {
  const items = (victim.carries ?? victim.record?.carries ?? []).map((it) => ({ ...it }));
  const meat = CONFIG.life.meat[KINDS.creatures[victim.kind]?.size] ?? 0;
  victim.room.corpses.push({ kind: victim.kind ?? null, x: victim.x, y: victim.y, items, meat });
});

// The corpse's menu (esoteric, decision 264): eat it, or take what it has on a page of its own.
defineMenu('corpse', {
  overMap: true,
  title: () => TEXT.context.corpse,
  entries: (g) => [
    { label: TEXT.menu.eat, kind: 'action', disabled: !(corpseHere(g)?.meat > 0), run: 'eat' },
    { label: TEXT.menu.takeItems, kind: 'action', disabled: false, run: 'loot' },
  ],
});
defineAbility({
  id: 'corpse',
  color: 'violet', // sacrifice, death
  order: 20,
  context: true,
  offered: (g) => !!corpseHere(g),
  label: () => TEXT.context.corpse,
  run: (g) => openMenu(g, 'corpse'),
});

// Eating it: a meal of its meat at a time, or what the belly has room for, and a turn (part 08
// D5). It relieves hunger and nothing else: no hp (Roy, December 6). Its meat carries the animal's
// own colour as a slight taint (part 05 rule 15). It stays, with whatever is left of it. With no
// room in the belly, nothing, and no turn.
defineRun('eat', (g, e, o, ev) => {
  const corpse = corpseHere(g);
  if (!corpse || !(corpse.meat > 0)) return;
  const color = KINDS.creatures[corpse.kind]?.color ?? null;
  const ate = eat(g, { meals: Math.min(1, corpse.meat), color, weight: 'slight', source: `meat:${corpse.kind}` }, ev);
  if (!ate) return say(g, TEXT.body.log.full, 'plain');
  corpse.meat = Math.max(0, corpse.meat - ate);
  say(g, TEXT.life.log.eat, 'good');
  ev.push({ type: 'eat', x: g.x, y: g.y });
  endTurn(g, ev);
});

// Take items: its things, and back to the corpse's menu.
const lootPassages = (e) => {
  e.passages = [[prose(TEXT.context.corpse)]];
};
defineRun('loot', (g, e, o, ev) => {
  openEvent(g, { id: 'loot', passages: [] }, ev, true); // back returns to the corpse's menu
  lootPassages(g.event);
});
definePage('loot', {
  options: (g) => (corpseHere(g)?.items ?? []).map((it, i) => ({ label: nameOf(it), kind: 'item', run: 'take', arg: i, place: brokenWord(it) })),
});
defineRun('take', (g, e, o) => {
  const items = corpseHere(g)?.items ?? [];
  if (!items[o.arg]) return;
  if (!canCarry(g, items[o.arg].key)) return say(g, TEXT.items.log.handsFull, 'plain');
  const [it] = items.splice(o.arg, 1);
  gain(g, it, TEXT.items.log.take(nameOf(it)));
  lootPassages(e);
  e.cursor = Math.min(e.cursor, eventOptions(g).length - 1);
});
