// By your hand. The song is the sleeper: its four lines lie flat on the black, each letter
// pressed down onto its own baseline, and they breathe. A press shakes the next line awake:
// the screen jolts, as it does in the game when something is struck, the line stands up into
// its letters, and the ones still asleep stir and settle. So the player wakes the song, and
// the song, woken, tells the player to.
//
// Left alone it is never stuck. Every breath is the start of getting up: the lines swell a row
// or two, enough to half read them, and sink back. But at the end of each breath the first
// line still asleep keeps going and gets up by itself, slower than a press would bring it.
// With no presses the four are up in a little over seven seconds. A press starts the
// breathing over from the hand, so a press never makes the rest come later than it would have:
// the next line gets up a breath after it, unless it is pressed first.
//
// One bit, hard frames of 70 ms, and every pixel on the type's own grid. Nothing is drawn but
// his letters, flat or whole or between.

const F = 0.07; // the game's frame, in seconds

// How far up a line is: 0 lies flat (one row), 1 stands (the letters whole).
// A breath, a frame to a number: it sinks, rests, swells, and holds. The next breath begins
// where this one ends, so a line that gets up by itself gets up out of a held breath.
const BREATH = [
  ...Array(3).fill(0.12), //  sinking back
  ...Array(8).fill(0), //     at rest
  ...Array(5).fill(0.12), //  swelling
  ...Array(11).fill(0.22), // held
];
const N = BREATH.length; // 27 frames: a breath is 1.89 seconds
const OPEN = 7; //  the game begins this far into a breath: at rest, four frames before it swells
const RISE = [0.4, 0.6, 0.8, 1]; // getting up by itself, a frame each, out of the held breath
const STRUCK = [0.55, 0.85, 1]; //  shaken awake: quicker, and from wherever it was
const JOLT = [[1, 1], [-1, -1]]; // the screen, a frame each, then home (the game's own jolt)
const STIR = 0.22; //  the lines still asleep, while the screen jolts
const PITCH = 21; //   from one line to the next, in pixels of the type
const DOWN = [0.6, 0.22, 0]; // going: the song lies back down, a frame each, then the black

const frames = (seconds) => Math.floor(seconds / F + 1e-6);
const step = (list, since) => list[Math.min(list.length - 1, frames(since))];

export default {
  id: 'hand',
  name: 'wake it',
  says: 'the song lies flat, asleep and breathing; each press shakes a line awake, and left alone it gets up by itself',
  start(kit) {
    const { g, w: W, h: H } = kit.canvas();
    const lines = kit.song.map((l) => ({ ink: kit.ink(l.text), wide: kit.width(l.text) }));
    const wide = Math.max(...lines.map((l) => l.wide));
    const BASE = kit.FACE.base - 1; // the row that stands on the baseline: where a flat letter lies

    // A pixel of the type, in device pixels. The words are set plain, letter beside letter, and
    // half as large again as the game's reading size where the screen has the room: lying down
    // and getting up is a matter of nine rows, and they should be seen.
    const d = Math.max(kit.dot, Math.min(Math.round(kit.dot * 1.5), Math.floor((W * 0.86) / wide)));

    // Where the game puts the song: a block in the middle, its lines in line at the left,
    // beginning as far down the screen as the game's does.
    const x0 = Math.round((W - wide * d) / 2 / d) * d;
    const y0 = Math.round(((20.7 * kit.u + kit.textSize * 1.9) * kit.dpr) / d) * d;
    const pitch = PITCH * d;
    const jolt = Math.max(2, Math.round((kit.u * kit.dpr) / d)) * d; // the game's: a hundredth of the width

    const presses = []; // when each press that woke a line came

    // When each line gets up: `self` the end of the breath it would get up out of by itself,
    // `hand` the press that woke it, if one did, `up` when it stands. And `begun`: the presses
    // the breathing starts over from. Worked out again from the presses each time, so the same
    // presses always give the same picture.
    //
    // By itself: a line at the end of each breath. A press starts the breathing over, unless
    // the line was getting up already, or about to: then it only hurries that line, and the
    // breath goes on. Either way the lines after it never come later for the press.
    function plan() {
      const wakes = [];
      const begun = [];
      let due = (N - OPEN) * F;
      let k = 0;
      for (let i = 0; i < lines.length; i++) {
        const up = due + (RISE.length - 1) * F;
        if (k < presses.length && presses[k] < up) {
          const hand = presses[k++];
          wakes.push({ self: due, hand, up: hand });
          if (hand < due - JOLT.length * F) {
            begun.push(hand);
            due = hand + (JOLT.length + N) * F;
          } else due += N * F;
        } else {
          wakes.push({ self: due, hand: null, up });
          due += N * F;
        }
      }
      return { wakes, begun };
    }

    const latest = (list, t) => list.reduce((found, p) => (p <= t ? p : found), null);

    // A line still asleep: stirred while the screen jolts, and breathing otherwise.
    function asleep(begun, t) {
      const struck = latest(presses, t);
      if (struck != null && frames(t - struck) < JOLT.length) return STIR;
      const from = latest(begun, t);
      return BREATH[(from == null ? frames(t) + OPEN : frames(t - from) - JOLT.length) % N];
    }

    function height(wake, begun, t) {
      const self = t >= wake.self ? step(RISE, t - wake.self) : 0;
      if (wake.hand != null && t >= wake.hand) return Math.max(self, step(STRUCK, t - wake.hand));
      return t >= wake.self ? self : asleep(begun, t);
    }

    // A line at height f: every pixel of ink brought toward the baseline row, so at 0 a
    // letter is the row of its own columns, and at 1 itself.
    function drawLine(line, x, y, f) {
      for (const [px, py] of line.ink) g.fillRect(x + px * d, y + (BASE + Math.round((py - BASE) * f)) * d, d, d);
    }

    // Only when the picture changes, a few times a second at most, and only the band of the
    // screen the song can be in.
    const top = Math.max(0, y0 - jolt);
    const tall = Math.min(H, y0 + (lines.length - 1) * pitch + kit.FACE.h * d + jolt) - top;
    let last = '';
    function paint(heights, jx, jy) {
      const key = `${heights.join()} ${jx} ${jy}`;
      if (key === last) return;
      last = key;
      g.fillStyle = '#000';
      g.fillRect(0, top, W, tall);
      g.fillStyle = '#fff';
      heights.forEach((f, i) => {
        if (f != null) drawLine(lines[i], x0 + jx * jolt, y0 + i * pitch + jy * jolt, f);
      });
    }

    return {
      length: plan().wakes[lines.length - 1].up,
      frame(t) {
        const { wakes, begun } = plan();
        const struck = latest(presses, t);
        const [jx, jy] = struck != null && frames(t - struck) < JOLT.length ? step(JOLT, t - struck) : [0, 0];
        paint(wakes.map((wk) => height(wk, begun, t)), jx, jy);
      },
      // A press wakes the first line that is not yet up. When all four are, it goes on.
      press(t) {
        if (plan().wakes.every((wk) => t >= wk.up)) return false;
        presses.push(t);
        return true;
      },
      leave: {
        length: (DOWN.length + 1) * F,
        frame(t) {
          const k = frames(t);
          paint(lines.map(() => (k < DOWN.length ? DOWN[k] : null)), 0, 0);
        },
      },
    };
  },
};
