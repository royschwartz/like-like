// The song study: the screen the game begins on, drawn by the game's own code, with its song
// taken out and the study's put in its place (song.js), spaced and timed the panel's way.
// A press when the song is all there sends it off, and the game's next screen comes, drawn by
// the game; a press there brings the song back. A press while it is coming brings its next
// line (or, by the panel, all of it). The panel's "as now" is the game as it is; nothing here
// changes the game. Every word is his, from text.js.

import { newGame, act, view } from '../../src/game.js';
import { createRenderer } from '../../src/render.js';
import { paintEsoteric } from '../../esoteric/edition.js';
import { moreMark } from '../../esoteric/more.js';
import { createStairs } from '../../esoteric/stairs.js';
import { pixelMask } from '../../esoteric/pixels.js';
import { noteMark } from '../../esoteric/note.js';
import { createSong } from './song.js';
import { createPanel } from './panel.js';

const make = () => newGame({ seed: 7, look: 'dark', edition: 'esoteric', opening: true });

if (document.fonts) await document.fonts.load('1em "Crooked Hand"').catch(() => {});
let game = make();
const first = view(game);
const size = first.room.size ?? Math.sqrt(first.cells.length);
const screen = document.getElementById('screen');
const renderer = createRenderer(document, { cellPainter: paintEsoteric, moreMark, noteMark, size, stairs: createStairs, pixels: pixelMask });
const song = createSong(screen);

let at = null; // 'song', or 'next': the game's second screen

const panel = createPanel({
  screen,
  // its spacing changed: there at once, to be looked at. how it comes changed: it comes again.
  onChange(what) {
    if (at !== 'song' || what === 'come') return showSong(true);
    read(song.place(panel.settings));
  },
  onAgain: () => showSong(true),
});

const n = (v) => (Math.abs(v) < 0.05 ? '0' : v.toFixed(Math.abs(v) < 10 ? 1 : 0));
const s1 = (v) => `${Number(v.toFixed(2))} s`;

// What the panel says about the song as it stands.
function read(m) {
  const s = panel.settings;
  const out = [];
  const g = m.gaps.map((t) => `${Number(t.g.toFixed(1))}/${Number(t.w.toFixed(1))}`);
  const same = g.every((v) => v === g[0]);
  out.push(`a pixel of the type is ${m.fpPx.toFixed(2)} of the screen's. letters/words apart: ${same ? g[0] : g.join(', ')}`);
  const spare = Math.min(m.left - m.page.left, m.page.right - m.right);
  out.push(
    `widest line ${Math.round(m.widest)} px of the page's ${Math.round(m.page.width)}: ` +
      (spare >= 0 ? `fits, ${Math.round(m.left)} from the left and ${Math.round(m.width - m.right)} from the right` : `${Math.round(-spare)} px too wide`),
  );
  out.push(`from ${Math.round(m.top)} to ${Math.round(m.bottom)} px down, of ${Math.round(m.height)}`);
  out.push({ none: 'no music notes', before: 'a music note before each line', 'both ends': 'a music note at each end of a line, two at the end of the song', 'before, end': 'a music note before each line, and one at the end of the song' }[s.notes]);
  const t = song.timeline(s);
  out.push(`${t.there > 0 ? `all there after ${s1(t.there)}` : 'all there at once'}; ${t.gone > 0 ? `gone ${s1(t.gone)} after a press` : 'gone at a press'}`);
  if (s.comes === 'by line') {
    const after = song.texts[Number(s.restAfter) - 1];
    out.push(s.rest > 0 && after ? `a rest of ${s1(s.rest * s.apart)} after “${after}”, with no line` : 'no rest');
  }
  if (s.opens > 0 && !t.opening) out.push('nothing to open: these letters are closed');
  if (panel.asNow && m.game) {
    const off = Math.max(...m.game.flatMap((line, i) => [line.left - m.lines[i].left, line.right - m.lines[i].right, line.top - m.lines[i].top].map(Math.abs)));
    out.push(`the game's own lines are ${n(off)} px from these`);
  }
  panel.read(out);
}

// The game's first screen, with the study's song on it; it comes the panel's way.
function showSong(play) {
  song.release();
  game = make();
  renderer.draw(view(game), []);
  song.take();
  at = 'song';
  read(song.place(panel.settings));
  if (play) song.play(panel.settings);
}

// The game's second screen, as the game draws it.
function showNext() {
  song.release();
  act(game, { type: 'next' });
  renderer.draw(view(game), []);
  at = 'next';
}

function press() {
  if (at === 'next') return showSong(true);
  if (song.leaving()) return;
  if (song.arriving()) return song.hurry();
  song.leave(panel.settings, showNext);
}

showSong(true);
if (window.ResizeObserver) {
  new ResizeObserver(() => {
    if (at === 'song' && !song.arriving() && !song.leaving()) read(song.place(panel.settings));
  }).observe(screen);
}

// A press anywhere but the panel, or a key. The panel keeps its own.
addEventListener('pointerdown', (e) => {
  if (e.button != null && e.button !== 0) return;
  press();
});
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    press();
  }
});

window.__song = { get game() { return game; }, get at() { return at; }, song, panel, press, showSong, renderer };
