// The song study's own song: his four lines (text.js), put on the game's first screen in place
// of the game's own, so their spacing and the way they come and go can be tried. Nothing here
// changes the game.
//
// His lines are plain words ("awake! sleeper"; for a day he typed their letters spaced out,
// "a w a k e !   s l e e p e r", and either is read). Here each is taken into its words and
// letters, and the spaces are drawn, so a slider can set them: so many pixels of the type
// between letters and between words. A letter of Crooked Hand is 8 of its own pixels wide, and
// a pixel is .075 of its size.
//
// Coming and going are worked out from the clock on every frame, never left to a transition,
// so every variation can be cut short or played again, and a press can move the clock on to
// the next line ("if the user clicks, the next line automatically comes"). Coming a line at a
// time, a bar with no line can be put after one of them ("let's put a blank after descend",
// "this should get the normal length of time a bar gets"). A music note can stand before each
// line ("maybe also put music notes before the opening lines. (should be per line maybe)"),
// or where captions put them: it is the game's (esoteric/note.js), a letter wide, and comes
// and goes as a word of its line, or a letter. Three of the ways never show grey:
// cut, blink, and the two fades of a pattern (dither, an ordered check; dissolve, in no
// order), whose pattern is laid on the type's own pixels.

import { TEXT } from '../../src/text.js';
import { noteMark } from '../../esoteric/note.js';
import { pixelMask } from '../../esoteric/pixels.js';

const CELL = 8; // a letter's width, in pixels of the type
const FP = 0.075; // a pixel of the type, in em

