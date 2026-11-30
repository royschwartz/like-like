// The fall. The song's second line is an order, and here the screen obeys it.
//
// "awake! sleeper" stands alone where the game puts its first line. "descend" comes under it,
// and the floor goes: the screen itself drops down a shaft, a frame at a time and faster each
// frame, as a 1986 game scrolls. The second "descend" is passed deeper down, torn off its
// line by the fall. Then only the walls, for a second. Then the bottom, all at once, with a
// jolt, and what was always down there: "find each crown / and spell them well". What was
// said at the top was falling too, slower than you, and it comes down after you and lands on
// the rest, a thud each. The song comes to rest whole, in order, in a heap at the bottom of a
// tall dark screen.
//
// So the song is the map of the game: the first line is the top, the second is the way down,
// and the last two are what is at the bottom.
//
// One bit, and no smoothing: everything is on the type's own pixel grid and moves once a
// frame of the game's (70 ms). Nothing fades. The only things that are not his letters are
// the two rough lines of the shaft's walls and the line of its floor.
//
// A press on the way shows the end at once, as the study does it. A press at the end is the
// order given again: the floor is no floor, and you fall on, into the black the game's next
// screen is written on.

const FRAME = 0.07; //  the game's frame, in seconds
const POP = 9; //       the frame "descend" comes on
const DROP = 13; //     the frame the floor goes
const DARK = 14; //     frames of nothing but walls, between the second "descend" and the bottom
const HUSH = 20; //     frames from landing to the first thing landing after you: most of them still
const PITCH = 18; //    the heap's lines, top to top, in pixels of the type: closer than they were sung
const ROWS = 13; //     a line of the type is 13 rows

