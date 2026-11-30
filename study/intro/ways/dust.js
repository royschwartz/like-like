// Dust. The song has fallen: every pixel of its letters lies in a low heap on the floor of the
// screen, each under the place it fell from. Then the fall runs backwards. Grains leave the
// heap from the top and fall upward, fast at first and slowing as they come to their places,
// and the words fill in from the dark a grain at a time, the first line first, until the
// floor is bare. Nothing is added and nothing is left over: the heap is the song. The first
// thing it makes is his "!", from one thin thread of grains. A press when it rests lets it
// all go, and it falls back into the same heap, grain for grain.
//
// One bit, in the game's 70 ms frames, a grain a pixel of the type, every step on the type's
// own grid. A grain only ever moves in its own column, but for a pixel or two of rolling where
// it lies. The words are set as the game sets every other word, without his spaced letters:
// close letters make a heap with a shape, and words that can be read while half their grains
// are still in the air.

const FRAME = 0.07; // the game's frame, in seconds

// The timing, in frames.
const HOLD = 7; //                  the heap lies still before the first grain leaves
const FLIGHT = 14; //               a grain's fall to the top line, played backwards
const FIRST = 6; //                 the "!" comes alone, over this long
const ALONE = 5; //                 and stands alone this long before the next grain is home
const WINDOW = [15, 13, 13, 17]; // how long each line takes to fill (a fifth line would take the last)
const OVERLAP = 2; //               a line begins this long before the one above is whole
const LEAN = 0.35; //               how far a line fills from its left: 0 all at once, 1 in order
const REPOSE = 1; //                sand: a grain rolls off any step
const CLING = 0.35; //              but this share of the grains cling, and only roll off a step of 3
const CLEAR = 30; //                rows over the floor: nearer than this, a grain is in the heap
const DROP = 6; //                  the fall when it goes: frames from the top line to the floor
const DROP_SPAN = 5; //             and the frames between the first grain landing and the last
const DROP_REST = 1; //             the heap lies still again before the next screen