// A line of his into its words, and how many spaces he typed between each.
export function parse(line) {
  const text = line.trim();
  if (!/ {2,}/.test(text)) {
    const words = text.split(' ').filter(Boolean);
    return { words, gaps: words.slice(1).map(() => 3) };
  }
  const words = [];
  const gaps = [];
  text.split(/( {2,})/).forEach((part, i) => {
    if (i % 2) gaps.push(part.length);
    else words.push(part.replace(/ /g, ''));
  });
  return { words, gaps };
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// The same shuffle every time, so a variation looks the same played again.
function shuffled(list, seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The order pixels come in, a square `n` across: dither's is the ordered check, dissolve's none.
function bayer(n) {
  let m = [[0]];
  for (let s = 1; s < n; s *= 2) {
    const next = [];
    for (let y = 0; y < s * 2; y++) {
      next.push([]);
      for (let x = 0; x < s * 2; x++) next[y].push(m[y % s][x % s] * 4 + [[0, 2], [3, 1]][Math.floor(y / s)][Math.floor(x / s)]);
    }
    m = next;
  }
  return m.flat();
}
const PATTERNS = {
  dither: { across: 8, rank: bayer(8) },
  dissolve: { across: 32, rank: shuffled([...Array(32 * 32).keys()], 11) },
};

export function createSong(screen) {
  const ev = screen.querySelector('#event');
  const box = screen.querySelector('#event-lines');
  const wrap = el('div', 'sg-wrap');
  const song = el('div', 'sg-song');
  wrap.append(song);

  const parsed = TEXT.waking.lines.map(parse);
  const lines = parsed.map((p) => {
    const line = el('div', 'sg-line');
    p.words.forEach((word) => {
      const w = el('span', 'sg-word');
      for (const letter of word) w.append(el('span', 'sg-l', letter));
      line.append(w);
    });
    song.append(line);
    return line;
  });
  // Music notes, each a word of one letter (or two): its letter takes the patterns a letter
  // does, and the note's own drawing is inside it.
  const noteWord = (count) => {
    const w = el('span', 'sg-word sg-notes');
    for (let k = 0; k < count; k++) {
      const letter = el('span', 'sg-l sg-note');
      letter.append(el('i'));
      w.append(letter);
    }
    return w;
  };
  const notes = lines.map(() => ({ lead: noteWord(1), trail: noteWord(1), two: noteWord(2) }));
  // a line's words and letters, its notes among them, as they stand now
  let words = [];
  let letters = [];
  let everything = [];
  function collect() {
    words = lines.map((line) => [...line.children]);
    letters = lines.map((line) => [...line.querySelectorAll('.sg-l')]);
    everything = [...lines, ...words.flat(), ...letters.flat()];
  }
  // Where the notes go: before each line (the game), at both ends of each with two at the
  // song's end (as captions mark what is sung), before each and one at the end, or none.
  function setNotes(how) {
    lines.forEach((line, i) => {
      for (const node of Object.values(notes[i])) node.remove();
      const last = i === lines.length - 1;
      if (how !== 'none') line.prepend(notes[i].lead);
      if (how === 'both ends') line.append(last ? notes[i].two : notes[i].trail);
      if (how === 'before, end' && last) line.append(notes[i].trail);
    });
    collect();
  }
  collect();

  let targets = parsed.map(() => ({ g: 5, w: 15 })); // each line's gaps when it is all open
  let gapsKey = '';
  let fpPx = 1.5; //    a pixel of the type, in screen pixels
  let phasePx = 0; //   how far under a line's top a row of the type's pixels starts
  let anim = null; //   { kind: 'in' | 'out', t0, s, groups, total, raf, then }
  let state = new WeakMap(); // what each element was last told to be

  // ---- the game's own song, measured and put out of sight ---------------------------------

  // The game has just drawn its first screen: its song stays, hidden, and ours goes beside it.
  function take() {
    box.querySelector(':scope > .song')?.classList.add('sg-game');
    box.append(wrap);
    ev.classList.add('sg');
  }
  // Before the game draws another screen.
  function release() {
    stop();
    wrap.remove();
    ev.classList.remove('sg');
  }

  // Where the game's own lines are: [{ left, right, top }], from the page's corner.
  function gameLines() {
    const own = box.querySelector(':scope > .song.sg-game');
    if (!own) return null;
    own.classList.remove('sg-game');
    wrap.hidden = true;
    const origin = ev.getBoundingClientRect();
    const range = document.createRange();
    const out = [...own.querySelectorAll('.ev-line')].map((line) => {
      range.selectNodeContents(line);
      const r = range.getBoundingClientRect();
      return { left: r.left - origin.left, right: r.right - origin.left, top: line.getBoundingClientRect().top - origin.top };
    });
    wrap.hidden = false;
    own.classList.add('sg-game');
    return out;
  }

  // ---- spacing ---------------------------------------------------------------------------

  // How open the letters are, 0 closed (plain words) to 1: whole pixels of the type on the
  // way, so the letters stay on the type's own grid.
  function setGaps(q) {
    const key = targets.map((t) => (q >= 1 ? `${t.g},${t.w}` : `${Math.round(t.g * q)},${Math.round(CELL + (t.w - CELL) * q)}`)).join('|');
    if (key === gapsKey) return;
    gapsKey = key;
    key.split('|').forEach((pair, i) => {
      const [g, w] = pair.split(',');
      lines[i].style.setProperty('--g', g);
      lines[i].style.setProperty('--w', w);
    });
    state = new WeakMap(); // a pattern is laid from each line's left: lay them again
  }

  // The settings' spacing and standing, with everything there. Returns what it measured.
  function place(s) {
    stop();
    setNotes(s.notes);
    clearAll();
    song.style.setProperty('--sg-size', String(s.size / 100));
    song.style.setProperty('--sg-lines', String(s.lines));
    song.dataset.lined = s.lined;
    targets = parsed.map((p, i) => {
      const spaced = s.spaced === 'all four' || i === 0;
      return { g: spaced ? s.letters : 0, w: spaced ? s.words : CELL };
    });
    // every line as wide as the widest: its gaps stretched, letters and words alike (a note
    // is a letter wide)
    if (s.lined === 'one width') {
      const count = words.map((line, i) => ({
        letters: letters[i].length,
        inner: line.reduce((n, w) => n + w.children.length - 1, 0),
        between: line.length - 1,
      }));
      const stretch = (i) => count[i].inner * targets[i].g + count[i].between * targets[i].w;
      const widest = Math.max(...targets.map((t, i) => count[i].letters * CELL + stretch(i)));
      targets.forEach((t, i) => {
        const by = stretch(i) > 0 ? (widest - count[i].letters * CELL) / stretch(i) : 1;
        t.g = Number((t.g * by).toFixed(3));
        t.w = Number((t.w * by).toFixed(3));
      });
    }
    gapsKey = '';
    setGaps(1);

    // where it stands
    wrap.dataset.stands = s.stands === 'as now' ? 'now' : 'set';
    wrap.style.marginTop = '';
    const origin = ev.getBoundingClientRect();
    if (s.stands !== 'as now') {
      const middle = ((s.stands === 'middle' ? 50 : s.down) / 100) * origin.height;
      const top = middle - song.getBoundingClientRect().height / 2;
      wrap.style.marginTop = `${(top - (box.getBoundingClientRect().top - origin.top)).toFixed(2)}px`;
    }

    // what a pixel of the type is, and where its rows fall in a line
    fpPx = parseFloat(getComputedStyle(song).fontSize) * FP;
    // the notes' drawing, at the screen's own pixels: ten of the type's square
    const note = pixelMask(noteMark, Math.round(fpPx * 10 * (window.devicePixelRatio || 1)));
    song.style.setProperty('--note', note);
    const probe = el('span', 'sg-probe');
    lines[0].append(probe);
    const base = probe.getBoundingClientRect().top - lines[0].getBoundingClientRect().top;
    probe.remove();
    phasePx = Number((base % fpPx).toFixed(3));

    const rects = lines.map((line, i) => {
      const first = words[i][0].getBoundingClientRect();
      const last = words[i][words[i].length - 1].getBoundingClientRect();
      const r = line.getBoundingClientRect();
      return { left: first.left - origin.left, right: last.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top };
    });
    const page = box.getBoundingClientRect();
    return {
      lines: rects,
      game: gameLines(),
      fpPx,
      widest: Math.max(...rects.map((r) => r.right - r.left)),
      left: Math.min(...rects.map((r) => r.left)),
      right: Math.max(...rects.map((r) => r.right)),
      page: { left: page.left - origin.left, right: page.right - origin.left, width: page.width },
      top: rects[0].top,
      bottom: rects[rects.length - 1].bottom,
      height: origin.height,
      width: origin.width,
      gaps: targets.map((t) => ({ ...t })),
    };
  }

  // ---- one element, there or partly there ------------------------------------------------

  function clear(node) {
    const st = node.style;
    st.visibility = '';
    st.opacity = '';
    for (const p of ['webkitMask', 'mask']) for (const part of ['Image', 'Size', 'Position', 'Repeat']) st[p + part] = '';
  }
  function clearAll() {
    for (const node of everything) clear(node);
    state = new WeakMap();
  }

  // A pattern with `frac` of its pixels there, as a picture: each of the type's pixels a
  // whole number of the screen's, so it is ink or none.
  const tiles = new Map();
  function tile(how, frac) {
    const cell = Math.max(1, Math.round(fpPx * (window.devicePixelRatio || 1)));
    const key = `${how}|${frac.toFixed(4)}|${cell}`;
    if (tiles.has(key)) return tiles.get(key);
    const { across, rank } = PATTERNS[how];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = across * cell;
    const g = canvas.getContext('2d');
    g.fillStyle = '#000';
    const upto = frac * across * across;
    for (let y = 0; y < across; y++) {
      for (let x = 0; x < across; x++) if (rank[y * across + x] < upto) g.fillRect(x * cell, y * cell, cell, cell);
    }
    const url = `url(${canvas.toDataURL()})`;
    tiles.set(key, url);
    return url;
  }

  // The pattern over one element, laid from its line's left and the type's own rows, so it
  // runs on from letter to letter and each pixel of the type is whole or gone.
  function pattern(node, how, frac) {
    const line = node.closest('.sg-line');
    const across = PATTERNS[how].across;
    const dx = node === line ? 0 : Math.round((node.getBoundingClientRect().left - line.getBoundingClientRect().left) / fpPx);
    const down = (lines.indexOf(line) * 11) % across;
    const size = `calc(var(--fp) * ${across})`;
    const st = node.style;
    for (const p of ['webkitMask', 'mask']) {
      st[p + 'Image'] = tile(how, frac);
      st[p + 'Size'] = `${size} ${size}`;
      st[p + 'Position'] = `calc(var(--fp) * ${-(dx % across)}) calc(${phasePx}px - var(--fp) * ${down})`;
      st[p + 'Repeat'] = 'repeat';
    }
  }

  // `p` is how far along the element is: under 0 not yet there, 1 and over all there.
  function apply(node, how, p, n) {
    let key = 'on';
    if (p < 0) key = 'off';
    else if (p >= 1 || how === 'cut') key = 'on';
    else if (how === 'fade') key = `a:${p.toFixed(3)}`;
    else if (how === 'blink') key = Math.floor(p * (2 * n + 1)) % 2 === 0 ? 'on' : 'off';
    else {
      const k = Math.floor(p * n);
      if (!k) key = 'off';
      else key = how === 'steps' ? `a:${(k / n).toFixed(3)}` : `m:${how}:${k}/${n}`;
    }
    if (state.get(node) === key) return;
    state.set(node, key);
    clear(node);
    if (key === 'off') node.style.visibility = 'hidden';
    else if (key.startsWith('a:')) node.style.opacity = key.slice(2);
    else if (key.startsWith('m:')) {
      const [, kind, frac] = key.split(':');
      const [k, of] = frac.split('/').map(Number);
      pattern(node, kind, k / of);
    }
  }

  // ---- coming and going ------------------------------------------------------------------

  // What comes together, in turn, each with the second it starts, the line it is of, and
  // whether it is the first of a line after the first (`head`: what a press brings).
  function groupsFor(s) {
    let groups;
    if (s.comes === 'by line') groups = lines.map((line) => [line]);
    else if (s.comes === 'by word') groups = words.flat().map((w) => [w]);
    else if (s.comes === 'by letter') groups = letters.flat().map((l) => [l]);
    else groups = [[...lines]];
    const inOrder = s.order !== 'scattered' || s.comes === 'at once';
    if (!inOrder) groups = shuffled(groups, 7);
    let t = s.after;
    let last = null;
    return groups.map((nodes, i) => {
      const line = nodes[0].closest('.sg-line');
      const head = i > 0 && inOrder && line !== last;
      if (head && s.comes !== 'by line') t += s.pause;
      // a line at a time: after so many lines, so many bars with no line
      if (head && s.comes === 'by line' && i === Number(s.restAfter)) t += s.rest * s.apart;
      last = line;
      const group = { nodes, t, head, line: lines.indexOf(line) };
      t += s.apart;
      return group;
    });
  }

  // How long coming and going take, in seconds: { there, gone, opening }.
  function timeline(s) {
    const groups = groupsFor(s);
    const each = s.each === 'cut' ? 0 : s.takes;
    const opening = s.opens > 0 && targets.some((t) => t.g !== 0 || t.w !== CELL);
    const there = Math.max(groups[groups.length - 1].t + each, opening ? s.after + s.holds + s.opens : 0);
    return { there, gone: s.leaves === 'cut' ? 0 : s.goes, opening };
  }

  function drawIn(a, t) {
    const { s } = a;
    setGaps(a.opening ? clamp01((t - s.after - s.holds) / s.opens) : 1);
    for (const group of a.groups) {
      let p = s.each === 'cut' ? (t >= group.t ? 1 : -1) : (t - group.t) / s.takes;
      if (group.line <= (a.whole ?? -1)) p = 1; // a press brought it whole
      for (const node of group.nodes) apply(node, s.each, p, s.steps);
    }
  }
  function drawOut(a, t) {
    const { s } = a;
    const p = t >= a.total ? -1 : 1 - t / s.goes;
    for (const line of lines) apply(line, s.leaves, p, s.steps);
  }

  function frame(now) {
    const a = anim;
    if (!a) return;
    const t = (now - a.t0) / 1000;
    (a.kind === 'in' ? drawIn : drawOut)(a, t);
    if (t >= a.total) {
      anim = null;
      if (a.kind === 'in') settle();
      a.then?.();
      return;
    }
    a.raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (anim) cancelAnimationFrame(anim.raf);
    anim = null;
  }
  // Everything there, as placed.
  function settle() {
    stop();
    clearAll();
    setGaps(1);
  }

  // The song comes, the settings' way. `then` once it is all there.
  function play(s, then) {
    stop();
    clearAll();
    const { there, opening } = timeline(s);
    anim = { kind: 'in', s, groups: groupsFor(s), total: there, opening, then, t0: performance.now(), raf: 0 };
    drawIn(anim, 0);
    if (there <= 0) {
      anim = null;
      settle();
      then?.();
      return;
    }
    anim.raf = requestAnimationFrame(frame);
  }

  // A press while it is coming, the settings' way. The next line: the clock goes on to where
  // it begins, a rest before it and all, and what was coming above it is that much farther
  // on. The next, whole: the same, and it and the lines above are all there at once. All of
  // it: everything there. With no line left to begin, all of it.
  function hurry() {
    const a = anim;
    if (a?.kind !== 'in') return;
    const { s } = a;
    const t = (performance.now() - a.t0) / 1000;
    const next = s.press === 'all of it' ? null : a.groups.find((g) => g.head && g.t > t + 0.001);
    const whole = s.press === 'next, whole';
    if (!next || (whole && next.line === lines.length - 1)) {
      settle();
      a.then?.();
      return;
    }
    a.t0 = performance.now() - next.t * 1000;
    if (whole) a.whole = next.line;
    drawIn(a, next.t);
  }

  // The song goes, the settings' way; `then` once it has.
  function leave(s, then) {
    settle();
    if (s.leaves === 'cut' || s.goes <= 0) return then?.();
    anim = { kind: 'out', s, total: s.goes, then, t0: performance.now(), raf: 0 };
    anim.raf = requestAnimationFrame(frame);
  }

  // The song as it is `t` seconds into coming (or, with `going`, into going), held still:
  // for looking at one moment of it.
  function still(s, t, going = false) {
    stop();
    clearAll();
    if (going) return drawOut({ s, total: s.goes }, t);
    drawIn({ s, groups: groupsFor(s), opening: timeline(s).opening }, t);
  }

  return {
    take,
    release,
    place,
    play,
    leave,
    still,
    timeline,
    finish: settle,
    hurry,
    arriving: () => anim?.kind === 'in',
    leaving: () => anim?.kind === 'out',
    lines,
    texts: parsed.map((p) => p.words.join(' ')),
    wrap,
  };
}
