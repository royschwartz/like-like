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
import { awakeInSight } from '../../core/sight.js';
import { sayings, sayObserved } from '../../core/observe.js';
import { canCarry, gain, looseIn } from '../items/api.js';
import { exert } from '../body/api.js';

// How many helpings of worms a room's ground holds now (0 where it keeps none).
export const wormsIn = (room) => stockAt(room, 'worms')?.now ?? 0;

// What the toad's ground would tell you now: worms under it, or none ("struggles", "still").
// Purplish grass whose room keeps no worms (a level not filled yet) has none to give.
const wormsNow = (room) => ((stockAt(room, 'worms')?.now ?? 0) > 0 ? 'struggles' : 'still');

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
      const told = wormsNow(room);
      const line = lines[told];
      if (!canSay(g, line)) return;
      say(g, line, 'observe');
      room.toldWorms = told;
      // An ability gained is said with what gained it, though the two run past two lines: his two
      // lines, one after the other (provisional).
      if (!g.known.worms) say(g, lines.gained, 'good');
      g.known.worms = true;
      return;
    }
    const { name, list } = grassLines(kind);
    const last = list.findIndex((it) => it.id === g.lastObserved[name]);
    sayObserved(g, name, list.find((it) => !g.observed[it.id]) ?? list[(last + 1) % list.length]);
  }, false);
}

defineAbility({
  id: 'inspect',
  color: 'light-green', // the grass: nature toward the sky
  order: 30,
  context: true,
  offered: (g) => groundHere(g) === 'grass' && worthInspecting(g),
  label: () => TEXT.context.inspect,
  run: (g, ev) => inspectGround(g, ev),
});

// Several turns that stop as soon as something awake is in sight, so nothing can strike you while
// you do it: it has to come into sight first. Returns true if every turn passed quietly. `stopped`
// is said if there is room for it.
function quietTurns(g, n, stopped, ev) {
  if (awakeInSight(g)) {
    say(g, stopped, 'plain');
    return false;
  }
  g.busy = true;
  let quiet = true;
  for (let k = 0; k < n && quiet; k++) {
    const t = endTurn(g, ev);
    if (t.died) quiet = false;
    else if (t.hit || awakeInSight(g)) {
      if (canSay(g, stopped)) say(g, stopped, 'plain');
      quiet = false;
    }
  }
  g.busy = false;
  return quiet;
}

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
  currentRoom(g).toldWorms = wormsNow(currentRoom(g));
  // what the dig found is said over what came by itself in its turns (two lines an action)
  makeRoom(g, none() ? TEXT.life.log.digNothing : TEXT.life.log.digFound, true);
  if (none()) say(g, TEXT.life.log.digNothing, 'plain');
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
    return !awakeInSight(g) && !!g.known.worms && canDig(g) && !(room.toldWorms === 'still' && wormsNow(room) === 'still');
  },
  label: () => TEXT.menu.dig,
  run: (g, ev) => dig(g, ev),
});
