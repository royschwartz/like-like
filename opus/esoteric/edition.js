import { TEXT } from '../src/text.js';
import { symbolMask, stairsDownMask, stairsUpMask, itemMask, holeMask, solidHoleMask, ropeHoleMask, closetMask, chestMask, lanternMask, lanternGrid, lanternWide } from './symbols.js';
import { terrainMask, grassMasks, WALL_WIDE, facedWallCentre } from './terrain.js';
import { drawingMask, drawingLook, DRAWINGS, drawingId } from './drawings.js';
import { lookOf, paintLook, overLayer, WALL_KINDS } from './looks.js';
import { stamp, inkMask } from './ink.js';
import { rowsOf } from './coarse.js';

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
// see them. Magenta is the built light (the mother's, gone); a light of one of the eleven (a
// lord's, part 06 rule 54; a coloured lantern) is drawn in that colour.
const LIGHT_INK = { magenta: '--light-magenta' };
const TAKES_LIGHT = new Set(['floor', 'wall', 'door']);
const lightInk = (tint) => LIGHT_INK[tint] ?? (tint ? `--col-${tint}` : null);

// ---- the glyph contract (ARCHITECTURE.md section 5) ---------------------------------------------
// Anything on the map carries a glyph: { char (always), drawing?, cut?, turn?, flip?, color | ink,
// size?, span?, dim? }. It is drawn as one of Roy's drawings where that has been cut (drawings.js,
// his new ones by number or name, or a built one of symbols.js by name), and as its character, a
// sign of the game's font, otherwise. A missing drawing is never an error. Colour first (one of
// the eleven, dim-white, magenta), then ink (steel, wood, chalk, flame, or a built ink's name);
// neither means the drawing's own colour (the join's section 6, drawings.js), else chalk. What
// lies on the ground is so since December 4: "weapons dropped or thrown will be represented by
// brogue type up arrow", "armor by '['", clothing, a pile of it, "c"; the key, the rope and the
// worms by his drawings.
const NEW_INKS = new Set(['steel', 'wood', 'chalk', 'flame']);
const ITEM_DRAWINGS = new Set(['key', 'rope', 'worms', 'dagger', 'spear', 'sword', 'torch']);
const SYMBOL_DRAWINGS = new Set(['player', 'corpse', 'stairs', 'golddoor', 'chest', 'bed', 'entrance']);
// the built lantern, his drawing (the same as drawing 1 of the new sheet), in the middle of a square
const lanternAlone = inkMask(32, stamp(Math.floor((32 - lanternGrid[0].length) / 2), Math.floor((32 - lanternGrid.length) / 2), rowsOf(lanternGrid)));
const BUILT_DRAWINGS = {
  hole: () => holeMask(),
  ropeHole: () => ropeHoleMask(),
  solidHole: () => solidHoleMask(),
  chest: () => chestMask('n'),
  closet: () => closetMask(false, 'n'),
  stairsDown: () => stairsDownMask('n'),
  stairsUp: () => stairsUpMask('n'),
  lantern: () => lanternAlone,
};
const isBuilt = (id) => !!BUILT_DRAWINGS[id] || ITEM_DRAWINGS.has(id) || SYMBOL_DRAWINGS.has(id);

const colourVar = (color) => `var(--col-${color})`;
const inkVar = (ink) => (NEW_INKS.has(ink) ? `var(--ink-${ink})` : `var(--${ink})`);

// A glyph's ink, as a CSS colour.
export function glyphInk(glyph) {
  if (glyph?.color) return colourVar(glyph.color);
  if (glyph?.ink) return inkVar(glyph.ink);
  // his new drawing's own colour, where the glyph gives none
  const own = glyph?.drawing != null && !isBuilt(glyph.drawing) ? drawingLook(glyph.drawing) : null;
  if (own?.color) return colourVar(own.color);
  return inkVar(own?.ink ?? 'chalk');
}

