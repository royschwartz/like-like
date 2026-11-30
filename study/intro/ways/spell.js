// Spelled. The song's last line is "and spell them well", so the song is spelled to you, not
// shown: one letter at a time, each as big as the phone. A letter of the face is 7 pixels
// across and 13 down, very nearly a phone's own shape, so the phone is made one letter of the
// type, each of its pixels a slab some 57 across. At that size a letter stops being a letter:
// drawn by its edge alone, with the pen the small letters have, it is a sign, or the plan of
// a room. The signs come at a steady beat, a rest between words and a longer one between
// lines, as an incantation is said.
//
// What is read is under them. The face keeps its last three rows for the tails of letters,
// and the song has almost none (only p), so the strip under the line the signs stand on is
// empty: the song collects there at reading size, a letter for every sign, as a caption
// does. A word still being spelled has its letters apart, as he typed the song; when its last
// letter has come the word closes up, in the rest before the next. Spelled, it is a word.
//
// At rest the signs are gone and the four lines are there, plain, under the dark they left.
//
// Why the edge and not the slabs filled in: filled, a sign is a quarter of the screen white,
// and with a new one every beat a slab in six goes on and off more than three times a second,
// which is past what is safe to flash at anyone. The edge is a fortieth of the screen.

const BEAT = 0.105; // seconds a sign stands: a frame and a half of the game's
const LEAD = 2; //     beats of dark before the first sign, so the eye is there for it
const WORD = 1; //     beats of rest between two words: the word closes up in it
const LINE = 3; //     beats of rest between two lines
const AGAIN = 0.5; //  of a beat, dark between a letter and the same letter after it (e e, l l)
const PEN = 2; //      pixels of the type the signs are drawn with: the width of a small letter's stem
const APART = 5; //    columns between the letters of a word still being spelled (as the game sets his spaces)
const PITCH = 26; //   rows of the type from one line of the song to the next, where there is room
const ROOM = 8; //     rows of the type to keep clear over and under the song, on a short screen
const PLATE = 4; //    rows of the type kept dark round the song, where a sign's tail runs behind it
const FOOT = 4; //     rows of the type between the lowest a sign reaches and the screen's end

