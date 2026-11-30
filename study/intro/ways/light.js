// A light in the dark. The song is already written, on a wall, and the wall is dark. After a
// beat of nothing, a lamp hung from just above the screen swings in: its round pool of light
// comes down out of the top left, crosses the song too fast to read, and swings back, each
// pass less than half the one before, at the one slow beat a hung thing keeps however far it
// swings. So you get the ends of the lines, then their beginnings, then less and less hidden,
// until the lamp hangs nearly still over all four. It never quite stops.
//
// One bit: the light is a hard-edged disc, and the wall it falls on a sparse square grid of
// dots, so the pool can be seen where there is nothing written. The dots belong to the wall,
// not the lamp: they stay where they are and the pool passes over them. A letter is lit or it
// is not. Everything is in pixels of the type, and moves once a frame of the game (70 ms).
//
// The song is set on the wall's grid: each line lies in a clear strip between two rows of
// dots, with no dot among its words, where one could be taken for a mark of his.
//
// A press before the lamp is still shows it still; a press after puts the lamp out, and the
// song stays in the eye a few frames, with no wall, before the next screen.

const FRAME = 0.07; //   the game's frame, in seconds: nothing moves between frames
const DARK = 3; //       frames of plain dark before the lamp is let go
const SWING = 2.6; //    seconds there and back. It is the same for a wide swing and a small one
const KEEPS = 0.42; //   how much of its swing the lamp keeps from one pass to the next
const STILL = 2; //      the swing it never loses, in pixels of the type each way: it never quite stops
const PLACE = 0.4; //    where the song's middle is, down the screen
const SPARE = 4; //      how far past the song's corners the pool reaches when the lamp is still
const GRID = 4; //       the wall: a dot every fourth pixel of the type, each way
const CLEAR = 3; //      how far a line of the song keeps the wall's dots from it, in pixels of the type
const OUT = [1, 1, 2, 4]; // going, a frame each: one pixel in this many of the song stays in the eye
// Seconds until it is as good as still: the lamp's fifth time over the middle, all four lines
// lit and staying lit. A press before then shows this moment.
const LENGTH = DARK * FRAME + SWING * 2.25;

const INK = 0xffffffff;
const NONE = 0xff000000;
const frameOf = (t) => Math.max(0, Math.floor(t / FRAME + 1e-6));