// A glyph's drawing as a mask, or null: the built ones by their names first (the player, the
// rope...), then his new ones (drawings.js) by number or name. `opts`: { fit, size } for
// drawings.js.
export function glyphMask(glyph, opts = {}) {
  const id = glyph?.drawing;
  if (id == null) return null;
  if (BUILT_DRAWINGS[id]) return BUILT_DRAWINGS[id]();
  if (ITEM_DRAWINGS.has(id)) return itemMask(id);
  if (SYMBOL_DRAWINGS.has(id)) return symbolMask(id) ?? null;
  const size = opts.size ?? (glyph.size && glyph.size !== 'medium' ? glyph.size : null);
  // fire and gas are his small drawings put in order on a square (looks.js), wherever they are
  const kin = drawingId(id);
  if (!glyph.cut && !opts.fit && (kin === '29' || kin === '22' || kin === '26' || kin === '27')) return overLayer(glyph, 0, 0, { key: 0, turn: 0 })?.mask ?? null;
  return drawingMask(id, glyph.cut ?? null, glyph.turn ?? 0, !!glyph.flip, { ...(opts.fit && { fit: opts.fit }), ...(size && { size }) });
}

const dimmed = (ink, bg) => `color-mix(in srgb, ${ink} 44%, ${bg})`;

// A square drawn by a glyph: its drawing, or its character, in its ink (dimmed where remembered,
// or where the glyph is dim: a lord about to appear).
function paintGlyph(cell, glyph, bg, label, opts = {}) {
  const ink = glyphInk(glyph);
  const fg = cell.state === 'remembered' || glyph.dim ? dimmed(ink, bg) : ink;
  const mask = glyphMask(glyph, opts);
  const out = mask ? { ch: '', fg, bg, mask, label } : { ch: glyph.char ?? '?', fg, bg, label };
  if (glyph.dim) out.dim = true;
  if (glyph.flicker) out.flicker = true;
  // a character's height by the size of what it is (part 03 rule 3): small half a square, large
  // the whole; medium as the font has it (the toad's t, as built)
  if (!mask && glyph.size && glyph.size !== 'medium') out.size = glyph.size;
  return out;
}

// The names of what stands on a square, for its label.
const THING_NAMES = { player: () => TEXT.observe.you, toad: () => TEXT.animals.who.toad, corpse: () => TEXT.observe.corpse };
const nameOf = (s) => String(s ?? '').replace(/[[\]]/g, '');

// ---- what lies over the ground -------------------------------------------------------------------
// A square's `over` glyphs (water, fire, a gas, thorns: ARCHITECTURE.md 5.1 and 5.3), and what a
// look brings over its own ground (the bath's steam, the lake's fire), each a layer in its colour,
// in order, over the ground and its glints; under what stands there, where something does.
function layersOf(cell, x, y, env, own = []) {
  if (!cell || cell.state === 'unknown') return [];
  const bg = 'var(--unknown)';
  const out = [];
  for (const glyph of [...own, ...(Array.isArray(cell.over) ? cell.over : cell.over ? [cell.over] : [])]) {
    // a plant or a sign is hidden by what stands on its square: one drawing to a square, never
    // two through each other (review fixes: your sign over a plant, a snare over a warren)
    if (glyph.hides && cell.thing?.glyph) continue;
    const layer = overLayer(glyph, x, y, env);
    if (!layer) continue;
    const ink = glyphInk(glyph);
    out.push({ ...layer, ink: cell.state === 'remembered' ? dimmed(ink, bg) : ink });
  }
  return out;
}

// The furniture stands in the middle of its square (December 4: "for the chamber move the
// furniture into the center"), as everything else does.
// The environment keeps the three new walls as the core's `wall` and names what each is made of
// in `cell.wall` (wave A merge); the art's looks are by kind: a wall of a make is drawn as its kind.
// A lantern stays on the built wall's drawing.
const WALL_MAKES = { winding: 'windingWall', thorny: 'thornyWall', crystal: 'crystalWall' };

export function paintEsoteric(cell, x, y, env) {
  if (cell?.t === 'wall' && WALL_MAKES[cell.wall] && !cell.lantern) cell = { ...cell, t: WALL_MAKES[cell.wall] };
  const out = paintSquare(cell, x, y, env);
  const layers = layersOf(cell, x, y, env, out.overs ?? []);
  delete out.overs;
  if (layers.length) {
    out.layers = layers;
    // under what stands on the square, which is drawn in its place
    if (cell.thing?.glyph) out.below = true;
  }
  return out;
}

