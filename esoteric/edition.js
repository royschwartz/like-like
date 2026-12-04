import { TEXT } from '../src/text.js';
import { symbolMask, stairsDownMask, stairsUpMask, itemMask, holeMask, solidHoleMask, ropeHoleMask, closetMask, chestMask, lanternMask } from './symbols.js';
import { terrainMask, grassMasks, WALL_WIDE } from './terrain.js';
import { inkGrid } from './pixels.js';

const tiles = {
  floor:     ['--chalk', TEXT.observe.dirt],
  grass:     ['--shoot', TEXT.observe.grass],
  wall:      ['--chalk', TEXT.observe.wall],
  player:    ['--chalk', TEXT.observe.you], // "player icon is black and white though"
  statue:    ['--bust', TEXT.observe.statueUnruly], // "a cool blue color" (decision 300)
  door:      ['--chalk', TEXT.observe.door],
  entrance:  ['--rope', TEXT.observe.entrance],
  stairs:    ['--sulphur', TEXT.observe.stairs],
  upstairs:  ['--sulphur', TEXT.observe.upstairs],
  golddoor:  ['--sulphur', TEXT.observe.golddoor],
  opendoor:  ['--stone', TEXT.observe.door],
  corpse:    ['--blood-ink', TEXT.observe.corpse],
  toad:      ['--toad', TEXT.unit.who.toad], // "a deep olive green", asleep or awake
  mother:    ['--mother', TEXT.observe.mother], // "make it a purple color"
  bed:       ['--chalk', TEXT.readout.who.bed],
  // a hole in the floor is always drawn, a ring, brown (November 29: "the hole should be
  // demarcated if possible"); in a ceiling, only while a rope comes down it, as the rope
  // ("only holes in ceilings with ropes get marked with rope")
  hole:      ['--rope', TEXT.readout.who.hole],
  // a hole in the ceiling you have come down, seen from below with no rope: solid (December 3)
  holeAbove: ['--rope', TEXT.readout.who.hole],
  rope:      ['--rope', TEXT.readout.who.rope],
  chest:     ['--rope', TEXT.readout.who.chest], // wood, for now
  closet:    ['--rope', TEXT.readout.who.closet], // wood, as the chest, for now
};

// Grass by its kind: always the same sprigs, only their two colours change ("go back to
// that ... and then manipulate with colors to create purplish grass"). Plain grass is green
// with white tips; the toad's room's is purple with green tips. The first room's glowing
// grass is drawn as plain grass.
const GRASS_INKS = { plain: ['--shoot', '--chalk'], purple: ['--grass-purple', '--shoot'] };

// Items on the floor: the sword steel, the golden key gold, the worms pink. The chest's three
// (November 28): the dagger steel, the spear wood, the torch gold, for now.
const LANTERN_INK = '--sulphur';
// A coloured light on the ground and the walls it reaches (December 3: the mother "gives off a
// bright magenta light"): their ink, in place of white, while you see them.
const LIGHT_INK = { magenta: '--light-magenta' };
const TAKES_LIGHT = new Set(['floor', 'wall', 'door']);
const ITEM_INK = { sword: '--steel', key: '--sulphur', worms: '--worm', dagger: '--steel', spear: '--rope', torch: '--sulphur', rope: '--rope' };

