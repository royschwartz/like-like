// The ways between levels this part makes besides the core's hole, rope and stairs (part 01 rules
// 59 to 66, table 3.5; spec/opus-levels.md 2.2): the hatch over a hole, the abyss, the slope, and
// a look down a hole.
//
// A hatch (the pictures' `0`): a hole under a hinged lid. Shut, nothing passes it; walking into it
// lifts the lid (two turns, loud) and it is a hole like any other, whose page has `shut the hatch`.
// The abyss (`A`): a hole three squares by three, a ledge round it. Walking into any of its squares
// opens the hole's page for that square: what goes over lands on the same square below. A rope tied
// there hangs from the square it was tied at. The slope (`/`): a fallen floor, a way down and up for
// everything that walks; six turns, loud, 1 energy; you come out beside its foot (or its head).
// `look down` on a hole's page gives the plain lines of the square below and those beside it that
// are lit.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { OCCUPANTS, defineTerrain, defineBump, definePage, defineRun, addChoices, on, emit } from '../../core/hooks.js';
import { currentRoom, setTerrain, noise, terrainKind } from '../../core/world.js';
import { say, sayDescend, descendLine, makeRoom } from '../../core/log.js';
import { endTurn } from '../../core/turn.js';
import { see, roomLight } from '../../core/sight.js';
import { openEvent, prose } from '../../core/pages.js';
import { observableAt } from '../../core/observe.js';
import { openHole, goToLevel, levelAt, holeBelow } from '../../core/ways.js';
import { spend } from '../body/api.js';
import { idx, xy, EIGHT, onGrid } from './state.js';
import { plain } from './terrain.js';

const T = TEXT.environment;

// ---- the hatch ---------------------------------------------------------------------------------
// The square stays terrain `hatch` while the lid is down; lifted, it is `hole` (the core's), and
// room.hole.hatch remembers it has a lid.
defineTerrain('hatch', {
  walk: false, sight: true, corner: false, solid: false, lie: false, fly: false, bump: true, creature: false, meet: true,
  glyph: { char: '=', drawing: 34, color: 'white' },
  readout: () => plain('hatch', [T.fixture.hatch, T.state.shut]),
});
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) if (room.hole && room.t[idx(room.hole.x, room.hole.y)] === 'hatch') room.hole.hatch = true;
}, { order: -10 });

defineBump('hatch', (g, room, x, y, ev) => {
  const P = CONFIG.environment.passages;
  for (let k = 0; k < P.hatch; k++) if (endTurn(g, ev).died) return;
  setTerrain(room, idx(x, y), 'hole');
  noise(g, { room: room.id, x, y, loud: CONFIG.environment.noise.loud }, ev);
  makeRoom(g, T.log.hatchUp); // over what its turns said (two lines an action: wave A merge)
  say(g, T.log.hatchUp, 'plain');
  openHole(g, ev);
});
addChoices('hole', (g) => {
  const room = currentRoom(g);
  const h = room.hole;
  if (!h?.hatch || h.rope === 'down' || room.t[idx(h.x, h.y)] !== 'hole') return [];
  return [{ label: T.choice.shutHatch, kind: 'action', run: 'environment.shutHatch' }];
});
defineRun('environment.shutHatch', (g, e, o, ev) => {
  g.event = null;
  const room = currentRoom(g);
  setTerrain(room, idx(room.hole.x, room.hole.y), 'hatch');
  noise(g, { room: room.id, x: room.hole.x, y: room.hole.y, loud: CONFIG.environment.noise.loud }, ev);
  say(g, T.log.hatchDown, 'plain');
  endTurn(g, ev);
});

// ---- the abyss ---------------------------------------------------------------------------------
defineTerrain('abyss', {
  walk: false, sight: true, corner: false, solid: false, lie: false, fly: true, bump: true, creature: false, meet: true,
  // the art's solid hole, dark (looks.js), not the brown of a hole over you (review fixes)
  glyph: { char: 'O', drawing: 'hole', color: 'black' },
  readout: () => plain('abyss', [T.fixture.abyss]),
});
// The abyss's room keeps one hole record (one a room), moved to the square you walk into, unless a
// rope hangs from it.
on('levelBuilt', (g, level) => {
  for (const room of level.rooms) {
    const squares = room.t.map((t, i) => (t === 'abyss' ? i : -1)).filter((i) => i >= 0);
    if (!squares.length || room.hole) continue;
    const mid = squares[Math.floor(squares.length / 2)];
    const [x, y] = xy(mid);
    room.hole = { x, y, out: null, rope: null, tiedTo: null, under: null, below: { depth: level.depth + 1, room: room.id, x, y }, abyss: true };
    const out = EIGHT.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => onGrid(a, b) && room.t[idx(a, b)] !== 'abyss' && terrainKind(room.t[idx(a, b)]).walk);
    room.hole.out = out ? { x: out[0], y: out[1] } : null;
  }
}, { order: -10 });
defineBump('abyss', (g, room, x, y, ev) => {
  const h = room.hole;
  if (!h) return;
  if (h.rope !== 'down' && !h.ladder) {
    Object.assign(h, { x, y, below: { ...h.below, x, y }, out: { x: g.x, y: g.y } });
  }
  // the hole's page, titled as what it is (review fixes: it read "hole")
  openEvent(g, { id: 'hole', title: T.fixture.abyss, passages: [] }, ev);
});