// A thing that fills more than one square (a lord: ARCHITECTURE.md 5.3, part 06 rule 4): which of
// its squares it is drawn from, and where its anchor (its top-left square) is. It is drawn once,
// from the first of its squares in sight, across all of them; its other squares draw nothing of
// their own. The anchor is the thing's `anchor` where the view gives it, else the top-left of the
// squares that hold it.
function spanOf(cell, x, y, env) {
  const thing = cell.thing;
  const span = thing.glyph.span;
  const [w, h] = span;
  const same = (c) => c?.thing && c.thing.glyph?.span && (c.thing.id ?? c.thing.key) === (thing.id ?? thing.key);
  let anchor = Array.isArray(thing.anchor) ? thing.anchor : null;
  const cells = env.cells ?? [];
  const size = env.size;
  if (!anchor) {
    let [ax, ay] = [x, y];
    for (let i = 0; i < cells.length; i++) {
      if (!same(cells[i])) continue;
      const [cx, cy] = [i % size, Math.floor(i / size)];
      if (Math.abs(cx - x) >= w || Math.abs(cy - y) >= h) continue;
      ax = Math.min(ax, cx);
      ay = Math.min(ay, cy);
    }
    anchor = [ax, ay];
  }
  // the first of its squares that is drawn at all
  let from = null;
  for (let dy = 0; dy < h && !from; dy++) {
    for (let dx = 0; dx < w && !from; dx++) {
      const c = cells[(anchor[1] + dy) * size + anchor[0] + dx];
      if (c && c.state !== 'unknown' && same(c)) from = [anchor[0] + dx, anchor[1] + dy];
    }
  }
  from = from ?? [x, y];
  return { anchor, here: from[0] === x && from[1] === y, at: [x - anchor[0], y - anchor[1]] };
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
    // water stays drawn under what stands in it, as a layer (paintEsoteric); any other ground
    // gives way to what stands on it, as built
    const look = lookOf(cell.t);
    const water = look?.kind === 'water' ? waterGlyph(look, cell) : null;
    // a thing the colour of the water it stands in is drawn on the dark, the water left off its own
    // square, or it would not be seen (the merge of the levels: level 8's crayfish in its pool)
    const lost = !!water && !!thing.glyph.color && thing.glyph.color === water.color;
    const overs = water && !lost ? [water, ...(look.over ? [look.over] : [])] : [];
    // a sign that rises over the square behind it (the Guide's, part 06 table 3.1): drawn one
    // square across and `rise` more high, from the square above, though it stands on one
    const rise = thing.glyph.rise | 0;
    const span = rise > 0 ? [1, 1 + rise] : thing.glyph.span;
    if (Array.isArray(span) && span[0] * span[1] > 1) {
      const where = rise > 0 ? { here: true, at: [0, rise] } : spanOf(cell, x, y, env);
      if (!where.here) return { ch: '', fg: bg, bg, label: nameOf(name), overs };
      const painted = paintGlyph(cell, thing.glyph, bg, nameOf(name), { fit: span });
      if (painted.mask) return { ...painted, span: [...span], spanAt: where.at, overs };
      return { ...painted, overs };
    }
    return { ...paintGlyph(cell, thing.glyph, bg, nameOf(name)), overs };
  }
  const kind = thing?.kind ?? (cell.holeAbove ? 'holeAbove' : cell.t);
  if (!tiles[kind]) {
    // a square whose kind has no built painting: the art's look for it (looks.js), else its own
    // glyph, else a plain sign until it has one
    const look = lookOf(kind);
    if (look) return paintNew(look, cell, x, y, env, bg);
    return paintGlyph(cell, cell.glyph ?? { char: '?', ink: 'chalk' }, bg, nameOf(cell.label ?? kind));
  }
  const [own, name] = tiles[kind];
  const ink = cell.tint && TAKES_LIGHT.has(kind) ? lightInk(cell.tint) ?? own : own;
  const color = `var(${ink})`;
  const fg = cell.state === 'remembered' ? dimmed(color, bg) : color;
  const label = nameOf(cell.label ?? name);
  const edge = env.size - 1;
  if (kind === 'door') {
    // An ordinary room exit lies on an edge. An unlocked gold gate is inside.
    let passage;
    if (x === 0) passage = 'west';
    else if (x === edge) passage = 'east';
    else if (y === 0) passage = 'north';
    else if (y === edge) passage = 'south';
    // what stands in the gap (bars, thorns, rubble: the passage's own glyph), over it
    const overs = cell.glyph ? [cell.glyph] : [];
    return { ch: '', fg, bg, label, passage, overs };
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
    // a lantern put out is drawn in dim white, the same mask (review fixes: it stayed gold)
    const ink = cell.lanternCold ? '--col-dim-white' : LANTERN_INK;
    const lit = cell.state === 'remembered' ? `color-mix(in srgb, var(${ink}) 44%, ${bg})` : `var(${ink})`;
    // which wall it is on: a side's ('w', 'e'), the floor's ('s', December 7) or the top's
    const side = x === 0 && y > 0 && y < env.size - 1 ? 'w' : x === env.size - 1 && y > 0 && y < env.size - 1 ? 'e' : y === env.size - 1 ? 's' : 'n';
    return { ch: '', fg, bg, mask, wide, at, label: TEXT.readout.who.lantern, glints: lanternMask(mask, side), glintInk: lit, glintsWide: wide ?? (lanternWide(mask, side) || undefined) };
  }
  return { ch: '', fg, bg, mask, wide, at, label };
}

