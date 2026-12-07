// One bit on the screen ("keep it 1 bit", "no weird fading"). A drawing is kept as an svg of
// its pixels (ink.js), but a browser draws an svg mask with soft grey edges wherever a pixel
// of the drawing does not fall on whole pixels of the screen, which is almost everywhere.
// So the screen gets the drawing as a picture made here, pixel by pixel, at exactly the size
// it is shown: each pixel of the drawing becomes whole pixels of the screen, at least one
// each way, so none is lost, and every pixel of the screen is ink or none. The css shows it
// with `image-rendering: pixelated`, so a picture a pixel off its box is never smoothed.
// On the map (the polish round) a picture also has a clear margin round it, and the css grows its
// box by as many screen pixels: the browser greys whatever ink a box's edge cuts where that edge
// falls between the screen's pixels, and in the margin it cuts none. The map's letters are
// pictures too: the font's letter drawn at the screen's pixels and thresholded, one bit.
// Screen code: the drawings and their svgs are the editions'.

const pictures = new Map(); // `${n}|${margin}|${svg url}` (or a letter's key) -> the picture's css url
const sources = new Map(); // the picture's css url -> { svg, n, margin }
const LIMIT = 4000; // pictures kept; past it the oldest go (a room has a few dozen)

// The svg's square, and its rectangles of ink as [x0, y0, x1, y1] in its units, turned by
// their path's transform.
function parse(svgUrl) {
  const svg = decodeURIComponent(String(svgUrl).replace(/^url\("data:image\/svg\+xml,/, '').replace(/"\)$/, ''));
  const size = Number((svg.match(/viewBox="0 0 ([\d.]+) [\d.]+"/) || [])[1]);
  const rects = [];
  for (const p of svg.matchAll(/<path\b([^>]*)\/>/g)) {
    const attrs = p[1];
    const m = matrix((attrs.match(/transform="([^"]*)"/) || [])[1] || '');
    const d = (attrs.match(/ d="([^"]*)"/) || [])[1] || '';
    for (const r of d.matchAll(/M(-?[\d.]+) (-?[\d.]+)h(-?[\d.]+)v(-?[\d.]+)h-?[\d.]+z/g)) {
      const [x, y, w, h] = r.slice(1, 5).map(Number);
      const a = apply(m, x, y);
      const b = apply(m, x + w, y + h);
      rects.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]);
    }
  }
  return { size, rects };
}

// An svg transform list as one matrix [a, b, c, d, e, f]. Only the turns, flips and moves the
// drawings use: rotate, scale, translate and matrix.
function matrix(list) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, fn, args] of list.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = args.trim().split(/[\s,]+/).map(Number);
    let t;
    if (fn === 'matrix') t = v;
    else if (fn === 'translate') t = [1, 0, 0, 1, v[0], v[1] ?? 0];
    else if (fn === 'scale') t = [v[0], 0, 0, v[1] ?? v[0], 0, 0];
    else if (fn === 'rotate') {
      const r = (v[0] * Math.PI) / 180;
      const cos = Math.round(Math.cos(r) * 1e9) / 1e9;
      const sin = Math.round(Math.sin(r) * 1e9) / 1e9;
      const [cx, cy] = [v[1] ?? 0, v[2] ?? 0];
      t = [cos, sin, -sin, cos, cx - cos * cx + sin * cy, cy - sin * cx - cos * cy];
    } else continue;
    m = multiply(m, t);
  }
  return m;
}
function multiply([a, b, c, d, e, f], [A, B, C, D, E, F]) {
  return [a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f];
}
function apply([a, b, c, d, e, f], x, y) {
  return [a * x + c * y + e, b * x + d * y + f];
}

