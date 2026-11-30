// THE MACHINE WAKES. The screen is a cathode tube switching on in a dark room, and the song
// is its picture. A tube does not show its picture at once: first a dot, then the dot drawn
// out into a line across the glass, then the line opened into the picture, squat and then
// whole; and the picture will not sit still until the set has caught it, so it rolls. Here
// the song rolls down the screen once, off the bottom and in again at the top ("descend
// descend"), the seam between one picture and the next coming down after it, and is caught.
// At a press the tube switches off the way tubes do: the picture shut to a line, the line
// drawn in to a dot, the dot left a moment in the dark.
//
// Everything lit is his song or plain geometry (a dot, a line), ink or none, in hard frames
// of 70 ms on the type's own pixels. The song is set plain, as a machine would set it: one
// space between words, the lines flush left, the block in the middle of the screen, which is
// the middle of the tube, where a picture opens from and shuts to.

const F = 0.07; //     the game's frame, in seconds
const PITCH = 26; //   rows from one line of the song to the next: 13 of type, 13 of dark
const MIDDLE = 0.5; // where the song's middle sits, down the screen: the tube's own middle
const SEAM = true; //  whether the edge between one picture and the next shows as it rolls

// Switched on: the beats in order, a frame for each entry.
const DARK = 4; //                       frames of nothing: the room before the switch
const DOT = [1, 1, 2, 2, 2, 2]; //       the dot, in pixels of the type across
const DRAW = [1 / 8, 1 / 2, 1]; //       the dot drawn out to a line: how much of the width
const HOLD = 8; //                       frames the line waits
const OPEN = [1, 1, 2, 3, 5, 8, 13]; //  the line opened: how many rows tall a line of type is
// The roll: how far the picture slips down each frame, in hundredths of the screen's height.
// It lets go, falls at a steady pace, and slows as the set gets hold of it.
const ROLL = [3, 6, 9, 10, 10, 10, 10, 9, 8, 7, 5, 4, 2];
const CATCH = [3, -1, 0]; //             caught, with a jolt: rows past its place, then home

// Switched off: the same backwards and quicker, and the dot dying last.
const SHUT = [7, 3, 1]; //               rows tall, as it shuts
const DRAW_IN = [1, 1, 1 / 2, 1 / 8]; // the line, drawn in
const DIE = [2, 2, 2, 1, 1, 0]; //       the dot, then nothing

