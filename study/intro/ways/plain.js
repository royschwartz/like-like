// The game today, to compare the others with: plain words in larger type, each line in the
// middle, where the game puts them; a line at a time, each in hard steps from black, with
// the longest wait after the second; a press brings the next line, and when it is all there
// sends it off (config.js has the numbers). It is also a small example of a way.
//
// A way is `export default { id, name, says, start(kit) }`. start builds what it needs inside
// kit.stage and returns { length, frame(t), press?(t), leave?, stop?() }: see play.js.

import { CONFIG } from '../../../src/config.js';

export default {
  id: 'plain',
  name: 'as now',
  says: 'the game today: a line at a time, each fading in in hard steps, with the longest wait after the second. a press brings the next line',
  start(kit) {
    const { gaps, takes, steps, goes } = CONFIG.song;
    const block = document.createElement('div');
    block.style.cssText = `position:absolute;left:0;right:0;top:${20.7 * kit.u + kit.textSize * 1.5}px;text-align:center;white-space:nowrap;line-height:1.42`;
    const lines = kit.song.map((line) => {
      const el = document.createElement('div');
      el.textContent = line.text;
      el.style.cssText = `font-size:1.3em;word-spacing:-.3em;margin-bottom:${2.5 * kit.u}px`;
      block.append(el);
      return el;
    });
    kit.stage.append(block);

    // when each line begins, its own wait after the one before it
    let at = 0;
    const starts = lines.map((el, i) => (at += i ? (gaps[i - 1] ?? gaps[0]) : 0));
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
