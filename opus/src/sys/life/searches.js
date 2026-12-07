// Small things are hidden (part 05 rule 85; part 04 rules 24 and 25): never drawn, never named when a
// square is held. They are found by inspecting a kind of ground, which tells you the first time that
// something lives in it (a line of Roy's, a slot, as the built purple grass's is) and teaches a
// search for that ground; from then the search is offered on any square of it where a stock lives,
// until you find one empty and while it stays so. A search takes a few turns and a slight effort,
// finds one helping if the stock has any, and takes it if you have somewhere to put it; with
// nowhere, it lies where you searched. One that finds nothing says so, and on a barren level that
// the ground has gone still. The built digging for worms in the purplish grass is the first of
// these (worms.js); these are part 04's others:
//
//   dig            bare dirt, sand, ash:          worms (from rot or ash), small lions, dance spiders, cold worms
//   search the grass   grass, garden, moss, a bed:   lantern worms, leaf worms, amorous beetles, naked snails, fleas, beetles, cicadas
//   turn a stone   scree, sand, rock, under things: scorpions, circle worms
//   look into the water  still, running, deep water, mire: fish, eels, leeches, round fish, constant fish
//   search the wood    roots, wood:                  tree worms
//   search the corners passages, corners, roots:     hanged spiders
//   search the clothes a closet, a chest:            poor moths
//
// What a found thing does to the hand that takes it (a scorpion's sting, a dance spider's bite) is
// its own (matter, wave B): the `life.found` hook, `(g, kind, room, i, ev)`, runs as it is found.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { KINDS, defineAbility, emit } from '../../core/hooks.js';
import { say, canSay, makeRoom } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { currentRoom, grassOf } from '../../core/world.js';
import { awakeInSight } from '../../core/sight.js';
import { canCarry, gain, layDown, nameOf } from '../items/api.js';
import { exert } from '../body/api.js';
import { stocksUnder, itemOf, takeHelping } from './stocks.js';
import { isHealthy } from './health.js';
import { quietTurns } from './busy.js';

// The searches, in the order they are offered: what each finds, in the order it looks, and its
// colour (one of the eleven, never sense's or wait's, which stand beside everything): the ground's
// own where it can be (the green of growth, deep blue open to the earth for water, black for under
// stones, violet for the dark corners, flesh for cloth, light yellow for listening to wood).
export const SEARCHES = {
  digGround: { finds: ['worms', 'smallLions', 'danceSpiders', 'coldWorms'], color: 'deep-green', not: ['purple'] },
  searchGrass: { finds: ['lanternWorms', 'leafWorms', 'amorousBeetles', 'nakedSnails', 'fleas', 'beetles', 'cicadas'], color: 'light-green' },
  turnStone: { finds: ['scorpions', 'circleWorms'], color: 'black' },
  lookInWater: { finds: ['fish', 'eels', 'leeches', 'roundFish', 'constantFish'], color: 'deep-blue' },
  searchWood: { finds: ['treeWorms'], color: 'light-yellow' },
  searchCorners: { finds: ['hangedSpiders'], color: 'violet' },
  searchClothes: { finds: ['poorMoths'], color: 'flesh' },
};

const here = (g) => {
  const room = currentRoom(g);
  return { room, i: terrainGrid(room.t).idx(g.x, g.y) };
};
const L = (g) => (g.sys.life ??= { knows: {}, told: {}, tookWay: null });
// Can a helping of this kind be taken yet: is its item made (matter's rows, wave B)?
const takeable = (kind) => !!KINDS.items[itemOf(kind)];

// The stocks a search would look in, under the square you stand on: of the kinds it finds, whose
// things can be taken, in its order. `any`: empty ones too.
function stocksFor(g, id, any = false) {
  const { room, i } = here(g);
  const S = SEARCHES[id];
  if (S.not?.some((gr) => (gr === 'purple' ? room.t[i] === 'grass' && grassOf(room, i) === 'purple' : room.t[i] === gr))) return [];
  const under = stocksUnder(room, i, any).filter((s) => S.finds.includes(s.kind) && takeable(s.kind));
  return under.sort((a, b) => S.finds.indexOf(a.kind) - S.finds.indexOf(b.kind));
}