export default {
  id: 'machine',
  name: 'tube',
  says: 'a tube switches on in the dark: a dot, a line, the line opens into the song, and the song rolls down the screen once before it holds. a press switches it off',
  start(kit) {
    const { el, g, w: cw, h: ch } = kit.canvas();
    // The game hides everything on its screen but an event's page while one is up
    // (style.css: #screen[data-screen="event"] > :not(#event)), and the stage is caught by
    // that. The canvas says it is to be seen, whatever the stage is told.
    el.style.visibility = 'visible';

    const d = kit.dot; //            a pixel of the type, in the canvas's pixels
    const W = Math.floor(cw / d); // the glass, in pixels of the type
    const H = Math.floor(ch / d);
    const ox = Math.floor((cw - W * d) / 2);
    const oy = Math.floor((ch - H * d) / 2);
    const WHOLE = kit.FACE.h; //     a line of type at its full 13 rows

    // The song as rows of ink, a line of type every PITCH rows.
    const BW = Math.max(...kit.song.map((line) => kit.width(line.text)));
    const BH = PITCH * (kit.song.length - 1) + WHOLE;
    const rows = Array.from({ length: BH }, () => new Uint8Array(BW));
    kit.song.forEach((line, i) => {
      for (const [x, y] of kit.ink(line.text)) rows[i * PITCH + y][x] = 1;
    });
    const left = Math.round((W - BW) / 2);
    const mid = Math.round(H * MIDDLE); // the row the tube opens from and shuts to
    const home = mid - (BH - 1) / 2; //    the song's top row, at rest

    // ---- drawing -----------------------------------------------------------------------------

    // A row of ink, each run of it one rectangle.
    function run(bits, x, y) {
      if (y < 0 || y >= H) return;
      for (let a = 0; a < bits.length; a++) {
        if (!bits[a]) continue;
        let b = a;
        while (b < bits.length && bits[b]) b++;
        g.fillRect(ox + (x + a) * d, oy + y * d, (b - a) * d, d);
        a = b;
      }
    }

    // A dot in the middle of the glass, `n` pixels of the type across.
    function dot(n) {
      g.fillRect(ox + (Math.round(W / 2) - Math.ceil(n / 2)) * d, oy + (mid - Math.floor(n / 2)) * d, n * d, n * d);
    }

    // The line: the whole picture in one row, so it is lit from edge to edge whatever the
    // picture is. `part` of the screen's width, from the middle.
    function line(part) {
      const n = Math.round((W * part) / 2) * 2;
      if (part >= 1) g.fillRect(0, oy + (mid - 1) * d, cw, 2 * d);
      else g.fillRect(ox + Math.floor((W - n) / 2) * d, oy + (mid - 1) * d, n * d, 2 * d);
    }

    // The picture: the song with each line of type `tall` rows high, squeezed toward the
    // middle row as a tube squeezes it, and slipped `slip` rows down, what goes off the
    // bottom coming in at the top. Squeezed rows that land together are joined, so no ink is
    // lost: at 1 row tall each line of the song is one broken stroke.
    function picture(tall, slip) {
      const s = tall / WHOLE;
      const top = (((home + slip) % H) + H) % H;
      // The seam, where one picture ends and the next begins. Held, it is off the glass at
      // the top; slipping, it comes down the screen with the picture, a thin line.
      const seam = ((slip % H) + H) % H;
      if (SEAM && tall === WHOLE && seam > 0) g.fillRect(0, oy + seam * d, cw, d);
      for (const place of [top, top - H]) {
        const to = mid + Math.round((place - mid) * s);
        const out = new Map();
        for (let y = 0; y < BH; y++) {
          if (place + y < 0 || place + y >= H) continue; // off the glass: the other copy has it
          const row = to + Math.floor(y * s);
          let bits = out.get(row);
          if (!bits) out.set(row, (bits = new Uint8Array(BW)));
          const from = rows[y];
          for (let x = 0; x < BW; x++) if (from[x]) bits[x] = 1;
        }
        for (const [row, bits] of out) run(bits, left, row);
      }
    }

    // ---- the frames, in order: each is what to draw, and is drawn only when it changes -------

    const shot = (kind, a = 0, b = 0) => ({ kind, a, b, key: `${kind} ${a} ${b}` });

    const coming = [];
    for (let i = 0; i < DARK; i++) coming.push(shot('dark'));
    for (const n of DOT) coming.push(shot('dot', n));
    for (const part of DRAW) coming.push(shot('line', part));
    for (let i = 0; i < HOLD; i++) coming.push(shot('line', 1));
    for (const tall of OPEN) coming.push(shot('picture', tall, 0));
    let slip = 0;
    for (const step of ROLL) coming.push(shot('picture', WHOLE, (slip += Math.round((H * step) / 100))));
    for (const past of CATCH) coming.push(shot('picture', WHOLE, past));

    const going = [];
    for (const tall of SHUT) going.push(shot('picture', tall, 0));
    for (const part of DRAW_IN) going.push(shot('line', part));
    for (const n of DIE) going.push(n ? shot('dot', n) : shot('dark'));

    let last = null;
    function paint(s) {
      if (s.key === last) return;
      last = s.key;
      g.fillStyle = '#000';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#fff';
      if (s.kind === 'dot') dot(s.a);
      else if (s.kind === 'line') line(s.a);
      else if (s.kind === 'picture') picture(s.a, s.b);
    }
    // The frame that is up at t seconds; the last one stays.
    const shotAt = (shots, t) => shots[Math.max(0, Math.min(shots.length - 1, Math.floor(t / F + 1e-6)))];

    return {
      length: (coming.length - 1) * F,
      frame(t) {
        paint(shotAt(coming, t));
      },
      leave: {
        length: going.length * F,
        frame(t) {
          paint(shotAt(going, t));
        },
      },
    };
  },
};
