import { TEXT } from '../src/text.js';
import { symbolMask, stairsDownMask, stairsUpMask, itemMask, holeMask, solidHoleMask, ropeHoleMask, closetMask, chestMask, lanternMask, lanternWide } from './symbols.js';
import { terrainMask, grassMasks, WALL_WIDE, facedWallCentre } from './terrain.js';
import { drawingMask } from './drawings.js';

const tiles = {
  floor:     ['--chalk', TEXT.observe.dirt],
  grass:     ['--shoot', TEXT.observe.grass],
  wall:      ['--chalk', TEXT.observe.wall],
  player:    ['--chalk', TEXT.observe.you], // "player icon is black and white though"
  door:      ['--chalk', TEXT.observe.door],
  entrance:  ['--rope', TEXT.observe.entrance],
  stairs:    ['--sulphur', TEXT.observe.stairs],
  upstairs:  ['--sulphur', TEXT.observe.upstairs],
  golddoor:  ['--sulphur', TEXT.observe.golddoor],
  opendoor:  ['--stone', TEXT.observe.door],
  corpse:    ['--blood-ink', TEXT.observe.corpse],
  toad:      ['--toad', TEXT.animals.who.toad], // "a deep olive green", asleep or awake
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

const LANTERN_INK = '--sulphur';
// A coloured light on the ground and the walls it reaches: their ink, in place of white, while you
// see them.
const LIGHT_INK = { magenta: '--light-magenta' };
const TAKES_LIGHT = new Set(['floor', 'wall', 'door']);

// ---- the glyph contract (ARCHITECTURE.md section 5) ---------------------------------------------
// Anything on the map carries a glyph: { char (always), drawing?, cut?, turn?, flip?, color | ink,
// size?, span?, dim? }. It is drawn as one of Roy's drawings where that has been cut (drawings.js,
// his new ones by number, or a built one of symbols.js by name), and as its character, a sign of
// the game's font, until then. A missing drawing is never an error. Colour first (one of the
// eleven, dim-white, magenta), then ink (steel, wood, chalk, flame, or a built ink's name);
// neither means chalk. What lies on the ground is so since December 4: "weapons dropped or thrown
// will be represented by brogue type up arrow", "armor by '['", clothing, a pile of it, "c"; the
// key, the rope and the worms by his drawings.
const NEW_INKS = new Set(['steel', 'wood', 'chalk', 'flame']);
const ITEM_DRAWINGS = new Set(['key', 'rope', 'worms', 'dagger', 'spear', 'sword', 'torch']);
const SYMBOL_DRAWINGS = new Set(['player', 'corpse', 'stairs', 'golddoor', 'chest', 'bed', 'entrance']);
const BUILT_DRAWINGS = {
  hole: () => holeMask(),
  ropeHole: () => ropeHoleMask(),
  solidHole: () => solidHoleMask(),
  chest: () => chestMask('n'),
  closet: () => closetMask(false, 'n'),
  stairsDown: () => stairsDownMask('n'),
  stairsUp: () => stairsUpMask('n'),
};

// A glyph's ink, as a CSS colour.
export function glyphInk(glyph) {
  if (glyph?.color) return `var(--col-${glyph.color})`;
  const ink = glyph?.ink ?? 'chalk';
  return NEW_INKS.has(ink) ? `var(--ink-${ink})` : `var(--${ink})`;
}

// A glyph's drawing as a mask, or null: his new drawings first, then the built ones.
export function glyphMask(glyph) {
  const id = glyph?.drawing;
  if (id == null) return null;
  const cut = drawingMask(id, glyph.cut ?? null, glyph.turn ?? 0, !!glyph.flip);
  if (cut) return cut;
  if (BUILT_DRAWINGS[id]) return BUILT_DRAWINGS[id]();
  if (ITEM_DRAWINGS.has(id)) return itemMask(id);
  if (SYMBOL_DRAWINGS.has(id)) return symbolMask(id) ?? null;
  return null;
}

// A square drawn by a glyph: its drawing, or its character, in its ink (dimmed where remembered).
function paintGlyph(cell, glyph, bg, label) {
  const ink = glyphInk(glyph);
  const fg = cell.state === 'remembered' ? `color-mix(in srgb, ${ink} 44%, ${bg})` : ink;
  const mask = glyphMask(glyph);
  const out = mask ? { ch: '', fg, bg, mask, label } : { ch: glyph.char ?? '?', fg, bg, label };
  if (glyph.dim) out.dim = true;
  return out;
}

// The names of what stands on a square, for its label.
const THING_NAMES = { player: () => TEXT.observe.you, toad: () => TEXT.animals.who.toad, corpse: () => TEXT.observe.corpse };

// The furniture stands in the middle of its square (December 4: "for the chamber move the
// furniture into the center"), as everything else does.
export function paintEsoteric(cell, x, y, env) {
  const out = paintSquare(cell, x, y, env);
  // what lies over the ground and under the thing (water, fire, a gas wisp, thorns): the first, in
  // the second mask's place, where it has a drawing (ARCHITECTURE.md 5.3; art draws the rest)
  const over = cell?.state !== 'unknown' ? cell?.over?.[0] : null;
  if (over && !out.glints) {
    const mask = glyphMask(over);
    if (mask) Object.assign(out, { glints: mask, glintInk: glyphInk(over) });
  }
  return out;
}

function paintSquare(cell, x, y, env) {
  const bg = 'var(--unknown)';
  if (!cell || cell.state === 'unknown') return { ch: '', bg, fg: bg };

  if (cell.t === 'void') return { ch: '', bg, fg: bg };
  // What stands on the square, by its glyph: an item on the floor in its own colour (decision
  // 307), the toad (the font's lowercase t; living things hold still, decision 312), a corpse, you.
  const thing = cell.thing;
  if (thing?.glyph) {
    const name = thing.kind === 'item'
      ? (thing.sort === 'clothing' ? TEXT.readout.who.pile : TEXT.items.thing[thing.key] ?? '')
      : cell.label ?? thing.name ?? THING_NAMES[thing.kind]?.() ?? '';
    return paintGlyph(cell, thing.glyph, bg, String(name).replace(/[[\]]/g, ''));
  }
  const kind = thing?.kind ?? (cell.holeAbove ? 'holeAbove' : cell.t);
  // a square whose kind has no built painting: its own glyph, or a plain sign until it has one
  if (!tiles[kind]) return paintGlyph(cell, cell.glyph ?? { char: '?', ink: 'chalk' }, bg, (cell.label ?? kind).replace(/[[\]]/g, ''));
  const [own, name] = tiles[kind];
  const ink = cell.tint && TAKES_LIGHT.has(kind) ? LIGHT_INK[cell.tint] ?? own : own;
  const color = `var(${ink})`;
  const fg = cell.state === 'remembered' ? `color-mix(in srgb, ${color} 44%, ${bg})` : color;
  const label = (cell.label ?? name).replace(/[[\]]/g, '');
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
  // side, upright (December 3), set in the wall's line. The top room's wall lies along the edge
  // of the open ground it faces (terrain.js), so its drawing, and its lantern's, is on a square
  // WALL_WIDE times its own (wide, glintsWide); a cave's wall is on its own square.
  const wide = env.style === 'tiled' && kind === 'wall' && mask ? WALL_WIDE : undefined;
  // and where in that square its line is, for what marks it (the box that closes in on a
  // square held to observe): `at`, from the square's middle, in squares
  const at = wide ? facedWallCentre(x, y, env.cells, env.size) : undefined;
  if (kind === 'wall' && cell.lantern) {
    const lit = cell.state === 'remembered' ? `color-mix(in srgb, var(${LANTERN_INK}) 44%, ${bg})` : `var(${LANTERN_INK})`;
    // which wall it is on: a side's ('w', 'e'), the floor's ('s', December 7) or the top's
    const side = x === 0 && y > 0 && y < env.size - 1 ? 'w' : x === env.size - 1 && y > 0 && y < env.size - 1 ? 'e' : y === env.size - 1 ? 's' : 'n';
    return { ch: '', fg, bg, mask, wide, at, label: TEXT.readout.who.lantern, glints: lanternMask(mask, side), glintInk: lit, glintsWide: wide ?? (lanternWide(mask, side) || undefined) };
  }
  return { ch: '', fg, bg, mask, wide, at, label };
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
