// The game today, to compare the others with: plain words in larger type, each line in the
// middle, where the game puts them, a music note before it; a line at a time, each in hard steps from black, with a
// bar's rest after the second; a press brings the next line, and when it is all there sends
// it off (config.js has the numbers). It is also a small example of a way.
//
// A way is `export default { id, name, says, start(kit) }`. start builds what it needs inside
// kit.stage and returns { length, frame(t), press?(t), leave?, stop?() }: see play.js.

import { CONFIG } from '../../../src/config.js';
import { noteMark } from '../../../esoteric/note.js';
import { pixelMask } from '../../../esoteric/pixels.js';

export default {
  id: 'plain',
  name: 'as now',
  says: 'the game today: a music note and a line at a time, each fading in in hard steps, with a rest after the second. a press brings the next line',
  start(kit) {
    const { bar, takes, steps, rest, goes } = CONFIG.song;
    const block = document.createElement('div');
    block.style.cssText = `position:absolute;left:0;right:0;top:${20.7 * kit.u + kit.textSize * 1.5}px;text-align:center;white-space:nowrap;line-height:1.42`;
    // the game's note, ten of the type's pixels square, at the screen's own pixels
    const note = pixelMask(noteMark, Math.round(kit.textSize * 1.3 * 0.75 * kit.dpr));
    const lines = kit.song.map((line) => {
      const el = document.createElement('div');
      el.textContent = line.text;
      el.style.cssText = `font-size:1.3em;word-spacing:-.3em;margin-bottom:${2.5 * kit.u}px`;
      const mark = document.createElement('span');
      mark.style.cssText = `display:inline-block;width:.75em;height:.75em;margin-right:-.15em;background:currentColor;-webkit-mask:${note} center / 100% 100% no-repeat;mask:${note} center / 100% 100% no-repeat;image-rendering:pixelated`;
      el.prepend(mark, ' ');
      block.append(el);
      return el;
    });
    kit.stage.append(block);

    // when each line begins, a bar apart, with a bar of no line after `rest` of them
    let at = 0;
    const starts = lines.map((el, i) => {
      if (i && i === rest) at += bar;
      const start = at;
      at += bar;
      return start;
    });
    const end = starts[starts.length - 1] + takes;
    // a line, `p` of the way there: one of the steps
    const show = (el, p) => {
      const k = p >= 1 ? steps : p < 0 ? 0 : Math.floor(p * steps);
      el.style.visibility = k ? '' : 'hidden';
      el.style.opacity = k && k < steps ? String(k / steps) : '';
    };
    let skipped = 0; // seconds the presses have moved the clock on

    return {
      length: end, // seconds until it is all there, with no presses
      frame(t) {
        const now = t + skipped;
        lines.forEach((el, i) => show(el, now >= end ? 1 : (now - starts[i]) / takes));
      },
      // a press: on to where the next line begins; with every line begun, to the end; and
      // when it is all there, on to the next screen
      press(t) {
        const now = t + skipped;
        if (now >= end - 0.001) return false;
        const next = starts.find((start) => start > now + 0.001);
        skipped += (next ?? end) - now;
        return true;
      },
      leave: {
        length: goes,
        frame(t) {
          for (const el of lines) show(el, 1 - t / goes);
        },
      },
    };
  },
};
