// The great door, its slots and the crowns, the throne room and the computer: the win (part 01 rule
// 76, part 06 rules 32 to 34, part 07 rule 88, the join's ruling 1).
//
// The great door is the `G` of a level picture (level 12, between the throne room `[1,1]` and the
// bottom `[1,2]`). Shut, it is a terrain of its own in both rooms (`greatDoorShut`): nothing passes
// it, no body, gas, water, sound or light, and the two rooms are not joined at all. Walked into, its
// page: its three slots in a row (in the plan's order: the Lantern's, the Shell's, the Guide's),
// each empty or holding its crown (the upper half of its lord's sign, in its colour), and under each
// the lord's name once you have met it. When a lord dies, wherever it dies, its crown is in its slot
// at once (fight.js). On the turn the third is there, the door opens by itself, a great noise on its
// level, and stays open: an open gap in both rooms and a passage between them. Inside, the computer
// (the items' fixture, `$`): walked into, its page (his); `use it` ends the game, won (the body's
// endGame).
//
// Why a terrain of its own and not the legend's `greatDoor`: defining `greatDoor` would make the
// loader join the two rooms by a passage while the door is shut, which the frozen levels test does
// not expect (it leaves the great door's passage out). So the legend's `G` stands as wall when the
// levels are built, and the lords turn it into the door here as each game's levels are made. The
// view still calls it `greatDoor`, the art's look for it (three of drawing 34 side by side).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { addChoices, defineBump, defineTerrain, definePage, defineRun, on } from '../../core/hooks.js';
import { canSay, sayAnyway } from '../../core/log.js';
import { readout, one } from '../../core/observe.js';
import { openPage, prose } from '../../core/pages.js';
import { setTerrain, noise, DIRS, OPP } from '../../core/world.js';
import { endGame } from '../body/api.js';
import { row, nameOf } from './state.js';

const T = () => TEXT.lords;

// The shut door, a wall you can walk into (its page). Held on: "great door, shut".
defineTerrain('greatDoorShut', {
  walk: false, sight: false, corner: true, solid: true, lie: false, fly: false, bump: true, creature: false, meet: true,
  glyph: { char: '#', drawing: 34, color: 'white' },
  readout: () => one('lords.door', readout('lords.door.shut', [T().door.name, T().door.shut])),
});
defineBump('greatDoorShut', (g, room, x, y, ev) => openDoor(g, ev));
// The art draws it by the legend's key.
on('cell', (g, room, i, cell) => {
  if (room.t[i] === 'greatDoorShut') cell.t = 'greatDoor';
});

// Each game's levels: every `G` at a side's middle becomes the shut door; the level keeps where its
// two halves are, and the square inside the door is kept free of lords (rule 34).
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    const { doors, arrivals, idx } = terrainGrid(room.t);
    for (const d of DIRS) {
      const [x, y] = doors[d];
      if (room.picture?.[y]?.[x] !== 'G') continue;
      setTerrain(room, idx(x, y), 'greatDoorShut');
      ((level.sys.lords ??= {}).doors ??= []).push({ room: room.id, side: d, x, y });
      (room.sys.lords ??= {}).beforeDoor = { x: arrivals[d][0], y: arrivals[d][1] };
    }
  }
}, { order: 60 });

// The levels with a great door (one, level 12), and whether it is open.
const doorLevels = (g) => (g.levels ?? []).filter((l) => l.sys?.lords?.doors?.length);
export const doorOpen = (g) => !!g.sys.lords?.doorOpen;
export const allCrowns = (g) => (g.crowns ?? []).length > 0 && g.crowns.every(Boolean);

// The door's page: a line a slot, its crown or the empty slot, and under it its lord's name once met.
export function doorLines(g) {
  return (g.lords ?? []).map((L) => {
    const R = row(L);
    const glyph = g.crowns[L.slot]
      ? { char: R.char, drawing: `lord-${R.sign}`, cut: 'upper', color: R.color }
      : { char: '_', drawing: 'tile', color: 'white' };
    const met = L.met || L.named || L.dead;
    return [{ ...prose(met ? nameOf(L) : ''), glyph, ...(met && { color: R.color }) }];
  });
}
export function openDoor(g, ev) {
  openPage(g, { id: 'lords.door', title: T().door.name, passages: doorLines(g) }, ev);
}
definePage('lords.door', {});

// The third crown: the door opens by itself, wherever you are; a great noise on its level.
export function openGreatDoor(g, ev) {
  if (doorOpen(g)) return;
  (g.sys.lords ??= {}).doorOpen = true;
  for (const level of doorLevels(g)) {
    const halves = level.sys.lords.doors;
    for (const h of halves) setTerrain(level.places[h.room], h.y * 7 + h.x, 'door');
    for (const h of halves) {
      const room = level.places[h.room];
      const other = halves.find((o) => o !== h && o.side === OPP[h.side]);
      if (!other || room.nb[h.side] != null) continue;
      const pass = { kind: 'open', a: room.id, b: other.room, side: h.side };
      room.nb[h.side] = other.room;
      level.places[other.room].nb[other.side] = room.id;
      room.pass[h.side] = pass;
      level.places[other.room].pass[other.side] = pass;
      level.passages.push(pass);
    }
    if (level === g.level) noise(g, { room: halves[0].room, x: halves[0].x, y: halves[0].y, loud: CONFIG.lords.doorLoud }, ev);
  }
  sayAnyway(g, T().log.doorOpens, 'slot');
  ev.push({ type: 'doorOpens' });
}

// The computer: its page is the items' (his words); with the three crowns in place, using it ends
// the game, won.
addChoices('computer', (g) => (allCrowns(g) ? [{ label: T().computer.use, kind: 'action', run: 'lords.useComputer' }] : []));
defineRun('lords.useComputer', (g, e, o, ev) => {
  if (!allCrowns(g)) return;
  endGame(g, 'won', ev);
});

export const canSayDoor = (g) => canSay(g, T().log.doorOpens);
