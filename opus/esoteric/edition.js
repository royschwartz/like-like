import { TEXT } from '../src/text.js';
import { symbolMask, stairsDownMask, stairsUpMask, itemMask, holeMask, solidHoleMask, ropeHoleMask, closetMask, chestMask, lanternMask } from './symbols.js';
import { terrainMask, grassMasks, WALL_WIDE, facedWallCentre } from './terrain.js';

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
// What lies on the ground is a sign of the font's, by its kind (December 4): "weapons dropped
// or thrown will be represented by brogue type up arrow", "armor by '['", and clothing, a pile
// of it, "will be represented by 'c'". Each in its own colour, as before; armor steel. His
// drawings of the dagger, the spear, the sword and the torch are kept in symbols.js, not shown
// on the ground. Anything else keeps its drawing.
const ITEM_SIGN = { weapon: '↑', armor: '[', clothing: 'c' };
const SORT_INK = { armor: '--steel' };

// The furniture stands in the middle of its square (December 4: "for the chamber move the
// furniture into the center"), as everything else does.
export function paintEsoteric(cell, x, y, env) {
  const bg = 'var(--unknown)';
  if (!cell || cell.state === 'unknown') return { ch: '', bg, fg: bg };

  if (cell.t === 'void') return { ch: '', bg, fg: bg };
  // An item on the floor, in its own colour (decision 307).
  if (cell.thing?.kind === 'item') {
    const key = cell.thing.key;
    const sort = cell.thing.sort;
    const ink = `var(${ITEM_INK[key] ?? SORT_INK[sort] ?? '--chalk'})`;
    const fg = cell.state === 'remembered' ? `color-mix(in srgb, ${ink} 44%, ${bg})` : ink;
    const label = (sort === 'clothing' ? TEXT.readout.who.pile : TEXT.thing[key]).replace(/[[\]]/g, '');
    if (ITEM_SIGN[sort]) return { ch: ITEM_SIGN[sort], fg, bg, label };
    return { ch: '', fg, bg, mask: itemMask(key), label };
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
  // side, upright (December 3), set in the wall's line. The top room's wall lies along the edge
  // of the open ground it faces (terrain.js), so its drawing, and its lantern's, is on a square
  // WALL_WIDE times its own (wide, glintsWide); a cave's wall is on its own square.
  const wide = env.style === 'tiled' && kind === 'wall' && mask ? WALL_WIDE : undefined;
  // and where in that square its line is, for what marks it (the box that closes in on a
  // square held to observe): `at`, from the square's middle, in squares
  const at = wide ? facedWallCentre(x, y, env.cells, env.size) : undefined;
  if (kind === 'wall' && cell.lantern) {
    const lit = cell.state === 'remembered' ? `color-mix(in srgb, var(${LANTERN_INK}) 44%, ${bg})` : `var(${LANTERN_INK})`;
    const side = x === 0 && y > 0 && y < env.size - 1 ? 'w' : x === env.size - 1 && y > 0 && y < env.size - 1 ? 'e' : 'n';
    return { ch: '', fg, bg, mask, wide, at, label: TEXT.readout.who.lantern, glints: lanternMask(mask, side), glintInk: lit, glintsWide: wide };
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
