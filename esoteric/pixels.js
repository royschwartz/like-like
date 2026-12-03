// One bit on the screen ("keep it 1 bit", "no weird fading"). A drawing is kept as an svg of
// its pixels (ink.js), but a browser draws an svg mask with soft grey edges wherever a pixel
// of the drawing does not fall on whole pixels of the screen, which is almost everywhere.
// So the screen gets the drawing as a picture made here, pixel by pixel, at exactly the size
// it is shown: each pixel of the drawing becomes whole pixels of the screen, at least one
// each way, so none is lost, and every pixel of the screen is ink or none. The css shows it
// with `image-rendering: pixelated`, so a picture a pixel off its box is never smoothed.
// Screen code: the drawings and their svgs are the editions'.

const pictures = new Map(); // `${n}|${svg url}` -> the picture's css url
const sources = new Map(); // the picture's css url -> { svg, n }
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

// The svg mask `svgUrl` as a picture `n` screen pixels square, as a css url. Each edge of a
// rectangle of ink goes to the nearest pixel edge, the same edge for the same place, so ink
// that touches stays touching and ink apart stays apart where the screen has room; a
// rectangle that would come to nothing keeps one pixel.
export function pixelMask(svgUrl, n) {
  if (!svgUrl || typeof document === 'undefined') return svgUrl;
  n = Math.max(1, Math.round(n));
  const key = `${n}|${svgUrl}`;
  const hit = pictures.get(key);
  if (hit) return hit;
  const { size, rects } = parse(svgUrl);
  if (!(size > 0)) return svgUrl;
  const canvas = document.createElement('canvas');
  canvas.width = n;
  canvas.height = n;
  const g = canvas.getContext('2d');
  if (!g) return svgUrl;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#fff';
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
    g.fillRect(l, t, r - l, b - t);
  }
  const url = `url("${canvas.toDataURL('image/png')}")`;
  if (pictures.size >= LIMIT) {
    const [oldKey, oldUrl] = pictures.entries().next().value;
    pictures.delete(oldKey);
    sources.delete(oldUrl);
  }
  pictures.set(key, url);
  sources.set(url, { svg: svgUrl, n });
  return url;
}

// What a picture was made from: { svg, n }, or null for anything else (an svg itself).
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