// A square of a kind the art has a look for (looks.js): the shape is the art's, the colour the
// system's glyph's where it gives one, else the look's.
function paintNew(look, cell, x, y, env, bg) {
  const painted = look.kind === 'built'
    ? { mask: BUILT_DRAWINGS[look.name](), color: cell.glyph?.color ?? (cell.glyph?.ink ? null : look.color), ink: cell.glyph?.ink ?? null }
    : paintLook(look, cell, x, y, env);
  const label = nameOf(cell.label ?? '');
  const lit = cell.tint && cell.state === 'visible' && look.kind === 'dots' ? lightInk(cell.tint) : null;
  const ink = lit ? `var(${lit})` : painted.color ? colourVar(painted.color) : inkVar(painted.ink ?? 'chalk');
  const fg = cell.state === 'remembered' ? dimmed(ink, bg) : ink;
  const out = painted.char != null ? { ch: painted.char, fg, bg, label } : { ch: '', fg, bg, mask: painted.mask ?? null, label };
  if (!out.mask && painted.char == null) out.ch = cell.glyph?.char ?? '?';
  if (painted.fill && out.mask) out.fill = true;
  if (painted.glints) {
    const gi = painted.glintColor ? colourVar(painted.glintColor) : ink;
    Object.assign(out, { glints: painted.glints, glintInk: cell.state === 'remembered' ? dimmed(gi, bg) : gi });
  }
  if (painted.over) out.overs = [painted.over];
  return out;
}

// A water square as an over glyph, to be drawn under what stands in it.
const waterGlyph = (look, cell) => ({ char: '~', drawing: 'water', cut: look.flows ? 'running' : look.depth, color: cell.glyph?.color ?? look.color });

// Which way stairs in the wall at (x, y) face: from the open ground beside them toward
// what is beyond. 'n', 'e', 's' or 'w'; on the outside wall, that side.
const STEPS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const NOT_GROUND = new Set([...WALL_KINDS, 'void', 'door', 'golddoor', 'opendoor', 'stairs', 'upstairs',
  'bed', 'chest', 'closet', 'hole', 'rope', 'refrigerator', 'squeezer', 'healingMachine', 'table', 'computer', 'crystal', 'hatch', 'treeTrunk', 'hive']);
function wallSide(x, y, env) {
  const { size, cells } = env;
  const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= size || cy >= size ? null : cells[cy * size + cx]);
  const openGround = (c) => !!c && !NOT_GROUND.has(c.t);
  for (const [side, [dx, dy]] of Object.entries(STEPS)) {
    const beyond = at(x + dx, y + dy);
    if (openGround(at(x - dx, y - dy)) && (!beyond || beyond.t === 'void')) return side;
  }
  for (const [side, [dx, dy]] of Object.entries(STEPS)) if (openGround(at(x - dx, y - dy))) return side;
  const edge = size - 1;
  return y === 0 ? 'n' : y === edge ? 's' : x === 0 ? 'w' : x === edge ? 'e' : null;
}

// For the screen's pages: a glyph as a picture in a line (ARCHITECTURE.md 5.3, the great door's
// slots and crowns), { mask, fg } or { ch, fg }.
export function inlineGlyph(glyph) {
  const ink = glyphInk(glyph);
  const mask = glyphMask({ ...glyph, span: undefined, size: undefined });
  return mask ? { mask, fg: ink } : { ch: glyph.char ?? '?', fg: ink };
}

export { DRAWINGS, drawingId };
