// Lids. The screen is the inside of your eyelids, so it is black. Your eyes come open a
// crack, four times, each wider than the last, and fall shut again: a sleeper trying to
// wake. Open, there is light: a hard white band the whole width of the screen, and the song
// is written in it, black, cut off where the lids are. Shut, what the eyes caught of the song
// stays on the dark, white, the way a thing stared at stays when you close your eyes.
//
// So the first opening catches nothing but light, the second the feet of one line and the
// heads of the next, the third two lines, and the last all four. The eyes never open all the
// way (that comes later, in his words: "you open your eyes, momentarily"), and when they shut
// for good the whole song is there, white on black, as the rest of the game is written.
//
// There is no drawing of an eye. The lids are only the edge between the band and the dark,
// and a letter the edge crosses is black on one side of it and white on the other. One bit,
// every step a frame of the game's (70 ms), every edge on the type's own pixels.

const FRAME = 0.07; // the game's frame, in seconds
const PITCH = 23; //   from the top of one line to the top of the next, in pixels of the type
const AT = 0.46; //    where the lids meet, down the screen. the song's middle is there
const WIDEST = 50; //  the most the lids part, each way from the middle, in pixels of the type

// Half the height of the slit, in pixels of the type, a frame at a time. The lids don't
// glide: they jolt from one place to the next and hold, as things in the game do, and the
// places are the song's own (four lines, 23 apart). Its middle is between the second and
// third lines, so 2 is a hairline with nothing in it, 11 reaches the feet of "descend
// descend" and the heads of "find each crown", 22 takes those two lines whole, and 50 takes
// all four. Each opening climbs to where the last one got, catches there, and goes one
// further.
const dark = (n) => Array(n).fill(0);
const held = (a, n) => Array(n).fill(a);
const LIDS = [
  ...dark(8), //                         shut. the game begins in the dark
  1, 1, 2, 2, 1, //                      a crack: light, and nothing in it
  ...dark(7),
  2, 2, 6, 6, ...held(11, 5), 6, 6, //   wider, weakly: the feet and heads of letters
  ...dark(6), //                         and they stay, white, on the dark
  6, 11, 11, ...held(22, 6), //          two lines, long enough to catch
  ...held(14, 3), ...held(22, 3), 11, // the lids sag across them, are forced back, and drop
  ...dark(6),
  11, 22, 22, 38, ...held(WIDEST, 8), // as wide as they will go: the whole song
  22, 0, 0, 22, //                       a blink
  ...held(WIDEST, 6),
  38, 38, ...held(22, 4), 11, 11, 2, 2, // and they sink a place at a time, down to the hairline
  0, //                                  shut, for good: the song on the dark
];

// Going is the coming backwards, a frame each: what is on the lids is lost from the top and
// the bottom in to the middle. All four lines cut short, two lines, feet and heads, nothing.
const GOING = [38, 22, 11, 0];

export default {
  id: 'lids',
  name: 'lids',
  says: 'the screen is your shut eyes: four times they open a crack on the light, wider each time, and what they caught of the song stays on the dark',
  start(kit) {
    const { g, w, h } = kit.canvas();
    const light = getComputedStyle(kit.stage).color; // the game's reading ink

    // The song as a block, its lines in line at the left, in the middle of the screen, in
    // the game's own size and spacing: it is caught at a glance, so it is set to be read at
    // one. A smaller pixel only if the screen is too narrow for the longest line.
    const across = Math.max(...kit.song.map((l) => kit.width(l.text)));
    let dot = kit.dot;
    while (dot > 1 && (across + 8) * dot > w) dot--;
    const left = Math.round((w - across * dot) / 2);
    // Where the lids meet, in device pixels, on the type's grid; never so high that the
    // band at its widest would go under the study's bar.
    const least = Math.ceil((kit.safeTop * kit.dpr) / dot) + WIDEST + 2;
    const mid = Math.max(least, Math.round((h * AT) / dot)) * dot;
    const top = -Math.floor((PITCH * (kit.song.length - 1) + kit.FACE.h) / 2);

    // Every pixel of the song: across from the block's left, and down from where the lids
    // meet (so the rows above the middle are negative).
    const song = [];
    kit.song.forEach((line, i) => {
      for (const [x, y] of kit.ink(line.text)) song.push({ x, y: top + i * PITCH + y });
    });

    // The widest the slit has been by each frame: that much of the song has been seen.
    const seenBy = [];
    LIDS.reduce((most, a, i) => (seenBy[i] = Math.max(most, a)), 0);
    const last = LIDS.length - 1;
    const step = (t, n) => Math.min(n - 1, Math.max(0, Math.floor(t / FRAME + 1e-6)));

    // One picture: the band of light `open` rows above and below the middle; and the song's
    // pixels that have been in the light (within `seen` rows of the middle), black inside the
    // band and white on the lids. Drawn only when it is a different picture from the last.
    let drawn = '';
    function paint(open, seen) {
      const key = `${open}/${seen}`;
      if (key === drawn) return;
      drawn = key;
      const lit = (p) => p.y >= -open && p.y < open;
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      g.fillStyle = light; // it stays white if the canvas can't read the game's ink
      if (open > 0) g.fillRect(0, mid - open * dot, w, 2 * open * dot);
      for (const p of song) {
        if (p.y < -seen || p.y >= seen) continue; // never in the light: not there
        if (!lit(p)) g.fillRect(left + p.x * dot, mid + p.y * dot, dot, dot);
      }
      g.fillStyle = '#000';
      for (const p of song) {
        if (lit(p)) g.fillRect(left + p.x * dot, mid + p.y * dot, dot, dot);
      }
    }

    return {
      length: last * FRAME, // when the lids shut for good
      frame(t) {
        const i = step(t, LIDS.length);
        paint(LIDS[i], seenBy[i]);
      },
      leave: {
        length: GOING.length * FRAME,
        frame(t) {
          paint(0, GOING[step(t, GOING.length)]);
        },
      },
    };
  },
};