// What you know of the searches: learned, and the rooms you have found empty (by level and place).
const told = (g) => L(g).told;
const roomKey = (g) => `${g.depth}:${g.room}:${g.x}:${g.y}`;

// ---- inspecting: learning a search --------------------------------------------------------------

// The search inspecting here would teach: the first not yet known whose stock here has something.
export function searchToLearn(g) {
  for (const id of Object.keys(SEARCHES)) {
    if (L(g).knows[id]) continue;
    if (stocksFor(g, id).length) return id;
  }
  return null;
}

// Inspecting this ground: a turn, then its line (his to write) and, the first time, the search it
// teaches.
export function inspectForSearch(g, ev) {
  const id = searchToLearn(g);
  if (!id) return;
  ev.push({ type: 'inspect', x: g.x, y: g.y });
  endTurn(g, ev, () => {
    const line = TEXT.life.inspect.ground[id];
    const gained = TEXT.life.inspect.gained(TEXT.life.search[id]);
    // asked for: said over what came by itself in the turn, with the ability it teaches (worms.js)
    makeRoom(g, [line, gained]);
    if (!canSay(g, line)) return;
    say(g, line, 'observe');
    L(g).knows[id] = true;
    // an ability gained is said with what gained it, past two rows if it must, as his worm ground's
    // two lines are (worms.js; the polish of the log: at 31 letters a row it went unsaid)
    say(g, gained, 'good', true);
  }, false);
}

// ---- searching -----------------------------------------------------------------------------------

function search(g, id, ev) {
  const { room, i } = here(g);
  const turns = CONFIG.life.search[id] ?? 2;
  say(g, TEXT.life.log.search, 'plain');
  // a search is a slight effort (part 04 rule 25; part 08 B2)
  if (!awakeInSight(g)) exert(g, g, 'dig');
  if (!quietTurns(g, turns, TEXT.life.log.searchStopped, ev)) return;
  const found = stocksFor(g, id).find((s) => s.now > 0);
  if (!found) {
    told(g)[`${id}@${roomKey(g)}`] = true;
    const line = isHealthy(g, g.level) ? TEXT.life.log.foundNothing : TEXT.life.log.stillGround;
    makeRoom(g, line, true);
    say(g, line, 'plain');
    return;
  }
  takeHelping(g, room, found.kind);
  delete told(g)[`${id}@${roomKey(g)}`];
  const it = { key: itemOf(found.kind), ...(found.taint && { taint: { ...found.taint } }) };
  const line = TEXT.life.log.found(nameOf(it));
  makeRoom(g, line, true);
  if (canCarry(g, it.key)) gain(g, it, line, 'good');
  else {
    layDown(room, it, g.x, g.y);
    say(g, line, 'good');
    if (canSay(g, TEXT.items.log.handsFull)) say(g, TEXT.items.log.handsFull, 'plain');
  }
  emit('life.found', g, found.kind, room, i, ev);
  ev.push({ type: 'search', x: g.x, y: g.y });
}

// Each search: offered once learned, where its stock lives under you and its things can be taken,
// with nothing awake in sight, and not where you found it empty while it still is.
Object.entries(SEARCHES).forEach(([id, S], k) => {
  defineAbility({
    id: `life.${id}`,
    color: S.color,
    order: 71 + k,
    offered: (g) => {
      if (!L(g).knows[id] || awakeInSight(g)) return false;
      const list = stocksFor(g, id, true);
      if (!list.length) return false;
      return !(told(g)[`${id}@${roomKey(g)}`] && !list.some((s) => s.now > 0));
    },
    label: () => TEXT.life.search[id],
    run: (g, ev) => search(g, id, ev),
  });
});
