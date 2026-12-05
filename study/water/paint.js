// How the water study paints its water: a picture of the water (esoteric/water.js, `picture`)
// into pixels, five ways. No screen here, so a still can be made of it without one. The colours are
// only so that it reads as water ("color doesn't matter we can stylize it after").

import { highest } from '../../esoteric/water.js?v=7';

// air, the water from its top down, quick water, the line (as ABGR, the order a canvas keeps)
export const INK = {
  air: 0xff000000,
  body: [0xffb06c1e, 0xff8c5216, 0xff6a3c10, 0xff4c2a0b],
  quick: 0xffe0b46e,
  line: 0xffffffff,
  out: 0xff5a5a5a, // a particle the game crops off
  off: 0xff161616, // and the air there
};

// Paint `pic` into `pixels` (one 32-bit number each, row 0 at the top).
// view: 'water' (shaded, with a line along its edge), 'line' (that line alone), 'solid' (the
// water one colour: one bit), 'particles' (each particle a pixel, coloured by its speed), 'dots'
// (one bit: each particle a white pixel, and only the highest of them: "try to do it with 1 bit
// particles", "only the highest particles should be visible").
// edge: how much water must be about a pixel for it to be water; line: the line's pixels;
// deep: for 'dots', how far down from the top of the water every particle shows, in cells;
// thin: below that, over how many cells they thin out to none ("gradually less dense as we go
// towards the bottom"; 0: they stop at once); bend: how they thin (1: evenly; more: most of
// them gone early, a few lasting far down). Which particles are left is fixed, one by one, so
// nothing flickers: each has a number of its own, and shows while the chance is above it.
// rise, side: over how many cells they thicken from none at the top of the water, and from
// either side of what the game shows ("taper everywhere").
// For 'particles' `pic` need only say how big the picture is: { across, down }.
// crop: for 'dots', the part of the tank the game shows, in cells ({ left, top, across, down });
// the rest is painted grey.
export function paint(pixels, water, pic, { view = 'water', edge = 0.4, line = 1, px = 2, deep = 1, thin = 0, bend = 1, rise = 0, side = 0, crop = null } = {}) {
  const { across, down, ink, fast } = pic;
  if (view === 'dots') {
    // (the game's own picture of them: esoteric/water.js)
    const mask = highest(water, pic, { edge, px, deep, thin, bend, rise, side, from: crop ? crop.left * px : 0, to: crop ? (crop.left + crop.across) * px : across });
    for (let c = 0; c < mask.length; c++) pixels[c] = mask[c] ? INK.line : INK.air;
    // what the game crops off is grey here
    if (crop) {
      for (let b = 0; b < down; b++) {
        for (let a = 0; a < across; a++) {
          const inside = a >= crop.left * px && a < (crop.left + crop.across) * px && b >= crop.top * px && b < (crop.top + crop.down) * px;
          if (!inside) pixels[b * across + a] = mask[b * across + a] ? INK.out : INK.off;
        }
      }
    }
    return;
  }
  if (view === 'particles') {
    pixels.fill(INK.air);
    const scale = px / water.h;
    const { pos, vel, n, h } = water;
    for (let p = 0; p < n; p++) {
      const a = Math.floor((pos[2 * p] - h) * scale);
      const b = Math.floor(down - (pos[2 * p + 1] - h) * scale);
      if (a < 0 || a >= across || b < 0 || b >= down) continue;
      const speed = Math.hypot(vel[2 * p], vel[2 * p + 1]);
      pixels[b * across + a] = speed > 1.1 ? INK.line : speed > 0.45 ? INK.quick : INK.body[0];
    }
    return;
  }
  // how far each pixel of water is from the air, about, in pixels (straight 1, cornerwise 1.4):
  // the nearest way out, whichever way that is, so the shades follow the water's edge round a
  // crest, a hollow or a drop. The tank's walls and floor are not air.
  const size = across * down;
  const far = pic.far && pic.far.length === size ? pic.far : (pic.far = new Float32Array(size));
  const FAR = 1e6;
  for (let c = 0; c < size; c++) far[c] = ink[c] > edge ? FAR : 0;
  for (let b = 0; b < down; b++) {
    for (let a = 0; a < across; a++) {
      const c = b * across + a;
      let d = far[c];
      if (d === 0) continue;
      if (a > 0 && far[c - 1] + 1 < d) d = far[c - 1] + 1;
      if (b > 0) {
        if (far[c - across] + 1 < d) d = far[c - across] + 1;
        if (a > 0 && far[c - across - 1] + 1.4 < d) d = far[c - across - 1] + 1.4;
        if (a < across - 1 && far[c - across + 1] + 1.4 < d) d = far[c - across + 1] + 1.4;
      }
      far[c] = d;
    }
  }
  for (let b = down - 1; b >= 0; b--) {
    for (let a = across - 1; a >= 0; a--) {
      const c = b * across + a;
      let d = far[c];
      if (d === 0) continue;
      if (a < across - 1 && far[c + 1] + 1 < d) d = far[c + 1] + 1;
      if (b < down - 1) {
        if (far[c + across] + 1 < d) d = far[c + across] + 1;
        if (a < across - 1 && far[c + across + 1] + 1.4 < d) d = far[c + across + 1] + 1.4;
        if (a > 0 && far[c + across - 1] + 1.4 < d) d = far[c + across - 1] + 1.4;
      }
      far[c] = d;
    }
  }
  const band = 3 * px; // how deep each shade of the water goes
  for (let c = 0; c < size; c++) {
    const d = far[c];
    if (d === 0) pixels[c] = INK.air;
    else if (view === 'solid' || d <= line) pixels[c] = INK.line;
    else if (view === 'line') pixels[c] = INK.air;
    else if (fast[c] > 1.5) pixels[c] = INK.quick;
    else {
      const deep = Math.min(INK.body.length - 1, Math.floor((d - line) / band));
      pixels[c] = INK.body[Math.max(0, deep - (fast[c] > 0.8 ? 1 : 0))];
    }
  }
}
