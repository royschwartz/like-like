// What every way of bringing the song is handed: the stage, his four lines, the face as pixels,
// and a few tools. A way is one file in ways/, and the page in play.js runs it.

import { TEXT } from '../../src/text.js';
import { GLYPHS, FACE } from './glyphs.js';

// A line of his into its words. He typed the song with its letters spaced out
// ("a w a k e !   s l e e p e r"): a run of two or more spaces is between words.
function parse(line) {
  const typed = line.trim();
  const words = / {2,}/.test(typed) ? typed.split(/ {2,}/).map((w) => w.replace(/ /g, '')) : typed.split(' ').filter(Boolean);
  return { words, text: words.join(' '), typed };
}

// The same numbers every time, from a seed: a way must look the same played again.
export function rand(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const glyph = (ch) => GLYPHS[ch] || GLYPHS['?'];

// Where the ink of a string is, in pixels of the type: [[x, y], ...], x from the string's
// left and y from the top of its 13 rows. `gap` is more columns between letters; a space is
// `space` columns wide (8, a letter's width, unless told).
function ink(text, { gap = 0, space = FACE.w } = {}) {
  const out = [];
  let x = 0;
  for (const ch of text) {
    if (ch === ' ') {
      x += space;
      continue;
    }
    glyph(ch).forEach((row, y) => {
      for (let c = 0; c < row.length; c++) if (row[c] === '#') out.push([x + c, y]);
    });
    x += FACE.w + gap;
  }
  return out;
}

// How wide a string is, in pixels of the type (without the last letter's gutter and gap).
function width(text, { gap = 0, space = FACE.w } = {}) {
  let x = 0;
  for (const ch of text) x += ch === ' ' ? space : FACE.w + gap;
  return Math.max(0, x - gap - (FACE.w - FACE.ink));
}

export function createKit(stage, { skipTo, safeTop }) {
  const box = stage.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const textSize = parseFloat(getComputedStyle(stage).fontSize);
  return {
    stage, //        a black box filling the game's screen. everything you make goes in it
    w: box.width, // its size, in CSS pixels
    h: box.height,
    dpr,
    u: box.width / 100, // the game's unit: a hundredth of the screen's width
    textSize, //     the game's reading size, in CSS pixels (about 20 on his phone)
    dot: Math.max(1, Math.round(textSize * 0.075 * dpr)), // a pixel of the game's type, in device pixels
    safeTop, //      CSS pixels at the top under the study's bar: keep what matters out of it
    song: TEXT.waking.lines.map(parse), // [{ words: ['awake!', 'sleeper'], text: 'awake! sleeper', typed }]
    FACE, //         { w: 8, ink: 7, h: 13, base: 10 }
    glyph, //        glyph('a') -> 13 strings of 7, '#' ink
    ink,
    width,
    rand,
    // Set the way's clock to `t` seconds, as if that much had passed since it started.
    skipTo,
    // A canvas over the whole stage, a device pixel to a pixel, never smoothed.
    canvas() {
      const el = document.createElement('canvas');
      el.width = Math.round(box.width * dpr);
      el.height = Math.round(box.height * dpr);
      // shown at exactly its own pixels, so no row or column is ever doubled or dropped
      el.style.cssText = `position:absolute;left:0;top:0;width:${el.width / dpr}px;height:${el.height / dpr}px;image-rendering:pixelated`;
      stage.append(el);
      const g = el.getContext('2d');
      g.imageSmoothingEnabled = false;
      return { el, g, w: el.width, h: el.height, dpr };
    },
    // Draw a string in the face's own pixels: each pixel of the type a square `size` device
    // pixels across, the string's top left at (x, y). Returns its width in device pixels.
    drawText(g, text, x, y, size, opts = {}) {
      g.fillStyle = opts.color || '#fff';
      for (const [px, py] of ink(text, opts)) g.fillRect(Math.round(x + px * size), Math.round(y + py * size), size, size);
      return width(text, opts) * size;
    },
  };
}
