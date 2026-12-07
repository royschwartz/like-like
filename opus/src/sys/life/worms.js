// The ground and its worms. Inspecting the grass you stand in, by its kind: the glowing grass of
// the first room, what it looks like; the purple-green grass of the toad's room, the ground
// struggling under your hand, and the first time, that you can dig for worms now ("purple green
// grass will have worms underneath which you will realize after inspecting"). Digging for worms:
// a few turns in the purple grass, which keeps count of its worms (December 2), one helping a dig.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { defineAbility } from '../../core/hooks.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, grassOf } from '../../core/world.js';
import { stockAt } from './stocks.js';
import { quietTurns } from './busy.js';
import { isHealthy } from './health.js';
import { searchToLearn, inspectForSearch } from './searches.js';
import { awakeInSight } from '../../core/sight.js';
import { sayings, sayObserved } from '../../core/observe.js';
import { canCarry, gain, looseIn } from '../items/api.js';
import { exert } from '../body/api.js';

// How many helpings of worms a room's ground holds now (0 where it keeps none).
export const wormsIn = (room) => stockAt(room, 'worms')?.now ?? 0;

// What the toad's ground would tell you now: worms under it, or none ("struggles", "still"), or
// none and none coming back, on a level gone barren (part 05 rule 85: "the ground has gone still").
// Purplish grass whose room keeps no worms (a level not filled yet) has none to give.
const wormsNow = (g, room) => {
  if ((stockAt(room, 'worms')?.now ?? 0) > 0) return 'struggles';
  return isHealthy(g, g.level) ? 'still' : 'barren';
};
const empty = (told) => told === 'still' || told === 'barren';

const groundHere = (g) => {
  const room = currentRoom(g);
  return room.t[terrainGrid(room.t).idx(g.x, g.y)];
};
// The kind of grass you stand in: 'glowing', 'purple', or null.
const grassHere = (g) => {
  const room = currentRoom(g);
  return grassOf(room, terrainGrid(room.t).idx(g.x, g.y));
};

// The lines a grass that isn't the toad's has to tell, by its kind; plain grass, its observation's.
function grassLines(kind) {
  const name = kind ? `inspect.${kind}` : 'grass';
  return { name, list: kind ? [].concat(TEXT.life.inspect[kind]).map((text, k) => ({ id: `${name}.${k}`, text })) : sayings('grass') };
}

// Has the grass you stand in anything new to tell you (December 5: "you don't need to inspect the
// purple grass twice")? The toad's: until it has shown you that you can dig; after that, digging
// tells you whether there are worms. Other grass: while it has a line you have not had.
function worthInspecting(g) {
  const kind = grassHere(g);
  if (kind === 'purple') return !g.known.worms;
  return grassLines(kind).list.some((it) => !g.observed[it.id]);
}

function inspectGround(g, ev) {
  ev.push({ type: 'inspect', x: g.x, y: g.y });
  const room = currentRoom(g);
  const kind = grassHere(g);
  endTurn(g, ev, () => {
    if (kind === 'purple') {
      // with no worms left in it, the ground is still (December 2): his to write
      const lines = TEXT.life.inspect.purple;
      const told = wormsNow(g, room);
      const line = lines[told];
      // what you asked to see is said over what came by itself in the turn, with the ability it
      // teaches (the polish of the log: his line, two rows, went unsaid beside a toad's miss)
      makeRoom(g, g.known.worms ? line : [line, lines.gained]);
      if (!canSay(g, line)) return;
      say(g, line, 'observe');
      room.toldWorms = told;
      // An ability gained is said with what gained it, though the two run past two lines: his two
      // lines, one after the other (provisional).
      // an ability gained is said with what gained it, past two lines as built (the log's own limit
      // lets it through: core/log.js say)
      if (!g.known.worms) say(g, lines.gained, 'good', true);
      g.known.worms = true;
      return;
    }
    const { name, list } = grassLines(kind);
    const last = list.findIndex((it) => it.id === g.lastObserved[name]);
    const o = list.find((it) => !g.observed[it.id]) ?? list[(last + 1) % list.length];
    makeRoom(g, o.text);
    sayObserved(g, name, o);
  }, false);
}

defineAbility({
  id: 'inspect',
  color: 'light-green', // the grass: nature toward the sky
  order: 30,
  context: true,
  // the grass, as built; then any ground with something hidden in it you have not learned to search
  // for (searches.js)
  offered: (g) => (groundHere(g) === 'grass' && worthInspecting(g)) || !!searchToLearn(g),
  label: () => TEXT.context.inspect,
  run: (g, ev) => (groundHere(g) === 'grass' && worthInspecting(g) ? inspectGround(g, ev) : inspectForSearch(g, ev)),
});

// Digging for worms: only in the purple-green grass, which has worms underneath.
const canDig = (g) => groundHere(g) === 'grass' && grassHere(g) === 'purple';

function dig(g, ev) {
  // Ground that keeps count of its worms gives one helping a dig, and none when it has none left:
  // dug out, or eaten.
  const room = currentRoom(g);
  const ground = stockAt(room, 'worms');
  const none = () => !ground || ground.now <= 0;
  // With nowhere to carry them you find them and are told you can't take them (December 3). An
  // action says two lines at most, so then the digging itself goes unsaid.
  const cantTake = !canCarry(g, 'worms') && !none();
  if (!cantTake) say(g, TEXT.life.log.dig, 'plain');
  // a dig is a slight effort (part 08 B2)
  if (!awakeInSight(g)) exert(g, g, 'dig');
  if (!quietTurns(g, CONFIG.life.digTurns, TEXT.life.log.digStopped, ev)) return;
  // what you learn of the ground, so you aren't offered to dig it again while it is empty
  currentRoom(g).toldWorms = wormsNow(g, currentRoom(g));
  // what the dig found is said over what came by itself in its turns (two lines an action), and
  // over the digging itself where it needs both rows; none on a barren level, that the ground has
  // gone still (the polish of the log: at 31 letters a row that went unsaid beside "[you dig]")
  const nothing = currentRoom(g).toldWorms === 'barren' ? TEXT.life.inspect.purple.barren : TEXT.life.log.digNothing;
  makeRoom(g, none() ? nothing : TEXT.life.log.digFound);
  if (none()) say(g, nothing, 'plain');
  else {
    ground.now--;
    // they lie where you dug (December 1), until a hand or a pocket is free for them
    if (canCarry(g, 'worms')) gain(g, { key: 'worms' }, TEXT.life.log.digFound, 'good');
    else {
      looseIn(currentRoom(g)).push({ key: 'worms', x: g.x, y: g.y });
      say(g, TEXT.life.log.digFound, 'good');
      if (canSay(g, TEXT.items.log.handsFull)) say(g, TEXT.items.log.handsFull, 'plain');
    }
  }
  ev.push({ type: 'dig', x: g.x, y: g.y });
}

defineAbility({
  id: 'dig',
  color: 'deep-green', // nourishing nature: what feeds, under the ground
  order: 70,
  offered: (g) => {
    const room = currentRoom(g);
    return !awakeInSight(g) && !!g.known.worms && canDig(g) && !(empty(room.toldWorms) && empty(wormsNow(g, room)));
  },
  label: () => TEXT.menu.dig,
  run: (g, ev) => dig(g, ev),
});