// The wall and its lamp, built for the stage at the size it is now. Nothing if it has no size.
function build(kit) {
  const stage = kit.stage;
  const box = stage.getBoundingClientRect();
  if (box.width < 1 || box.height < 1) return null;
  // the kit's own numbers (kit.js), taken again here in case the stage has changed size since
  // the kit was made
  const dpr = window.devicePixelRatio || 1;
  const u = box.width / 100;
  const textSize = parseFloat(getComputedStyle(stage).fontSize) || u * 5;
  const dot = Math.max(1, Math.round(textSize * 0.075 * dpr)); // a pixel of the type, in device pixels

  // A canvas over the whole stage, never smoothed, as the kit makes one; but sized by its own
  // count of device pixels, not stretched the last fraction of one to the stage's edge, so a
  // pixel of the type is the same whole number of device pixels everywhere.
  const el = document.createElement('canvas');
  el.width = Math.round(box.width * dpr);
  el.height = Math.round(box.height * dpr);
  el.style.cssText = `position:absolute;left:0;top:0;width:${el.width / dpr}px;height:${el.height / dpr}px;image-rendering:pixelated`;
  stage.append(el);
  const g = el.getContext('2d');
  g.imageSmoothingEnabled = false;

  // the wall, in pixels of the type
  const W = Math.ceil(el.width / dot);
  const H = Math.ceil(el.height / dot);

  // His four lines as plain words, in the face as it was cut and at the game's size and (as
  // near as the grid allows) its line spacing: a block in the middle, its lines in line at the
  // left. The block is moved the pixel or two it takes to sit on the wall's grid, CLEAR past
  // a dot each way; a line is a whole number of the face's letters wide, so its end is too.
  const lines = kit.song.map((l) => l.text);
  const wide = Math.max(...lines.map((l) => kit.width(l)));
  const snap = (v) => Math.round((v - CLEAR) / GRID) * GRID + CLEAR;
  const pitch = Math.round(((textSize * 1.42 + 2.5 * u) * dpr) / dot / GRID) * GRID;
  const tall = pitch * (lines.length - 1) + kit.FACE.h;
  const left = snap((W - wide) / 2);
  const top = snap(H * PLACE - tall / 2);

  // what is on the wall: 1 a letter's pixel, 2 a place the wall's dots keep out of (a line's
  // strip, from its tallest letters' tops to the line it stands on, and the pixels round a
  // letter's tail where it hangs below that), 0 bare wall
  const wall = new Uint8Array(W * H);
  const on = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
  lines.forEach((line, i) => {
    const y0 = top + i * pitch;
    const ink = kit.ink(line);
    for (let y = y0 - CLEAR + 1; y < y0 + kit.FACE.base + CLEAR - 1; y++) {
      for (let x = left - CLEAR + 1; x < left + kit.width(line) + CLEAR - 1; x++) if (on(x, y)) wall[y * W + x] = 2;
    }
    for (const [x, y] of ink) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) if (on(left + x + dx, y0 + y + dy)) wall[(y0 + y + dy) * W + left + x + dx] = 2;
      }
    }
    for (const [x, y] of ink) if (on(left + x, y0 + y)) wall[(y0 + y) * W + left + x] = 1;
  });

  // The pool holds the whole song when the lamp hangs still, with a little to spare.
  const restX = left + wide / 2;
  const restY = top + tall / 2;
  const reach = Math.ceil(Math.hypot(wide / 2, tall / 2)) + STILL + SPARE;
  // It is let go just out of sight past the left edge. Its cord is fixed a little above the
  // top of the screen, so the pool swoops: it is higher at each end of a swing than in the middle.
  const first = restX + reach + 2;
  const cord = Math.max(restY * 1.35, first * 1.1);
  const angle0 = Math.asin(first / cord);
  const angleStill = Math.asin(STILL / cord);

  // Where the pool's middle is, t seconds in: the lamp's angle from straight down swings at
  // the one beat, and how far it swings falls away by KEEPS a pass, down to STILL.
  function lamp(t) {
    const s = Math.max(0, frameOf(t) - DARK) * FRAME;
    const far = angleStill + (angle0 - angleStill) * KEEPS ** (s / (SWING / 2));
    const a = -far * Math.cos((2 * Math.PI * s) / SWING);
    return { x: Math.round(restX + cord * Math.sin(a)), y: Math.round(restY - cord * (1 - Math.cos(a))) };
  }

  // a small picture of the wall, a pixel of the type to a pixel, put on the screen in whole
  // squares; only the part that changed is done again
  const small = document.createElement('canvas');
  small.width = W;
  small.height = H;
  const s = small.getContext('2d');
  const img = s.createImageData(W, H);
  const px = new Uint32Array(img.data.buffer);
  px.fill(NONE);
  let was = null; // the part last drawn in: [x0, y0, x1, y1]

  function clear() {
    if (was) for (let y = was[1]; y < was[3]; y++) px.fill(NONE, y * W + was[0], y * W + was[2]);
  }
  function show(x0, y0, x1, y1) {
    const a = was ? Math.min(x0, was[0]) : x0;
    const b = was ? Math.min(y0, was[1]) : y0;
    const c = was ? Math.max(x1, was[2]) : x1;
    const d = was ? Math.max(y1, was[3]) : y1;
    was = [x0, y0, x1, y1];
    if (c <= a || d <= b) return;
    s.putImageData(img, 0, 0, a, b, c - a, d - b);
    g.drawImage(small, a, b, c - a, d - b, a * dot, b * dot, (c - a) * dot, (d - b) * dot);
  }

  return {
    el,
    lamp,
    // the wall with the lamp's pool at (cx, cy)
    pool(cx, cy) {
      clear();
      const x0 = Math.max(0, Math.min(W, cx - reach));
      const y0 = Math.max(0, Math.min(H, cy - reach));
      const x1 = Math.max(0, Math.min(W, cx + reach + 1));
      const y1 = Math.max(0, Math.min(H, cy + reach + 1));
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) >= reach * reach) continue;
          const what = wall[y * W + x];
          if (what === 1 || (what === 0 && x % GRID === 0 && y % GRID === 0)) px[y * W + x] = INK;
        }
      }
      show(x0, y0, x1, y1);
    },
    // the song alone, no lamp and no wall: one in `thin` of its pixels (2 a checkerboard, 4
    // every other pixel each way)
    alone(thin) {
      clear();
      const x0 = Math.max(0, left);
      const x1 = Math.min(W, left + wide + 1);
      const y0 = Math.max(0, top);
      const y1 = Math.min(H, top + tall);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const kept = thin === 1 || (thin === 2 ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0);
          if (kept && wall[y * W + x] === 1) px[y * W + x] = INK;
        }
      }
      show(x0, y0, x1, y1);
    },
  };
}

export default {
  id: 'light',
  name: 'swinging lamp',
  says: 'the song is on a dark wall, and a hung lamp swings in over it, less each pass, until it is nearly still',
  start(kit) {
    // The game hides everything on its screen but the page of text while one is up
    // (`#screen[data-screen="event"] > :not(#event)`), and that catches the study's stage too:
    // say here that it is to be seen. The study takes the stage's style off again for the next way.
    kit.stage.style.visibility = 'visible';

    let made = build(kit);
    let key = ''; //  what is on the screen, so a frame that changes nothing draws nothing
    let last = null; // the moment last asked for

    function draw(going, t) {
      last = [going, t];
      if (!made) return;
      if (going) {
        const thin = OUT[Math.min(OUT.length - 1, frameOf(t))];
        if (key === `out ${thin}`) return;
        key = `out ${thin}`;
        made.alone(thin);
      } else {
        const at = made.lamp(t);
        if (key === `${at.x} ${at.y}`) return;
        key = `${at.x} ${at.y}`;
        made.pool(at.x, at.y);
      }
    }

    // If the stage changes size under it (or had none yet when this began, as can happen in a
    // still picture), build for the new size and draw the same moment again.
    let size = `${kit.stage.clientWidth} ${kit.stage.clientHeight}`;
    const watch = window.ResizeObserver
      ? new ResizeObserver(() => {
          const now = `${kit.stage.clientWidth} ${kit.stage.clientHeight}`;
          if (now === size) return;
          size = now;
          made?.el.remove();
          made = build(kit);
          key = '';
          if (last) draw(...last);
        })
      : null;
    watch?.observe(kit.stage);

    return {
      length: LENGTH,
      frame: (t) => draw(false, t),
      // The lamp goes out, and the song stays in the eye a moment, thinning.
      leave: { length: OUT.length * FRAME, frame: (t) => draw(true, t) },
      stop: () => watch?.disconnect(),
    };
  },
};
