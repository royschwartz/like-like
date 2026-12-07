// Shared bits for the lords' tests (not a test file itself).
import { act, view, currentRoom } from '../src/game.js';
import { goToLevel } from '../src/core/ways.js';
import { terrainKind } from '../src/core/world.js';
import { lordAt, squaresOf } from '../src/sys/lords/api.js';
import { animalAt } from '../src/sys/animals/api.js';

export const S = 7;
const STEPS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

// Put you on an open square straight beside one of a lord's squares; returns the way to it.
export function besideLord(g, L) {
  const room = g.levels[L.depth].places[L.room];
  for (const [lx, ly] of squaresOf(L)) {
    for (const [dir, [dx, dy]] of Object.entries(STEPS)) {
      const [x, y] = [lx - dx, ly - dy];
      if (x < 1 || y < 1 || x > S - 2 || y > S - 2) continue;
      const k = terrainKind(room.t[y * S + x]);
      if (!k.walk || k.bump || k.passage || lordAt(g, room, x, y) || animalAt(room, x, y)) continue;
      goToLevel(g, L.depth, L.room, x, y);
      g.event = null;
      return dir;
    }
  }
  return null;
}

// Hold a thing in your hands, nothing else.
export function wield(g, key) {
  g.items = [{ key, at: 'hand', inHand: true }];
}

// Strike a lord with what you hold until it dies (walking into it; striking from its page), kept
// alive and fed for it. Returns how many blows it took.
export function killWith(g, L, key, most = 80) {
  let n = 0;
  while (!L.dead && n < most) {
    n++;
    wield(g, key);
    g.hp = g.maxHp;
    g.energy = 8;
    g.love = Math.max(g.love, 30);
    const dir = besideLord(g, L);
    if (!dir) throw new Error(`no square beside ${L.kind}`);
    act(g, { type: 'move', dir });
    if (g.event?.id === 'lords.lord') {
      const i = view(g).event.options.findIndex((o) => o.label === 'strike');
      act(g, { type: 'choose', index: i });
    }
    if (g.over) throw new Error(`the game ended (${g.over}) fighting ${L.kind}`);
  }
  return n;
}
export { currentRoom };