// Where a drawing goes in its square, since the walls came in (December 3: "the walls might be
// pushed in even further, maybe close to where the @ symbol is", then "expand the grid"). The
// screen shows a room from the middle of its outside squares, so what stands in one of those (you
// in a doorway, the stairs) is drawn RING_IN of the square's 32 pixels nearer the room, all of
// it on the screen. In the top room, whose line lies WALL_KEEP pixels into the squares beside
// it, a thing too big for what is left of its square (the bed, which fills it) is drawn just
// clear of the line. As paint.shiftX and shiftY, in pixels of a square 32 across.
const RING_IN = 9;
const WALL_KEEP = 8;
const inkSpans = new Map(); // a mask -> where its ink is, on a square 32 across
function inkSpan(mask) {
  if (!inkSpans.has(mask)) {
    const grid = inkGrid(mask);
    const k = 32 / grid.length;
    const rows = grid.map((row) => row.some(Boolean));
    const cols = grid[0].map((_, c) => grid.some((row) => row[c]));
    inkSpans.set(mask, rows.includes(true)
      ? { left: cols.indexOf(true) * k, right: (cols.lastIndexOf(true) + 1) * k, top: rows.indexOf(true) * k, bottom: (rows.lastIndexOf(true) + 1) * k }
      : null);
  }
  return inkSpans.get(mask);
}
export function paintEsoteric(cell, x, y, env) {
  const paint = drawnEsoteric(cell, x, y, env);
  if (!paint.mask || paint.wide) return paint; // a wall's drawing is already where it goes
  const edge = env.size - 1;
  const ring = [x === 0 ? RING_IN : x === edge ? -RING_IN : 0, y === 0 ? RING_IN : y === edge ? -RING_IN : 0];
  if (ring[0] || ring[1]) return { ...paint, shiftX: ring[0], shiftY: ring[1] };
  if (env.style !== 'tiled') return paint;
  const span = inkSpan(paint.mask);
  if (!span) return paint;
  const walled = (dx, dy) => env.cells?.[(y + dy) * env.size + x + dx]?.t === 'wall';
  // half a pixel of grace: your sign's ring comes to the line and is left where it is
  const off = (near, far, a, b) => (near && a < WALL_KEEP - 0.5 ? Math.ceil(WALL_KEEP - a) : 0) - (far && b > 32 - WALL_KEEP + 0.5 ? Math.ceil(b - (32 - WALL_KEEP)) : 0);
  const [shiftX, shiftY] = [off(walled(-1, 0), walled(1, 0), span.left, span.right), off(walled(0, -1), walled(0, 1), span.top, span.bottom)];
  return shiftX || shiftY ? { ...paint, shiftX, shiftY } : paint;
}