export default {
  id: 'descend',
  name: 'the fall',
  says: 'the screen obeys the second line: it drops down a shaft, lands on the last two lines, and the first two come down after it',
  start(kit) {
    const { g, w: cw, h: ch } = kit.canvas();
    const dot = kit.dot; // a pixel of the type, in device pixels
    const W = Math.floor(cw / dot); // the screen, in pixels of the type
    const H = Math.floor(ch / dot);
    const ox = Math.floor((cw - W * dot) / 2);

    // ---- his words, each cut as a picture once ------------------------------------------
    // The second line is two bodies: its first word, and the rest of it, which the fall
    // tears away. They keep their places across the line, so they land as the line again.
    const [one, two, three, four] = kit.song;
    const head = two.words[0];
    const tail = two.words.slice(1).join(' ');
    const sprite = (text) => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, kit.width(text) * dot);
      c.height = ROWS * dot;
      kit.drawText(c.getContext('2d'), text, 0, 0, dot);
      return c;
    };
    const left = Math.round((W - Math.max(...kit.song.map((l) => kit.width(l.text)))) / 2);
    const tailX = left + (head.length + 1) * kit.FACE.w;

    // ---- the shaft, in pixels of the type, measured down from where the screen starts ----
    const toType = (css) => (css * kit.dpr) / dot;
    const top = Math.round(toType(20.7 * kit.u + 1.5 * kit.textSize)) + 3; // the game's first line
    const sung = Math.round(toType(1.42 * kit.textSize + 2.5 * kit.u)); //    and its lines, top to top
    const fast = Math.round(H / 13); // the most it falls in a frame: about three lines of type
    const pull = fast / 11; //          and how much faster each frame

    // how far the screen has dropped, n frames after the floor went
    const fallen = [0];
    const deep = Math.round(H * 1.04); // the second "descend": just under the screen at the start
    let gone = 0; // the frame it has left the top
    for (let n = 1; n < 400; n++) {
      fallen.push(fallen[n - 1] + Math.min(fast, Math.round(pull * n)));
      if (!gone && fallen[n] > deep + ROWS) gone = n;
      if (gone && n === gone + DARK) break;
    }
    const FALL = fallen.length - 1; // frames falling
    const LAND = DROP + FALL; //       the frame it hits the bottom
    const bottom = fallen[FALL]; //    how far down that is

    const floorY = H - Math.round(H * 0.055); // where the floor rests on the screen
    const rest = (row) => floorY - 2 - ROWS - PITCH * (3 - row); // where line `row` of the heap rests

    // What falls after you, lowest first: it lands on these frames. The two from the top
    // were a line apart, so they land almost together.
    const bodies = [
      { pic: sprite(tail), x: tailX, y0: deep, row: 1, lands: LAND + HUSH },
      { pic: sprite(head), x: left, y0: top + sung, row: 1, lands: LAND + HUSH + 4, from: POP },
      { pic: sprite(one.text), x: left, y0: top, row: 0, lands: LAND + HUSH + 6 },
    ];
    // What was always at the bottom.
    const found = [
      { pic: sprite(three.text), x: left, row: 2 },
      { pic: sprite(four.text), x: left, row: 3 },
    ];
    const END = LAND + HUSH + 6 + 3; // the frame it all rests

    // The walls: two rough lines down the sides, so the dark can be seen to move. A wall is
    // a line a pixel wide that steps in and out by a pixel, with a small break here and there:
    // that much shows it moving while the fall is slow. At speed the screen drops three lines
    // of type a frame, and only something large and far apart can be followed from one frame
    // to the next: so every so often a wall has a wide gap. All of it is uneven, or a steady
    // fall would hold it still like a wagon's wheel.
    const wallL = 5;
    const wallR = W - 6;
    const wall = (seed, x, inward) => {
      const r = kit.rand(seed);
      const out = [];
      const end = bottom + floorY - 20; // the last of it is whole, down to the floor's corner
      let y = -H;
      let dx = 0;
      let gap = y + 40 + Math.floor(r() * 110); // where the next wide gap is
      while (y < end) {
        const len = 5 + Math.floor(r() * 26);
        out.push([y, Math.min(y + len, end), x + inward * dx]); // from, to, across
        y += len;
        if (y >= gap) {
          y += 12 + Math.floor(r() * 20);
          gap = y + 60 + Math.floor(r() * 110);
        } else if (r() < 0.3) y += 2 + Math.floor(r() * 4);
        else dx = 1 - dx;
      }
      out.push([end, end + 20, x]);
      return out;
    };
    const walls = [wall(1986, wallL, 1), wall(11, wallR, -1)];

    // The jolts: the whole picture thrown a few pixels for a few frames, then still.
    const HARD = [-7, 4, -2, 1]; // you, landing
    const SOFT = [2, -1]; //        a line of the song, landing on the heap
    const jolt = (f) => {
      let j = HARD[f - LAND] || 0;
      for (const b of bodies) j += SOFT[f - b.lands] || 0;
      return j;
    };

    // ---- drawing --------------------------------------------------------------------------
    const block = (x, y, w, h) => g.fillRect(ox + x * dot, y * dot, w * dot, h * dot);
    const put = (pic, x, y) => {
      if (y > -ROWS && y < H) g.drawImage(pic, ox + x * dot, y * dot);
    };

    // The picture with the screen `cam` down the shaft, thrown by `j`; `f` is the frame, for
    // what has come and what has landed.
    function picture(f, cam, j) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#fff';
      for (const segs of walls) {
        for (const [a, b, x] of segs) {
          const y0 = Math.max(0, a - cam + j);
          const y1 = Math.min(H, b - cam + j);
          if (y1 > y0) block(x, y0, 1, y1 - y0);
        }
      }
      const fy = bottom + floorY - cam + j;
      if (fy < H) block(wallL, fy, wallR - wallL + 1, 2); // the floor, from wall to wall
      const down = bottom - cam + j; // where the bottom's own things are on the screen
      for (const p of found) put(p.pic, p.x, rest(p.row) + down);
      for (const b of bodies) {
        if (f < LAND) {
          if (f >= (b.from || 0)) put(b.pic, b.x, b.y0 - cam + j); // on the way down: passed
        } else put(b.pic, b.x, Math.min(rest(b.row), rest(b.row) - fast * (b.lands - f)) + down); // after you: landing
      }
    }

    let last = null;
    const once = (key, draw) => {
      if (key === last) return;
      last = key;
      draw();
    };

    return {
      length: END * FRAME,
      frame(t) {
        const f = Math.max(0, Math.min(END, Math.floor(t / FRAME + 1e-6)));
        once(`f${f}`, () => picture(f, fallen[Math.max(0, Math.min(FALL, f - DROP))], jolt(f)));
      },
      // Going: the floor is no floor, and you fall on. The heap and the shaft are left above
      // in six frames, the last of them black.
      leave: {
        length: 6 * FRAME,
        frame(t) {
          const n = Math.max(1, Math.min(6, Math.floor(t / FRAME + 1e-6) + 1));
          once(`l${n}`, () => picture(END, bottom + Math.round((H / 22) * ((n * (n + 1)) / 2)), 0));
        },
      },
    };
  },
};
