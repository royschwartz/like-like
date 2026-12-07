// Line of sight inside one room. What blocks it is given as an array, one boolean a square
// (`opaque`: walls, the locked golden door, tall things like the closet; ARCHITECTURE.md 2.9,
// core/world.js works it out from the terrain kinds); a square that blocks it is itself seen
// when sight reaches it. No range limit, but you see only what is lit, or beside you (light,
// litFov). Nothing here knows a terrain's name.
//
// los(a, b) is true when a straight line either way is clear, so it is
// symmetric: in the light, if you see the toad, it sees you. The toad sees in the dark.

// Is every cell strictly between a and b free of wall? (Bresenham, a to b.)
function clearLine(opaque, ax, ay, bx, by, size) {
  const dx = Math.abs(bx - ax);
  const dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx + dy;
  let x = ax;
  let y = ay;
  for (;;) {
    if (x === bx && y === by) return true;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
    if (x === bx && y === by) return true;
    if (opaque[y * size + x]) return false;
  }
}

// opaque: one square room's squares that block sight.
export function los(opaque, ax, ay, bx, by, size = Math.sqrt(opaque.length)) {
  return clearLine(opaque, ax, ay, bx, by, size) || clearLine(opaque, bx, by, ax, ay, size);
}

// For drawing only: sight plus every square drawn with the walls (`solid`: a wall, a gap, the
// golden door, stairs up) touching (8 ways) a square in sight that isn't, so the room's frame
// has no gaps. Never used for what blocks sight, what the toad sees, or whether it is drawn.
export function frame(solid, seen) {
  const size = Math.sqrt(solid.length);
  const out = seen.slice();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (out[i] || !solid[i]) continue;
      for (let dy = -1; dy <= 1 && !out[i]; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          const j = ny * size + nx;
          if (seen[j] && !solid[j]) {
            out[i] = true;
            break;
          }
        }
      }
    }
  }
  return out;
}

// Every cell seen from (x, y), as an array of booleans.
export function fov(opaque, x, y) {
  const size = Math.sqrt(opaque.length);
  const seen = new Array(opaque.length);
  for (let cy = 0; cy < size; cy++) {
    for (let cx = 0; cx < size; cx++) seen[cy * size + cx] = los(opaque, x, y, cx, cy, size);
  }
  return seen;
}

// Light (December 2: "I want you to program in light sources"). Every cell lit by one of
// `sources`, [{ x, y, reach }]: a source lights itself and every cell within `reach` squares of
// it (as the crow flies) that it has a straight line to, as you would see it from there, so
// nothing behind a wall or the bust is lit by it ("glowing grass is a light source, which
// doesn't illuminate behind obstacles").
export function light(opaque, sources, size = Math.sqrt(opaque.length)) {
  const lit = new Array(opaque.length).fill(false);
  for (const { x, y, reach } of sources) {
    const r = Math.floor(reach);
    for (let cy = Math.max(0, y - r); cy <= Math.min(size - 1, y + r); cy++) {
      for (let cx = Math.max(0, x - r); cx <= Math.min(size - 1, x + r); cx++) {
        const i = cy * size + cx;
        if (lit[i] || (cx - x) ** 2 + (cy - y) ** 2 > reach * reach) continue;
        lit[i] = los(opaque, x, y, cx, cy, size);
      }
    }
  }
  return lit;
}

// What you see from (x, y) where there is light: a cell in a straight line that is lit, or
// within `near` squares of you, which you make out in the dark.
export function litFov(opaque, x, y, lit, near) {
  const seen = fov(opaque, x, y);
  const size = Math.sqrt(opaque.length);
  for (let i = 0; i < seen.length; i++) {
    if (!seen[i] || lit[i]) continue;
    const far = Math.max(Math.abs((i % size) - x), Math.abs(Math.floor(i / size) - y));
    if (far > near) seen[i] = false;
  }
  return seen;
}
