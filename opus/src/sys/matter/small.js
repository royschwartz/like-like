// What part 04 adds to the small creatures, which are daily life's stocks and the creatures' table
// (part 04 rules 6, 24 to 29; records 53, 57 and 60 of part 03, handed to this part):
//
// - A dose on their ground (rule 6): a stock has no sheet; any dose shows its bad face on the whole
//   stock for 50 turns: violet kills (unless it is violet), light yellow kills the soft kinds, deep
//   yellow and black halve it, white drives it off, light green adds a helping, deep green and light
//   blue still it. Worms take up what is poured on their ground: the next helping dug carries it.
// - The pocket test (rule 28): a live helping on you breathes what you breathe, with no threshold:
//   it shows the bad face of an essence gas or tainted water at the first breath, before you feel
//   anything; the log says so ([your <creatures> go <state>]) and so do its brackets.
// - The round fish and the amorous beetles burn the bare hand that takes them (record 57, 3.1).
// - Cold worms (record 60, the salamander): each crawls toward the nearest fire, a square in 5
//   turns, and puts out each fire square it enters.
// - Lovers carried in a jar press at it, thirsty, while an unbroken crystal or a lord is in the room
//   or the next (rule 40).
// - The constant fish (record 53) is the creatures' rule `hold`, as they built it. Claude's,
//   provisional.

import { CONFIG } from '../../config.js';
import { TEXT } from '../../text.js';
import { KINDS, on } from '../../core/hooks.js';
import { say, canSay } from '../../core/log.js';
import { currentRoom } from '../../core/world.js';
import { everything, worn, addStateWords, itemRow } from '../items/api.js';
import { livesAt } from '../life/api.js';
import { quench, touches, isBurning, hurt, waterAt } from '../environment/api.js';
import { idx, xy } from './state.js';
import { material } from './catalogue.js';

const C = () => CONFIG.matter;
const T = () => TEXT.matter;
const SOFT = new Set(['worms', 'leeches', 'nakedSnails']);
const stocksAt = (room, i) => (room?.stocks ?? []).filter((s) => livesAt(room, s, i));

// A dose of `color` lands on the small creatures living at square i of a room (rule 6).
export function doseStocks(g, room, i, color, ev = []) {
  for (const s of stocksAt(room, i)) {
    const own = material(s.kind === 'eels' ? 'eel' : s.kind)?.color ?? KINDS.small?.[s.kind]?.color;
    if (own === color) continue;
    if (s.kind === 'worms') s.taint = { color, weight: 'slight' };
    switch (color) {
      case 'violet': s.now = 0; break;
      case 'light-yellow': if (SOFT.has(s.kind)) s.now = 0; break;
      case 'deep-yellow':
      case 'black': s.now = Math.floor((s.now ?? 0) / 2); break;
      case 'white': s.now = 0; break;
      case 'light-green': s.now = Math.min(s.holds ?? (s.now ?? 0) + 1, (s.now ?? 0) + 1); break;
      case 'deep-green':
      case 'light-blue': s.stillUntil = (g.levels?.[room.depth]?.clock ?? 0) + C().stockTurns; break;
      default:
    }
  }
}

// The pocket test: what a live helping does in an essence gas or tainted water, by colour.
const TESTS = { violet: 'dead', 'light-yellow': 'soft', 'deep-green': 'still', 'light-blue': 'still', white: 'still' };
on('turn.you', (g, ev) => {
  if (!g.level || !g.body) return;
  const room = currentRoom(g);
  const i = idx(g.x, g.y);
  const colours = Object.keys(room.gas ?? {}).filter((k) => KINDS.gases[k]?.essence && touches(room, k, i)).map((k) => KINDS.gases[k].color);
  if (room.sys?.matter?.water && waterAt(room, i) !== 'dry') colours.push(room.sys.matter.water.color);
  if (!colours.length) return;
  for (const it of everything(g)) {
    if (!itemRow(it.key)?.alive || it.dead) continue;
    const own = material(it.key)?.color;
    for (const c of colours) {
      if (c === own || !TESTS[c]) continue;
      let state = TESTS[c];
      if (state === 'soft') state = SOFT.has(it.key) ? 'dead' : null;
      if (!state) continue;
      if (state === 'dead') it.dead = true;
      else it.still = g.turn + C().stockTurns;
      const line = T().log.creaturesGo(TEXT.items.thing[it.key], state === 'dead' ? TEXT.items.state.dead : T().state.still);
      if (!it.told && canSay(g, line)) say(g, line, 'bad');
      it.told = true;
    }
  }
}, { order: 26 });
addStateWords((it) => (itemRow(it.key)?.alive && !it.dead && (it.still ?? 0) > 0 ? T().state.still : null));

// Hot to the bare hand: the round fish, the amorous beetles.
on('life.found', (g, kind, room, i, ev = []) => {
  if (!['roundFish', 'amorousBeetles'].includes(kind)) return;
  if (worn(g).some((w) => w?.key === 'workGloves')) return;
  hurt(g, 'arm', 'burning', ev, `matter.${kind}`);
});

// Cold worms crawl to the nearest fire, a square in 5 turns, and put out each fire square they
// enter (record 60).
on('turn.world', (g, ev, t) => {
  if (!g.level || t.clock % C().coldWormStep !== 0) return;
  for (const room of g.level.rooms) {
    const fires = Object.keys(room.fire ?? {}).map(Number).filter((k) => isBurning(room, k));
    if (!fires.length) continue;
    for (const s of room.stocks ?? []) {
      if (s.kind !== 'coldWorms' || !(s.now > 0) || s.x == null) continue;
      const near = fires.map((k) => ({ k, d: Math.max(Math.abs(xy(k)[0] - s.x), Math.abs(xy(k)[1] - s.y)) })).sort((a, b) => a.d - b.d)[0];
      const [fx, fy] = xy(near.k);
      s.x += Math.sign(fx - s.x);
      s.y += Math.sign(fy - s.y);
      if (isBurning(room, idx(s.x, s.y))) quench(g, room, idx(s.x, s.y));
    }
  }
});

// Lovers in a jar are thirsty near love: an unbroken crystal or a lord in the room or the next.
addStateWords((it) => {
  if (it.key !== 'lovers' || it.dead) return null;
  return it.thirsty ? T().state.thirsty : null;
});
on('turn.you', (g) => {
  if (!g.level) return;
  const room = currentRoom(g);
  const near = [room, ...['n', 'e', 's', 'w'].map((d) => (room.nb?.[d] != null ? g.level.places[room.nb[d]] : null)).filter(Boolean)];
  const love = near.some((r) => Object.values(r.fx ?? {}).some((f) => f.kind === 'crystal' && (f.hp ?? 1) > 0)) || (g.lords ?? []).some((l) => l.depth === g.depth && near.some((r) => r.id === l.room));
  for (const it of everything(g)) if (it.key === 'lovers') it.thirsty = love;
}, { order: 27 });