// The ink of the svg mask `svgUrl` as rows of true and false, one to each unit of its square:
// for where a drawing goes beside another (a lantern under its wall), never for the screen.
export function inkGrid(svgUrl) {
  const { size, rects } = parse(svgUrl);
  const grid = Array.from({ length: size }, () => new Array(size).fill(false));
  for (const [x0, y0, x1, y1] of rects) {
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(size, Math.round(y1)); y++) {
      for (let x = Math.max(0, Math.round(x0)); x < Math.min(size, Math.round(x1)); x++) grid[y][x] = true;
    }
  }
  return grid;
}

// The svg mask `svgUrl` as rows of ink, `n` screen pixels square, inside a clear margin of
// `margin` pixels each way: { side, bits }, side = n + 2 * margin, bits one byte a pixel (1 ink,
// 0 none). Each edge of a rectangle of ink goes to the nearest pixel edge, the same edge for the
// same place, so ink that touches stays touching and ink apart stays apart where the screen has
// room; a rectangle that would come to nothing keeps one pixel. Pure: the tests read it.
export function maskBits(svgUrl, n, margin = 0) {
  n = Math.max(1, Math.round(n));
  margin = Math.max(0, Math.round(margin));
  const side = n + 2 * margin;
  const bits = new Uint8Array(side * side);
  const { size, rects } = parse(svgUrl);
  if (!(size > 0)) return { side, bits, n, margin, size: 0 };
  const k = n / size;
  const edge = (v) => Math.round(v * k + 1e-9);
  for (const rect of rects) {
    // what of it is in the square (a sprig can run over the edge into the next one)
    const [x0, y0] = [Math.max(0, rect[0]), Math.max(0, rect[1])];
    const [x1, y1] = [Math.min(size, rect[2]), Math.min(size, rect[3])];
    if (x1 <= x0 || y1 <= y0) continue;
    let [l, t, r, b] = [edge(x0), edge(y0), edge(x1), edge(y1)];
    if (r <= l) (l < n ? (r = l + 1) : (l = r - 1));
    if (b <= t) (t < n ? (b = t + 1) : (t = b - 1));
    for (let y = t; y < b; y++) bits.fill(1, (y + margin) * side + l + margin, (y + margin) * side + r + margin);
  }
  return { side, bits, n, margin, size };
}