export default {
  id: 'dust',
  name: 'dust',
  says: 'the song lies fallen in a heap of dust at the foot of the screen and falls upward into its words, and a press lets it drop',
  start(kit) {
    const { el, g, w: cw, h: ch } = kit.canvas();
    // The game hides everything on its screen but the page it is showing, the study's stage
    // with it; so the canvas shows itself, and is its own black.
    el.style.visibility = 'visible';
    el.style.background = '#000';
    const dot = kit.dot;
    const W = Math.floor(cw / dot); // the screen in pixels of the type
    const H = Math.floor(ch / dot);
    const ox = Math.floor((cw - W * dot) / 2);
    const oy = ch - H * dot; // the bottom row is the bottom edge: the floor
    const floor = H - 1;
    const inkColor = getComputedStyle(kit.stage).color || '#fff';
    const random = kit.rand(1128);

    // The song where the game puts it: a block in the middle, its lines in line at the left.
    const toType = kit.dpr / dot; // CSS pixels to pixels of the type
    const lines = kit.song.map((line) => line.text);
    const widths = lines.map((text) => kit.width(text));
    const left = Math.round((W - Math.max(...widths)) / 2);
    const top = Math.round((20.7 * kit.u + 1.72 * kit.textSize) * toType);
    const pitch = Math.round((1.42 * kit.textSize + 2.5 * kit.u) * toType);

    // How far a grain is under its place, k frames before it comes to rest: a fall from rest,
    // seen backwards. The same law, steeper, when the song lets go. Each grain is a part of a
    // frame out of step with the rest (`lag`), or the grains of a line would rise in ranks,
    // every rank a ghost of the line.
    const fall = (frames) => {
      const pull = (2 * (floor - top)) / (frames * frames);
      return (k, lag) => Math.round((pull * (k - lag) * (k - lag)) / 2);
    };
    const rise = fall(FLIGHT);
    const drop = fall(DROP);
    // The frames a grain is in the air on its way to row y.
    const air = (under, y, lag) => {
      let k = 0;
      while (y + under(k + 1, lag) < floor - CLEAR) k += 1;
      return k;
    };

    // Every grain: where it belongs, and the frame it gets there. Lines fill in order; in a
    // line the grains come in no order but a lean to the left, so words are read as they
    // come. The last grains come few at a time. The first of all are the grains of the "!"
    // he likes: they rise alone, a thread three pixels wide, and it stands by itself in the
    // dark before the words fill in round it.
    const grains = [];
    let begin = HOLD + FLIGHT;
    lines.forEach((text, i) => {
      const span = WINDOW[Math.min(i, WINDOW.length - 1)];
      const bang = i === 0 ? text.indexOf('!') : -1;
      if (bang >= 0) begin += FIRST + ALONE;
      for (const [x, y] of kit.ink(text)) {
        const v = (1 - LEAN) * random() + LEAN * (x / widths[i]);
        const s = i === lines.length - 1 ? 1 - (1 - v) ** 0.6 : v;
        const alone = bang >= 0 && Math.floor(x / kit.FACE.w) === bang;
        const home = alone ? begin - ALONE - 1 - Math.floor(random() * FIRST) : begin + Math.min(span - 1, Math.floor(s * span));
        const ty = top + i * pitch + y;
        const lag = random();
        const up = air(rise, ty, lag);
        grains.push({ x: left + x, y: ty, home, lag, up, leaves: home - up, tie: random(), hx: 0, hy: 0, lets: 0, down: 0 });
      }
      begin += span - OVERLAP;
    });
    const whole = Math.max(...grains.map((grain) => grain.home)); // the frame the last grain is home

    // The heap. It is what the fall would leave, so it is built as the fall would build it:
    // the last grain to leave is the first to have landed. Each lands in its own column and
    // stays, unless it stands on a step REPOSE high, and then it rolls off it. Taking grains
    // away in the order they leave then always leaves a heap that could stand.
    const order = [...grains].sort((a, b) => b.leaves - a.leaves || a.tie - b.tie);
    const high = new Int16Array(W);
    for (const grain of order) {
      let c = grain.x;
      const step = random() < CLING ? 3 : REPOSE;
      for (;;) {
        const l = c > 0 && high[c] - high[c - 1] >= step;
        const r = c < W - 1 && high[c] - high[c + 1] >= step;
        if (!l && !r) break;
        c += l && r ? (random() < 0.5 ? -1 : 1) : l ? -1 : 1;
      }
      grain.hx = c;
      grain.hy = floor - high[c];
      high[c] += 1;
    }

    // Letting go: the same fall forwards, and fast. The grains land in the order the heap was
    // built in, so it is the same heap, grain for grain; the bottom line goes first, and the
    // thread of the "!" comes down last.
    const first = order[0].leaves;
    const last = order[order.length - 1].leaves;
    for (const grain of grains) {
      grain.down = air(drop, grain.y, grain.lag);
      const lands = grain.down + Math.round(((first - grain.leaves) / Math.max(1, first - last)) * DROP_SPAN);
      grain.lets = lands - grain.down;
    }
    const early = Math.min(...grains.map((grain) => grain.lets));
    for (const grain of grains) grain.lets -= early; // the first lets go at the press
    const landed = Math.max(...grains.map((grain) => grain.lets + grain.down)) + 1;

    // The picture: every grain a square of the type's pixel. Drawn only when it changes.
    let shown = null;
    const paint = (key, place) => {
      if (key === shown) return;
      shown = key;
      g.clearRect(0, 0, cw, ch);
      g.fillStyle = inkColor;
      g.beginPath();
      for (const grain of grains) {
        const [x, y] = place(grain);
        g.rect(ox + x * dot, oy + y * dot, dot, dot);
      }
      g.fill();
    };
    const frameOf = (t) => Math.max(0, Math.floor(t / FRAME + 1e-6));

    return {
      length: whole * FRAME,
      frame(t) {
        const f = Math.min(frameOf(t), whole);
        paint(`up${f}`, (grain) => {
          const k = grain.home - f; // frames until it is home
          if (k <= 0) return [grain.x, grain.y];
          if (k <= grain.up) return [grain.x, grain.y + rise(k, grain.lag)];
          return [grain.hx, grain.hy];
        });
      },
      leave: {
        length: (landed + DROP_REST) * FRAME,
        frame(t) {
          const f = Math.min(frameOf(t), landed);
          paint(`down${f}`, (grain) => {
            const k = f - grain.lets + 1; // frames since it let go
            if (k <= 0) return [grain.x, grain.y];
            if (k <= grain.down) return [grain.x, grain.y + drop(k, grain.lag)];
            return [grain.hx, grain.hy];
          });
        },
      },
    };
  },
};
