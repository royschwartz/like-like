// The waking, a screen at a time ("all these breaks are different screens", November 29): its
// screens in order, each a list in TEXT.waking. A screen with no choices goes on to the next at a
// press anywhere ("if there are no options clicking anywhere brings you to the next screen");
// after the last you are beside the bed. The first is his song, a line to a paragraph, standing
// where it stood under its notes ("can you remove the notes but keep the lines where they are
// vertically", November 29: `lowered`); it comes a line at a time (November 30: `song`). How it
// comes, and when each line does, is the screen's business (render.js, by CONFIG.waking.song).
// After the song, the title (December 2: "for the blank black screen it should say in big letters
// LIKE LIKE").
//
// Waking at the top: rise, or sleep a little longer and dream; in the dream, escape, fight back
// or accept the finger, which all go on the same ("no matter what the choice is it follows this
// way"), but that trying to escape is told "so you can't escape" (November 30). Rising from your
// bed is a screen of its own, the body heavy, with "> rise!" and still "> sleep a little longer"
// (December 5); the last, awake, has "> rise!" alone. No way back.

import { TEXT } from '../../text.js';
import { definePage, defineRun, on } from '../../core/hooks.js';
import { say } from '../../core/log.js';
import { prose, sung, paragraphs } from '../../core/pages.js';

const WAKING = ['lines', 'title', 'stir', 'voice', 'open', 'dream', 'figure', 'awake'];

// The title's lines, each as it looks: the name big, the version smaller a space below, the
// instructions below that, "instructions:" and then the line (December 2), close together.
const TITLE_LOOKS = ['name', 'version', 'instructions', 'instructions'];
const TITLE_PARAGRAPHS = [[0], [1], [2, 3]];

export function wakingPage(page, tried) {
  const w = TEXT.waking;
  // the figure, when you tried to escape or fought back: "so you can't escape"; its other
  // paragraphs as they are
  const cant = tried === 'escape' || tried === 'fight';
  const lines = page === 'figure' && cant ? [w.escaped, ...w.figure.slice(1)] : w[page];
  const song = page === 'lines';
  return {
    id: 'waking',
    page,
    passages: song ? lines.map((line) => [sung(line)])
      : page === 'title' ? TITLE_PARAGRAPHS.map((p) => p.map((i) => ({ ...prose(lines[i]), look: TITLE_LOOKS[i] })))
      : paragraphs(lines),
    lowered: song,
    song,
    // the screen after the song fades in, slower, but for its first words, "you stir"
    fades: page === 'stir',
    fast: page === 'stir' ? lines[0].split(',')[0] : null,
    now: 0,
    cursor: 0,
  };
}

// On to the next screen. After its last, awake, beside the bed; no turn passes. `tried`: the
// choice that brought it, where the next screen reads differently for it.
function turnPage(g, tried) {
  const at = WAKING.indexOf(g.event.page);
  const next = at < 0 ? null : WAKING[at + 1];
  g.event = next ? wakingPage(next, tried) : null;
}

definePage('waking', {
  back: false,
  next: (g) => turnPage(g),
  options: (g, e) => {
    const w = TEXT.waking;
    const up = { label: w.riseUp, kind: 'action', run: 'rise' };
    const sleep = { label: w.sleep, kind: 'action', run: 'sleepLonger' };
    if (e.page === 'open') return [{ label: w.rise, kind: 'action', run: 'heavy' }, sleep];
    if (e.page === 'heavy') return [up, sleep];
    if (e.page === 'awake') return [up];
    if (e.page === 'dream') return ['escape', 'fight', 'accept'].map((key) => ({ label: w[key], kind: 'action', run: 'turnPage', arg: key }));
    return [];
  },
});

// rising from your bed: the body heavy, a screen of its own (December 5)
defineRun('heavy', (g) => {
  g.event = wakingPage('heavy');
});
// back into the dream, from your eyes opening or from the heavy body
defineRun('sleepLonger', (g) => {
  g.event = wakingPage('dream');
});
// up, beside the bed; no turn passes. The log's first line: "you stumble out of bed" (December 5)
defineRun('rise', (g) => {
  g.event = null;
  say(g, TEXT.waking.stumble, 'story');
});
defineRun('turnPage', (g, e, o) => turnPage(g, o.arg));

// A game that begins in bed begins on the song.
on('newGame', (g) => {
  if (g.opening && g.depth === 0) g.event = wakingPage(WAKING[0]);
});
