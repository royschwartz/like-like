// Roy's new drawings (spec/art/new-icons-numbered.png, spec/art/lords-numbered.png), cut one bit
// from his files, by number (ARCHITECTURE.md 5.1). Empty until the art stage cuts them: a glyph
// whose drawing is not here yet is drawn as its character, and that is never an error.
//
// DRAWINGS[id]: the drawing's rows ('#' ink, '.' none), as symbols.js keeps his drawings.
// drawingMask(id, cut, turn, flip): its mask for a square, or null while it is not cut.

export const DRAWINGS = {};

export function drawingMask(id, cut = null, turn = 0, flip = false) {
  return null;
}