export default {
  id: 'spell',
  name: 'spelled',
  says: 'each letter of the song fills the phone in turn, drawn by its edge, and what it spells collects small under it',
  start(kit) {
    // the game hides everything on its screen but an event while one is up, the study's stage
    // with it (style.css, "everything else is gone while it is up"): show the stage
    kit.stage.style.visibility = 'visible';
    const { g, w: cw, h: ch, dpr } = kit.canvas();
    const { FACE, song, dot } = kit;

    // ---- when each sign comes: one a beat, a rest between words, a longer one between lines
    const signs = []; // { i, at (beats), ch, line, word, n: letters of the word so far, last, again: the next is the same }
    let at = LEAD;
    song.forEach((line, li) => {
      line.words.forEach((word, wi) => {
        [...word].forEach((c, n, all) => {
          signs.push({ i: signs.length, at, ch: c, line: li, word: wi, n: n + 1, last: n === all.length - 1, again: all[n + 1] === c });
          at += 1;
        });
        if (wi < line.words.length - 1) at += WORD;
      });
      if (li < song.length - 1) at += LINE;
    });
    const beats = at;

    // ---- the phone as one letter of the type: 7 slabs across and 13 down, under the study's bar
    const top = Math.round(kit.safeTop * dpr);
    const tall = ch - top - FOOT * dot;
    const slab = Math.max(1, Math.floor(Math.min(cw / FACE.ink, tall / FACE.h)));
    const gx = Math.floor((cw - slab * FACE.ink) / 2);
    const gy = top + Math.floor((tall - slab * FACE.h) / 2);
    const under = gy + FACE.base * slab; // the line the signs stand on
    const pen = PEN * dot;

    // ---- the song under that line: a block in the middle, its lines in line at the left
    const strip = Math.floor((ch - under) / dot); // rows of the type under the line
    const pitch = Math.max(FACE.h + 3, Math.min(PITCH, Math.floor((strip - FACE.h - 2 * ROOM) / (song.length - 1))));
    const wide = Math.max(...song.map((l) => kit.width(l.text)));
    const sx = Math.round((cw - wide * dot) / 2);
    const sy = Math.round(under + (ch - under - ((song.length - 1) * pitch + FACE.h) * dot) / 2);

    // A sign: the letter's edge. A line runs inside every side of a slab that has no slab past
    // it, so the whole sign stays within the letter's own cell.
    function sign(c) {
      const rows = kit.glyph(c);
      const lit = (k, r) => r >= 0 && r < FACE.h && k >= 0 && k < FACE.ink && rows[r][k] === '#';
      const far = slab - pen;
      g.fillStyle = '#fff';
      for (let r = 0; r < FACE.h; r++) {
        for (let k = 0; k < FACE.ink; k++) {
          if (!lit(k, r)) continue;
          const x = gx + k * slab;
          const y = gy + r * slab;
          const up = lit(k, r - 1);
          const down = lit(k, r + 1);
          const left = lit(k - 1, r);
          const right = lit(k + 1, r);
          if (!up) g.fillRect(x, y, slab, pen);
          if (!down) g.fillRect(x, y + far, slab, pen);
          if (!left) g.fillRect(x, y, pen, slab);
          if (!right) g.fillRect(x + far, y, pen, slab);
          // the inside of a corner, where two slabs meet round an empty one
          if (up && left && !lit(k - 1, r - 1)) g.fillRect(x, y, pen, pen);
          if (up && right && !lit(k + 1, r - 1)) g.fillRect(x + far, y, pen, pen);
          if (down && left && !lit(k - 1, r + 1)) g.fillRect(x, y + far, pen, pen);
          if (down && right && !lit(k + 1, r + 1)) g.fillRect(x + far, y + far, pen, pen);
        }
      }
    }

    // The song as far as it has been spelled, `upto` the last sign to have come. Each line is
    // [its words closed up, the letters of the word still being spelled].
    function spelled(upto, closed) {
      const lines = [];
      for (let li = 0; upto && li <= upto.line; li++) {
        const words = song[li].words;
        if (li < upto.line) lines.push([song[li].text, '']);
        else lines.push([words.slice(0, upto.word + (closed ? 1 : 0)).join(' '), closed ? '' : words[upto.word].slice(0, upto.n)]);
      }
      return lines;
    }

    function caption(lines) {
      if (!lines.length) return;
      const space = FACE.w + 1; // from the end of a word's ink to the next word
      // The one tail in the song (p) runs down where the words are: the words stand in front
      // of it, on a plate of dark a little larger than they are.
      const across = Math.max(...lines.map(([done, open]) => (done ? kit.width(done) : 0) + (done && open ? space : 0) + (open ? kit.width(open, { gap: APART }) : 0)));
      const down = (lines.length - 1) * pitch + FACE.h;
      const py = Math.max(under, sy - PLATE * dot);
      g.fillStyle = '#000';
      g.fillRect(sx - PLATE * dot, py, (across + 2 * PLATE) * dot, sy + (down + PLATE) * dot - py);
      lines.forEach(([done, open], li) => {
        const y = sy + li * pitch * dot;
        let x = sx;
        if (done) x += kit.drawText(g, done, x, y, dot) + (open ? space * dot : 0);
        if (open) kit.drawText(g, open, x, y, dot, { gap: APART });
      });
    }

    let drawn = null;

    return {
      length: beats * BEAT,
      frame(t) {
        const b = Math.max(0, t) / BEAT + 1e-6; // a hair past, so a beat begins on its own time
        let upto = null; // the last sign to have come
        let now = null; //  the sign standing
        if (b >= beats) upto = signs[signs.length - 1];
        else {
          for (const s of signs) {
            if (s.at > b) break;
            upto = s;
          }
          if (upto && b < upto.at + 1 - (upto.again ? AGAIN : 0)) now = upto;
        }
        // a word closes up when its last letter's beat is over
        const closed = !!upto && upto.last && b >= upto.at + 1;
        const key = `${now ? now.i : '-'} ${upto ? upto.i : '-'} ${closed}`;
        if (key === drawn) return;
        drawn = key;
        g.fillStyle = '#000';
        g.fillRect(0, 0, cw, ch);
        if (now) sign(now.ch);
        caption(spelled(upto, closed));
      },
    };
  },
};
