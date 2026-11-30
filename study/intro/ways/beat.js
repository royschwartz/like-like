// Sung. The song has a meter, so it is brought in time, as if to a slow drum that makes no
// sound: every word lands on its beat, at the size of its loudness. The shouted words fill the
// screen and jolt it, as the game's screen jolts when something is hit; as the voice drops the
// type pulls back, a hard cut at a time, until the last line comes small, into the whole song
// standing still where the game puts it. Then the drum knocks once more, and stops.
//
// The meter is the song's own: two strong beats to a line, eight in all, evenly spaced.
//   a-WAKE! SLEE-per / de-SCEND de-SCEND / FIND each CROWN / SPELL them WELL
// A word lands on its strong beat; "each" and "them" fall half way between two. (Its last
// line began with an "and", half a beat before "spell", until he took it out.)
//
// Nothing here is smooth: a frame is the game's 70 ms, every size is a whole number of the
// type's pixels, and every change is a cut.

const FRAME = 0.07; // seconds: the game's frame
const BEAT = 10; //    frames from one strong beat to the next: 0.7 s, a slow stamp
const HALF = BEAT / 2;
const LEAD = 6; //     frames of black before the first beat: the breath before the song
const KNOCK = 3; //    how far the last knock moves the song, in pixels of the type: the game's jolt

// When each word lands, in frames, and how hard. `card` is the picture it lands in: each card
// replaces the one before it at a cut. `jolt` is how far the screen is thrown when the word is
// a shout, in pixels of the word as it is drawn then: the larger the word, the harder.
//            line word card  frame                 jolt
const SCORE = [
  [0, 0, 'a', LEAD, 1], //                      awake!
  [0, 1, 'a', LEAD + BEAT, 0], //               sleeper
  [1, 0, 'b', LEAD + BEAT * 2, 1], //           descend
  [1, 1, 'b', LEAD + BEAT * 3, 2], //           descend, heavier
  [2, 0, 'c', LEAD + BEAT * 4, 0], //           find
  [2, 1, 'c', LEAD + BEAT * 4 + HALF, 0], //    each
  [2, 2, 'c', LEAD + BEAT * 5, 0], //           crown
  [3, 0, 'd', LEAD + BEAT * 6, 0], //           spell
  [3, 1, 'd', LEAD + BEAT * 6 + HALF, 0], //    them
  [3, 2, 'd', LEAD + BEAT * 7, 0], //           well
];
const LAST = LEAD + BEAT * 8; // the ninth beat: no word comes, only the knock
const END = LAST + 3; //         the knock is over, and it rests

// The game's jolt, a frame each: right and down, left and up, right, then home.
const JOLT = [[1, 1], [-1, -1], [1, 0]];