// Rows of ink as a picture: white where ink, clear elsewhere, every pixel one or the other.
function picture(side, bits) {
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const image = g.createImageData(side, side);
  const data = image.data;
  for (let i = 0; i < bits.length; i++) {
    if (!bits[i]) continue;
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = data[i * 4 + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  return `url("${canvas.toDataURL('image/png')}")`;
}

function keep(key, url, source) {
  if (pictures.size >= LIMIT) {
    const [oldKey, oldUrl] = pictures.entries().next().value;
    pictures.delete(oldKey);
    sources.delete(oldUrl);
  }
  pictures.set(key, url);
  if (source) sources.set(url, source);
  return url;
}

// The svg mask `svgUrl` as a picture `n` screen pixels square, as a css url, inside a clear
// margin of `margin` screen pixels each way (the polish round: the box a mask is drawn in ends
// where the screen's pixels do not, and the browser greys the ink it cuts there; in a margin it
// cuts nothing). The css grows the box by as much (--grow on the map, edition.css).
export function pixelMask(svgUrl, n, margin = 0) {
  if (!svgUrl || typeof document === 'undefined') return svgUrl;
  n = Math.max(1, Math.round(n));
  margin = Math.max(0, Math.round(margin));
  const key = `${n}|${margin}|${svgUrl}`;
  const hit = pictures.get(key);
  if (hit) return hit;
  const { side, bits, size } = maskBits(svgUrl, n, margin);
  if (!(size > 0)) return svgUrl;
  const url = picture(side, bits);
  return url ? keep(key, url, { svg: svgUrl, n, margin }) : svgUrl;
}

// A letter of the font as ink: a pixel is ink where the browser's own drawing of it covers half
// the pixel or more, nothing elsewhere (the polish round: "keep it 1 bit", decision 506). Pure.
export function thresholdAlpha(rgba, cut = 128) {
  const bits = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < bits.length; i++) bits[i] = rgba[i * 4 + 3] >= cut ? 1 : 0;
  return bits;
}

// Where a letter's baseline is in a square `n` pixels high, the letter `px` pixels tall with
// ascent and descent `a` and `d`: as the css sets it, a line of the letter's height (line-height
// 1) in the middle of the square, the letter's ascent and descent in the middle of the line.
export const letterBaseline = (n, a, d) => n / 2 + (a - d) / 2;

// A letter `ch` of `font` (a css font, its size in screen pixels) as a picture `n` screen pixels
// square in the middle of it, inside a clear margin of `margin`, one bit; drawn as the map's
// letters stand, in the middle of their square. Null while the font is still coming (its picture
// would be another font's): the caller draws the letter as text until then. `bold` thickens it
// with a stroke, as the css's text stroke.
export function letterMask(ch, font, n, margin = 0, bold = false) {
  if (!ch || typeof document === 'undefined') return null;
  n = Math.max(1, Math.round(n));
  margin = Math.max(0, Math.round(margin));
  const key = `letter|${n}|${margin}|${bold ? 1 : 0}|${font}|${ch}`;
  const hit = pictures.get(key);
  if (hit) return hit;
  if (document.fonts && typeof document.fonts.check === 'function' && !document.fonts.check(font, ch)) {
    // ask for it: the map's renderer draws its letters again when a font has come
    document.fonts.load?.(font, ch).catch(() => {});
    return null;
  }
  const side = n + 2 * margin;
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#fff';
  const m = g.measureText(ch);
  const px = parseFloat(String(font).match(/([\d.]+)px/)?.[1] ?? '') || n / 2;
  const a = m.fontBoundingBoxAscent ?? px * 0.8;
  const d = m.fontBoundingBoxDescent ?? px * 0.2;
  const x = margin + n / 2;
  const y = margin + letterBaseline(n, a, d);
  g.fillText(ch, x, y);
  if (bold) {
    g.strokeStyle = '#fff';
    g.lineWidth = px * 0.045 * 2;
    g.strokeText(ch, x, y);
  }
  const bits = thresholdAlpha(g.getImageData(0, 0, side, side).data);
  const url = picture(side, bits);
  return url ? keep(key, url, null) : null;
}

// The clear margin round every picture on the map, in screen pixels: wide enough that the edge of
// the box it is drawn in, wherever that falls between the screen's pixels, cuts no ink.
export const MARGIN = 2;
// The renderer is handed pixelMask alone (main.js); it finds the letters and the margin on it.
pixelMask.letter = letterMask;
pixelMask.margin = MARGIN;

// What a picture was made from: { svg, n, margin }, or null for anything else (an svg itself).
export function sourceOf(url) {
  return sources.get(url) ?? null;
}

// How many screen pixels `cssPx` css pixels are, on this screen now.
export function devicePx(cssPx) {
  const ratio = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  return Math.max(1, Math.round(cssPx * ratio));
}

// Call `fn` whenever the screen's pixels change size against css pixels: a zoom, a move to
// another screen. (A window resized is a resize; the callers watch their own boxes for it.)
export function onRatioChange(fn) {
  if (typeof window === 'undefined' || typeof matchMedia !== 'function') return;
  let query = null;
  const watch = () => {
    query?.removeEventListener?.('change', changed);
    query = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    query.addEventListener?.('change', changed);
  };
  function changed() {
    watch();
    fn();
  }
  watch();
}

// One screen pixel in css pixels, as --px on the page, so the css can move things by whole
// screen pixels (edition.css): a move by part of a pixel would smooth everything moved.
if (typeof document !== 'undefined') {
  const set = () => document.documentElement.style.setProperty('--px', `${1 / ((typeof window !== 'undefined' && window.devicePixelRatio) || 1)}px`);
  set();
  onRatioChange(set);
}