// ---- the slope ---------------------------------------------------------------------------------
defineTerrain('slope', {
  walk: false, sight: true, corner: false, solid: false, lie: false, fly: false, bump: true, creature: false, enter: true, meet: true,
  glyph: { char: '/', color: 'black' },
  readout: () => plain('slope', [T.fixture.slope]),
});
// The other end of a slope at the same place and square: below (its head) or above (its foot).
function slopeTo(g, room, x, y) {
  for (const d of [1, -1]) {
    const other = levelAt(g, g.depth + d)?.places[room.id];
    if (other?.t[idx(x, y)] === 'slope') return { depth: g.depth + d, room: other };
  }
  return null;
}
defineBump('slope', (g, room, x, y, ev) => {
  const to = slopeTo(g, room, x, y);
  if (!to) return;
  const S = CONFIG.environment.ways.slope;
  const out = EIGHT.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => onGrid(a, b) && terrainKind(to.room.t[idx(a, b)]).walk && !terrainKind(to.room.t[idx(a, b)]).bump && !terrainKind(to.room.t[idx(a, b)]).passage);
  if (!out) return;
  noise(g, { room: room.id, x, y, loud: CONFIG.environment.noise.loud }, ev);
  spend(g, g, S.energy, 'slope');
  for (let k = 1; k < S.turns; k++) if (endTurn(g, ev).died) return;
  const down = to.depth > g.depth;
  emit('leaveLevel', g, g.level, 'slope', ev);
  goToLevel(g, to.depth, room.id, out[0], out[1]);
  // where you come to is said over what the climb's turns said (two lines an action: wave A merge)
  makeRoom(g, down ? descendLine(g) : TEXT.log.ascend);
  if (down) sayDescend(g);
  else say(g, TEXT.log.ascend, 'story');
  ev.push({ type: down ? 'descend' : 'ascend', by: 'slope' });
  g.turn++;
  emit('enterLevel', g, g.level, 'slope', ev);
  see(g);
});

// ---- looking down a hole -----------------------------------------------------------------------
// Offered when something stands or lies there to be seen: an animal, a thing, a corpse, in the
// light, or on the square straight under the hole.
function below(g) {
  const room = currentRoom(g);
  const b = room.hole ? holeBelow(g, room.hole) : null;
  if (!b) return null;
  const lit = roomLight(b.room, [], g);
  const [x, y] = [room.hole.below.x, room.hole.below.y];
  const lines = [];
  let some = false;
  for (const [dx, dy] of [[0, 0], ...EIGHT]) {
    if (!onGrid(x + dx, y + dy)) continue;
    const i = idx(x + dx, y + dy);
    if ((dx || dy) && !lit[i]) continue;
    const line = lineOf(g, b.room, i);
    if (!line) continue;
    some ||= line.thing;
    if (!lines.includes(line.text)) lines.push(line.text);
  }
  return some ? lines : null;
}
addChoices('hole', (g) => (below(g) ? [{ label: T.choice.lookDown, kind: 'action', run: 'environment.lookDown' }] : []), { order: 10 });
defineRun('environment.lookDown', (g, e, o, ev) => {
  const lines = below(g);
  if (!lines) return;
  openEvent(g, { id: 'environment.below', passages: lines.map((t) => [prose(t)]) }, ev);
  g.event.parentEvent = e;
});
definePage('environment.below', {});

// The plain line of a square of another room: what stands there, else its ground.
function lineOf(g, room, i) {
  const [x, y] = xy(i);
  for (const occ of OCCUPANTS) {
    if (occ.layer === 'you' || !occ.readout) continue;
    const rec = occ.at(g, room, x, y);
    if (!rec) continue;
    const out = occ.readout(g, room, i, { layer: occ.layer, ...occ.view(g, room, rec, i) });
    if (out?.list?.[0]?.text) return { text: out.list[0].text, thing: true };
  }
  const own = observableAt(g, room, i, null);
  return own?.list?.[0]?.text ? { text: own.list[0].text, thing: false } : null;
}