function drawnEsoteric(cell, x, y, env) {
  const bg = 'var(--unknown)';
  if (!cell || cell.state === 'unknown') return { ch: '', bg, fg: bg };

  if (cell.t === 'void') return { ch: '', bg, fg: bg };
  // An item on the floor, in its own colour (decision 307).
  if (cell.thing?.kind === 'item') {
    const key = cell.thing.key;
    const ink = `var(${ITEM_INK[key] ?? '--chalk'})`;
    const fg = cell.state === 'remembered' ? `color-mix(in srgb, ${ink} 44%, ${bg})` : ink;
    return { ch: '', fg, bg, mask: itemMask(key), label: TEXT.thing[key].replace(/[[\]]/g, '') };
  }
  const kind = cell.thing?.kind ?? (cell.holeAbove ? 'holeAbove' : cell.t);
  const [own, name] = tiles[kind];
  const ink = cell.tint && TAKES_LIGHT.has(kind) ? LIGHT_INK[cell.tint] ?? own : own;
  const color = `var(${ink})`;
  const fg = cell.state === 'remembered' ? `color-mix(in srgb, ${color} 44%, ${bg})` : color;
  const label = (cell.label ?? name).replace(/[[\]]/g, '');
  // The toad is the font's lowercase t. Living things hold still (decision 312).
  if (kind === 'toad') return { ch: 't', fg, bg, label };
  const edge = env.size - 1;
  if (kind === 'door') {
    // An ordinary room exit lies on an edge. An unlocked gold gate is inside.
    let passage;
    if (x === 0) passage = 'west';
    else if (x === edge) passage = 'east';
    else if (y === 0) passage = 'north';
    else if (y === edge) passage = 'south';
    return { ch: '', fg, bg, label, passage };
  }
  if (kind === 'stairs' || kind === 'upstairs') {
    // In the wall, facing out from the open ground beside them. Going down, the treads
    // narrow toward the edge (decision 251); going up, they widen (253).
    const side = wallSide(x, y, env);
    if (side) return { ch: '', fg, bg, label, mask: kind === 'stairs' ? stairsDownMask(side) : stairsUpMask(side) };
  }

  // The hole in the floor is a ring, in place of a tile, with or without a rope in it ("just
  // use a hole similar to the one you drew in brown, a little more high def but still 1 bit",
  // "no rope"). Under a hole in the ceiling with a rope down it, the hole solid, as it is with
  // none, and the rope hanging from it ("no black inside the hole, can be one solid color, even
  // with the rope", December 3): "only holes in ceilings with ropes get marked with rope".
  if (kind === 'hole') return { ch: '', fg, bg, label, mask: holeMask() };
  if (kind === 'rope') return { ch: '', fg, bg, label, mask: ropeHoleMask() };
  // the closet, open once you have walked into it
  // turned with its back to the wall it stands against (December 3)
  if (kind === 'closet') return { ch: '', fg, bg, label, mask: closetMask(!!cell.open, cell.back) };
  if (kind === 'chest') return { ch: '', fg, bg, label, mask: chestMask(cell.back) };
  if (kind === 'holeAbove') return { ch: '', fg, bg, label, mask: solidHoleMask() };

  if (kind === 'grass') {
    const { green: mask, white: glints } = grassMasks(x, y, env.cells, env.size, env.key);
    const dim = (ink) => (cell.state === 'remembered' ? `color-mix(in srgb, var(${ink}) 44%, var(--unknown))` : `var(${ink})`);
    const [body, tips] = GRASS_INKS[cell.grass] ?? GRASS_INKS.plain;
    return { ch: '', fg: dim(body), bg, mask, label, glints, glintInk: dim(tips) };
  }
  const terrain = kind === 'wall' || kind === 'floor';
  const mask = terrain ? terrainMask(kind, x, y, env.cells, env.size, env.key, env.style, !!cell.lantern) : symbolMask(kind);
  // A lantern on the wall (December 2): his drawing, smaller, under the wall's line and touching
  // it, in its own colour, gold for now, as the torch is. On a wall at the room's left or right
  // side, upright (December 3), set in the wall's line. A wall's drawing, and its lantern's, is
  // on a square WALL_WIDE times its own (wide, glintsWide): the wall lies along the edge of the
  // open ground it faces (terrain.js).
  if (kind === 'wall' && cell.lantern) {
    const lit = cell.state === 'remembered' ? `color-mix(in srgb, var(${LANTERN_INK}) 44%, ${bg})` : `var(${LANTERN_INK})`;
    const side = x === 0 && y > 0 && y < env.size - 1 ? 'w' : x === env.size - 1 && y > 0 && y < env.size - 1 ? 'e' : 'n';
    return { ch: '', fg, bg, mask, wide: WALL_WIDE, label: TEXT.readout.who.lantern, glints: lanternMask(mask, side), glintInk: lit, glintsWide: WALL_WIDE };
  }
  if (kind === 'wall') return { ch: '', fg, bg, mask, wide: mask ? WALL_WIDE : undefined, label };
  return { ch: '', fg, bg, mask, label };
}

// Which way stairs in the wall at (x, y) face: from the open ground beside them toward
// what is beyond. 'n', 'e', 's' or 'w'; on the outside wall, that side.
const STEPS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
function wallSide(x, y, env) {
  const { size, cells } = env;
  const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= size || cy >= size ? null : cells[cy * size + cx]);
  const openGround = (c) => !!c && ['floor', 'grass', 'entrance'].includes(c.t);
  for (const [side, [dx, dy]] of Object.entries(STEPS)) {
    const beyond = at(x + dx, y + dy);
    if (openGround(at(x - dx, y - dy)) && (!beyond || beyond.t === 'void')) return side;
  }
  for (const [side, [dx, dy]] of Object.entries(STEPS)) if (openGround(at(x - dx, y - dy))) return side;
  const edge = size - 1;
  return y === 0 ? 'n' : y === edge ? 's' : x === 0 ? 'w' : x === edge ? 'e' : null;
}