export default {
  id: 'beat',
  name: 'sung',
  says: 'each word lands on the beat of a slow drum you cannot hear, as large as it is loud: the shouts jolt the screen, and the last line comes small, into the whole song standing still',
  start(kit) {
    const { el, g, w: cw, h: ch } = kit.canvas();
    // The game hides everything on its screen but the page that is up
    // (`#screen[data-screen="event"] > :not(#event)` in style.css), and the stage is one of
    // those things: so the canvas says it is to be seen. It is painted black all over on
    // every draw, so it covers the game's own song by itself.
    el.style.visibility = 'visible';
    // A pixel of the canvas to a pixel of the screen exactly, where the screen's width is not
    // a whole number of them (his phone's is 1081.5): stretched to fit, a column would double.
    el.style.width = `${cw / kit.dpr}px`;
    el.style.height = `${ch / kit.dpr}px`;
    const dot = kit.dot; // a pixel of the type, in device pixels
    const W = Math.floor(cw / dot); // the screen, in pixels of the type
    const ox = Math.floor((cw - W * dot) / 2); // what is left over goes to both sides
    const song = kit.song;
    const wide = (text, opts) => kit.width(text, opts);

    // Where the ink of a string is: its first and last columns and rows (x1 and y1 one past),
    // so a word is centred and lined up by what is seen of it, not by its letters' boxes.
    function box(text, opts) {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = 0;
      let y1 = 0;
      for (const [x, y] of kit.ink(text, opts)) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x + 1);
        y1 = Math.max(y1, y + 1);
      }
      return { x0, y0, x1, y1, w: x1 - x0 };
    }

    // ---- the last card: the whole song, plain, where the game puts its first line ------------
    const px = (css) => Math.round((css * kit.dpr) / dot);
    const blockTop = px(20.7 * kit.u + kit.textSize * 1.71);
    const pitch = px(kit.textSize * 1.42 + 2.5 * kit.u); // from one line's top to the next, as the game spaces the song
    const blockLeft = Math.floor((W - Math.max(...song.map((l) => wide(l.text)))) / 2);

    // Where a word of the song stands in a card: [line, word] -> { x, y, s }, in pixels of the
    // type, s the size of one of its pixels.
    const cards = { a: new Map(), b: new Map(), c: new Map(), d: new Map() };
    const room = {}; // the black left at the sides of each card, so a jolt throws nothing off the screen
    const key = (line, word) => line * 16 + word;
    const put = (card, line, word, x, y, s) => cards[card].set(key(line, word), { x, y, s, text: song[line].words[word] });

    // The song is scored for the song he wrote: four lines of two, two, three and three words.
    // If he changes its shape, it is shown plainly, at once, until this is scored again.
    const scored = song.length === 4 && [2, 2, 3, 3].every((n, i) => song[i].words.length === n);

    song.forEach((line, i) => {
      let x = blockLeft;
      line.words.forEach((word, k) => {
        put('d', i, k, x, blockTop + i * pitch, 1);
        x += wide(word) + 1 + kit.FACE.w; // the letter's gutter, and a space
      });
    });

    if (scored) {
      const EDGE = 6; // the least black left at each side
      const fit = (width, most) => Math.max(1, Math.min(most, Math.floor((W - EDGE * 2) / width)));
      const [shout, whom] = song[0].words;
      const [one, two] = song[1].words;
      const row = song[2].words;

      // Five sizes, loudest first: the shout, the two heavy beats, the one shouted at, the
      // three even beats, and the last line, which is the type's own size. On his phone they
      // are 5, 4, 3, 2 and 1. The heavy beats set the scale: two of them, one a letter to the
      // right of the other, as large as the screen takes.
      const heavy = fit(Math.max(box(one).w, box(two).w) + kit.FACE.w, 99);
      const loud = fit(box(shout).w, heavy + 1);
      const low = Math.max(1, heavy - 1);
      const even = Math.max(1, Math.min(low, Math.max(2, heavy >> 1)));

      // a: the shout, as large as the screen takes, its top where the song's top will be; and
      // the one it is shouted at, smaller, under its end
      {
        const b1 = box(shout);
        const b2 = box(whom);
        const x1 = Math.floor((W - loud * b1.w) / 2) - loud * b1.x0;
        const y1 = blockTop - loud * b1.y0;
        room.a = Math.floor((W - loud * b1.w) / 2);
        put('a', 0, 0, x1, y1, loud);
        put('a', 0, 1, x1 + loud * b1.x1 - low * b2.x1, y1 + loud * b1.y1 + low * 3 - low * b2.y0, low);
      }

      // b: two heavy beats, the second a letter to the right of the first and under it: a step
      let measure; // from the first one's left to the second one's right: the width of the song at its loudest
      {
        const b1 = box(one);
        const b2 = box(two);
        const step = heavy * kit.FACE.w;
        measure = heavy * Math.max(b1.w, b2.w) + step;
        const x = Math.floor((W - measure) / 2);
        const y = blockTop - heavy * b1.y0;
        room.b = x;
        put('b', 1, 0, x - heavy * b1.x0, y, heavy);
        put('b', 1, 1, x + step - heavy * b2.x0, y + heavy * b1.y1 + heavy * 3 - heavy * b2.y0, heavy);
      }

      // c: three even beats on a level, at half the weight, set evenly apart across the same
      // width as the two heavy beats; about where the line will rest, so the cut to the whole
      // song is the same line drawing back among the others
      {
        const boxes = row.map((word) => box(word));
        const s = even;
        const ink = s * boxes.reduce((sum, b) => sum + b.w, 0);
        const most = Math.max(measure, Math.min(W - EDGE * 2, ink + s * 5 * (row.length - 1)));
        const gap = Math.max(0, Math.floor((most - ink) / (row.length - 1)));
        let x = Math.floor((W - (ink + gap * (row.length - 1))) / 2);
        const all = box(row.join(' '));
        const y = blockTop + 2 * pitch + Math.round(kit.FACE.base / 2 - (s * (all.y0 + all.y1)) / 2);
        for (const [k, b] of boxes.entries()) {
          put('c', 2, k, x - s * b.x0, y, s);
          x += s * b.w + gap;
        }
      }
    }

    // ---- drawing ---------------------------------------------------------------------------

    // A word as runs of ink, a row at a time, so a large word is a few hundred boxes.
    const runs = new Map();
    function inked(text) {
      if (runs.has(text)) return runs.get(text);
      const out = [];
      let x = 0;
      for (const ch of text) {
        kit.glyph(ch).forEach((row, y) => {
          for (let c = 0; c < row.length; c++) {
            if (row[c] !== '#') continue;
            let end = c;
            while (end + 1 < row.length && row[end + 1] === '#') end++;
            out.push([x + c, y, end - c + 1]);
            c = end;
          }
        });
        x += kit.FACE.w;
      }
      runs.set(text, out);
      return out;
    }

    let drawn = null;
    function draw(card, shown, jx, jy) {
      const now = `${card}|${shown.join(',')}|${jx},${jy}`;
      if (now === drawn) return;
      drawn = now;
      g.fillStyle = '#000';
      g.fillRect(0, 0, cw, ch);
      if (!card) return;
      g.fillStyle = '#fff';
      for (const k of shown) {
        const at = cards[card].get(k);
        if (!at) continue;
        const size = at.s * dot;
        const x0 = ox + (at.x + jx) * dot;
        const y0 = (at.y + jy) * dot;
        for (const [x, y, n] of inked(at.text)) g.fillRect(x0 + x * size, y0 + y * size, n * size, size);
      }
    }

    const everything = [...cards.d.keys()];

    const sung = SCORE[SCORE.length - 1][3]; // the frame the last word lands on

    return {
      length: scored ? END * FRAME : 0,
      // A press while it is being sung shows the whole song at once. Once every word is there
      // a press goes on, as anywhere in the game: nobody waits for the knock.
      press(t) {
        if (!scored || t >= sung * FRAME) return false;
        kit.skipTo(END * FRAME);
        return true;
      },
      frame(t) {
        const f = Math.floor(t / FRAME + 1e-6);
        if (!scored || f >= END) return draw('d', everything, 0, 0);

        // the card is that of the last word to have landed
        let card = null;
        let hit = null; // the last jolt: [frame, pixels of the type]
        for (const [line, word, c, at, jolt] of SCORE) {
          if (at > f) break;
          card = c;
          if (jolt) hit = [at, Math.max(1, Math.min(jolt * cards[c].get(key(line, word)).s, room[c] - 1))];
        }
        if (f >= LAST) hit = [LAST, KNOCK];

        // what has landed in this card. The last card is the whole song: the lines sung
        // already are there when it comes
        const shown = [];
        for (const [line, word, c, at] of SCORE) {
          if (card === 'd' ? c === 'd' && at > f : c !== card || at > f) continue;
          shown.push(key(line, word));
        }

        const step = hit && JOLT[f - hit[0]];
        draw(card, shown, step ? step[0] * hit[1] : 0, step ? step[1] * hit[1] : 0);
      },
    };
  },
};
