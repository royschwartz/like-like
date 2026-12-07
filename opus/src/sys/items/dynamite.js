// Dynamite (part 07 rule 87; Roy, December 6: "dynamite blows holes, and can't be lit in water").
// A stick of waxed paper with a fuse: small, a pocket. It is lit as any light is (light.js: at a
// flame or with a match, in a turn, in your hands; never standing in water or wet); its fuse then
// burns 3 turns and it goes off at the end of the third, where it is: in your hands, where it was
// put down, or where it landed thrown. A lit stick that lands in water goes out; caught in a fire
// it goes off at once. A soaked stick will not light for 60 turns (`soak`, for environment).
//
// What the blast does to a place is part 01's (its rule 81): environment answers the `blast` hook
// (g, { room, x, y }, ev) => true when it has done it. Until it does, the blast here: a grave harm
// on its square, a heavy one beside it, a great noise, and on dry ground with a room below a hole
// down. A lord takes no harm from it (only a magic weapon harms a lord: lords' to keep).

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { terrainGrid } from '../../grid.js';
import { first, on } from '../../core/hooks.js';
import { say, makeRoom } from '../../core/log.js';
import { currentRoom, terrainKind, setTerrain, noise } from '../../core/world.js';
import { levelAt } from '../../core/ways.js';
import { harm } from '../body/api.js';
import { animalsIn } from '../animals/api.js';
import { atOf, rowOf } from './carry.js';
import { looseIn, layDown } from './ground.js';
import { isWater, wetAt } from './light.js';
import { addStateWords } from './registry.js';

const D = () => CONFIG.items.dynamite;
const isStick = (it) => !!rowOf(it?.key)?.fuse;

// A thing soaked (environment's water): it will not light for a while; a lit one goes out.
export function soak(g, it) {
  if (!it) return;
  if (rowOf(it.key)?.fuse || rowOf(it.key)?.soaks || rowOf(it.key)?.light) it.wet = g.turn + D().wet;
  delete it.lit;
}
addStateWords((it) => (it.lit && isStick(it) ? TEXT.items.doing.lit : null));

// The blast on square (x, y) of `room` (on the level you are on).
export function blast(g, room, x, y, ev) {
  makeRoom(g, TEXT.items.log.blast);
  say(g, TEXT.items.log.blast, 'bad');
  ev.push({ type: 'blast', x, y });
  if (first('blast', g, { room, x, y }, ev)) return;
  const near = (ax, ay) => Math.max(Math.abs(ax - x), Math.abs(ay - y));
  // you, and the animals, on its square and beside it
  if (room === currentRoom(g)) {
    const d = near(g.x, g.y);
    if (d <= 1) harm(g, g, { much: d ? D().beside : D().onSquare, kind: 'blunt', by: 'world' }, ev);
  }
  for (const a of [...animalsIn(room)]) {
    const d = near(a.x, a.y);
    if (d <= 1 && a.hp > 0) harm(g, a, { much: d ? D().beside : D().onSquare, kind: 'blunt', by: g }, ev);
  }
  noise(g, { room: room.id, x, y, loud: D().loud }, ev);
  holeAt(g, room, x, y);
}

// A hole through a dry floor with a room below (one hole a room at most): what lay there falls.
function holeAt(g, room, x, y) {
  const { idx, size } = terrainGrid(room.t);
  const i = idx(x, y);
  const t = room.t[i];
  const k = terrainKind(t);
  if (room.hole || !k.walk || !k.lie || k.bump || k.passage || isWater(t) || room.style === 'tiled') return;
  const below = levelAt(g, room.depth + 1)?.places[room.id];
  if (!below) return;
  const bk = terrainKind(below.t[idx(x, y)]);
  if (!bk.walk || bk.bump || bk.passage) return;
  let out = { x, y };
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
    const [nx, ny] = [x + dx, y + dy];
    if (nx < 1 || ny < 1 || nx >= size - 1 || ny >= size - 1) continue;
    const nk = terrainKind(room.t[idx(nx, ny)]);
    if (nk.walk && !nk.bump && !nk.passage) {
      out = { x: nx, y: ny };
      break;
    }
  }
  room.hole = { x, y, out, rope: null, tiedTo: null, under: null, below: { depth: room.depth + 1, room: room.id, x, y } };
  setTerrain(room, i, 'hole');
  const falling = looseIn(room).filter((it) => it.x === x && it.y === y);
  room.loose = looseIn(room).filter((it) => !falling.includes(it));
  for (const it of falling) {
    const { x: _x, y: _y, ...rest } = it;
    layDown(below, rest, x, y);
  }
}

// The fuse burns: in your hands (or anywhere on you), and where it lies on the level you are on.
on('turn.you', (g, ev) => {
  for (const it of [...g.items]) {
    if (!isStick(it) || !it.lit) continue;
    it.lit -= 1;
    if (it.lit > 0) continue;
    g.items.splice(g.items.indexOf(it), 1);
    blast(g, currentRoom(g), g.x, g.y, ev);
  }
}, { order: 25 });
on('turn.world', (g, ev) => {
  for (const room of g.level.rooms) {
    for (const it of [...looseIn(room)]) {
      if (!isStick(it)) continue;
      const i = terrainGrid(room.t).idx(it.x, it.y);
      // caught in a fire: at once
      if (room.fire?.[i]) it.lit = 1;
      if (!it.lit) continue;
      if (wetAt(room, it.x, it.y)) {
        delete it.lit;
        continue;
      }
      it.lit -= 1;
      if (it.lit > 0) continue;
      room.loose.splice(room.loose.indexOf(it), 1);
      blast(g, room, it.x, it.y, ev);
    }
  }
});

// a lit stick is never put away (rule 87): its place stays the hands
export const stickLit = (it) => isStick(it) && !!it.lit && atOf(it) === 'hand';
