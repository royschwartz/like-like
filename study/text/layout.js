// The text study's way of placing a page, on top of the game's own (render.js, unchanged).
//
// The game's choices are on the page, hidden, from the start, so what will be there finally
// can be measured before any of it shows ("spread out throughout the screen based on what
// will be there finally"). Each layout says how far down the text starts and how far down the
// choices do; this moves them there at once. Nothing fades or slides ("we don't need to fade
// text in"). What is measured is the ink, the words themselves, not the boxes round them.

import { TEXT } from '../../src/text.js';

// Pages that are lists to use, not things told: as they are now, unless the panel says.
const LISTS = new Set(['inventory', 'psyche', 'abilities', 'memories', 'item', 'loot', 'imbue', 'options', 'locketPlace', 'chest', 'throw', 'shove', 'hole']);

// The waking's screens in runs, each ending where you choose: what would be on one screen
// together, for the layout that keeps each screen's words in their place.
const RUNS = [
  { pages: ['lines', 'stir', 'voice', 'open'], choices: 2 },
  { pages: ['dream'], choices: 3 },
  { pages: ['figure', 'awake'], choices: 0 },
];

export function createLayout(screen) {
  const ev = screen.querySelector('#event');
  const lines = screen.querySelector('#event-lines');
  const items = screen.querySelector('#event-items');
  const links = screen.querySelector('#event-links');
  const range = document.createRange();

  // The ink of some elements: the words' own boxes, and the notes', from the page's top.
  function ink(els) {
    const origin = ev.getBoundingClientRect();
    const box = { top: Infinity, bottom: -Infinity, left: Infinity, right: -Infinity };
    const add = (r) => {
      if (!r.width || !r.height) return;
      box.top = Math.min(box.top, r.top - origin.top);
      box.bottom = Math.max(box.bottom, r.bottom - origin.top);
      box.left = Math.min(box.left, r.left - origin.left);
      box.right = Math.max(box.right, r.right - origin.left);
    };
    for (const el of els) {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        if (!walk.currentNode.data.trim()) continue;
        range.selectNodeContents(walk.currentNode);
        for (const r of range.getClientRects()) add(r);
      }
      for (const note of el.querySelectorAll('.notes span')) add(note.getBoundingClientRect());
    }
    return box.bottom > box.top ? { ...box, height: box.bottom - box.top } : null;
  }

  function clear() {
    ev.classList.remove('tx');
    for (const name of ['--tx-lines', '--tx-links']) ev.style.removeProperty(name);
    for (const el of lines.children) el.style.marginTop = '';
    items.style.marginTop = '';
  }

  // How tall a waking screen's words are, and how wide a letter is, built out of sight as
  // render.js builds them.
  function probe(fill) {
    const box = document.createElement('div');
    box.className = 'tx-probe';
    fill(box);
    ev.appendChild(box);
    const out = ink([box]);
    box.remove();
    return out;
  }
  const div = (cls, parent, text) => {
    const el = document.createElement('div');
    el.className = cls;
    if (text != null) el.textContent = text;
    parent.appendChild(el);
    return el;
  };
  function pageHeight(page) {
    return probe((box) => {
      const song = page === 'lines';
      const into = song ? div('song', box) : box;
      if (song) {
        const notes = div('notes', into);
        for (let k = 0; k < 3; k++) notes.appendChild(document.createElement('span'));
      }
      for (const text of TEXT.waking[page]) {
        const p = div(song ? 'passage now sung' : 'passage now', into);
        div('ev-line', song ? div('verse', p) : p, text);
      }
    }).height;
  }

  // Place the page by the settings `s`. `event` is the view's. Returns what it did.
  function place(s, event) {
    clear();
    ev.style.setProperty('--ev-side', `calc(var(--u) * ${s.sides})`);
    ev.style.lineHeight = String(s.leading);
    ev.style.setProperty('--ev-gap', `calc(var(--u) * ${6.7 * s.gap})`);
    ev.dataset.txText = s.text;
    ev.dataset.txChoices = s.choices;
    if (!event || ev.hidden) return null;

    const H = ev.clientHeight;
    const u = screen.clientWidth / 100;
    const list = LISTS.has(event.id) || event.options.some((o) => o.kind === 'item');
    const info = { note: '' };
    if (list && s.lists === 'as now') info.note = 'a list, not a told page: as now';
    else if (s.layout !== 'now') arrange(s, event, H, u, info);
    return report(s, H, info);
  }

  function arrange(s, event, H, u, info) {
    ev.classList.add('tx');
    const told = ink([lines, items]);
    const choice = links.children.length ? ink([links]) : null;
    if (!told) return clear();
    const hT = told.height;
    const hC = choice ? choice.height : 0;
    const top = u * 8; //   never nearer the top or the bottom than this
    const gap = u * 8; //   nor the choices nearer the text, but where they are meant to be
    if (hT + hC + top * 2 + (choice ? gap : 0) > H) {
      clear();
      info.note = 'too tall to move: as now';
      return;
    }

    // the choices some of the way from the end of the text to the bottom; half is his rule
    const between = (y) => y + hT + Math.max(gap, (H - (y + hT) - hC) * (s.drop / 100));
    const fit = (y) => Math.max(top, Math.min(y, H - hT - hC - (choice ? gap : 0) - top));
    const near = u * 6.7 * s.near;
    let y = null; //  where the text starts
    let yC = null; // and the choices

    if (s.layout === 'place') {
      const run = event.id === 'waking' && RUNS.find((r) => r.pages.includes(event.page));
      if (run) {
        const heights = run.pages.map(pageHeight);
        // a row of the choices is 10 of --u, and the last is a line
        const row = probe((box) => div('ev-line', box, 'n')).height;
        const choices = run.choices ? (run.choices - 1) * u * 10 + row : 0;
        const parts = heights.length + (choices ? 1 : 0);
        const space = (H - heights.reduce((a, b) => a + b, 0) - choices) / (parts + 1);
        if (space >= u * 4) {
          const at = run.pages.indexOf(event.page);
          y = space * (at + 1) + heights.slice(0, at).reduce((a, b) => a + b, 0);
          if (choice) yC = y + hT + space;
          info.note = run.pages.length > 1 ? `screen ${at + 1} of the ${run.pages.length} in this run` : 'a run of one screen: the same as shared, at 33%';
        } else info.note = 'this run is too tall for one screen: shared instead';
      } else info.note = 'only the intro has runs of screens: shared instead';
    }
    if (s.layout === 'spread') {
      const parts = [...lines.children, ...(items.children.length ? [items] : [])].map((el) => ({ el, ink: ink([el]) })).filter((p) => p.ink);
      const tall = parts.reduce((a, p) => a + p.ink.height, 0) + hC;
      const space = (H - tall) / (parts.length + (choice ? 2 : 1));
      if (space >= u * 5) {
        // each part is moved by the difference between where it goes and where it was
        let next = space;
        let before = null;
        y = next;
        for (const p of parts) {
          const by = next - p.ink.top;
          if (before !== null) p.el.style.marginTop = `${parseFloat(getComputedStyle(p.el).marginTop) + by - before}px`;
          before = by;
          next += p.ink.height + space;
        }
        ev.style.setProperty('--tx-lines', `${y - told.top}px`);
        if (choice) setChoices(next);
        return;
      }
      info.note = 'too much to spread out: shared instead';
    }
    if (s.layout === 'block') {
      y = fit((H * s.middle) / 100 - (hT + (choice ? near + hC : 0)) / 2);
      if (choice) yC = y + hT + near;
    }
    if (s.layout === 'line') {
      y = fit((H * s.start) / 100);
      if (choice) yC = between(y);
    }
    if (s.layout === 'low') {
      const end = H * (1 - s.low / 100);
      y = fit(choice ? end - hC - near - hT : end - hT);
      if (choice) yC = end - hC;
    }
    if (y === null) {
      // shared: some of what is left over goes above the text. In the place of a layout that
      // can't be done, the same at its own defaults.
      const shared = s.layout === 'even';
      const above = shared ? (choice ? s.above : s.alone) : choice ? 100 / 3 : 40;
      y = fit((H - hT - hC) * (above / 100));
      if (choice) yC = shared ? between(y) : y + hT + Math.max(gap, (H - y - hT - hC) / 2);
    }
    ev.style.setProperty('--tx-lines', `${y - told.top}px`);
    if (choice) setChoices(yC);
  }

  // Put the top of the choices' words at `y`, from wherever they are now.
  function setChoices(y) {
    ev.style.setProperty('--tx-links', '0px');
    ev.style.setProperty('--tx-links', `${y - ink([links]).top}px`);
  }

  // Where things really are now, measured.
  function report(s, H, info) {
    const told = ink([lines, items]);
    if (!told) return null;
    const choice = links.children.length ? ink([links]) : null;
    const pct = (v) => `${Math.round((v / H) * 100)}%`;
    const letter = probe((box) => {
      box.style.width = 'max-content';
      div('ev-line', box, 'n'.repeat(20)).style.display = 'inline-block';
    });
    const wide = ev.clientWidth - 2 * parseFloat(getComputedStyle(ev).paddingLeft);
    const out = [`text ${pct(told.top)} to ${pct(told.bottom)}${choice ? `, choices ${pct(choice.top)} to ${pct(choice.bottom)}` : ''}`];
    if (choice) {
      const between = choice.top - told.bottom;
      const below = H - choice.bottom;
      out.push(`space above ${Math.round(told.top)}, between ${Math.round(between)}, below ${Math.round(below)} px`);
      const way = Math.round((between / (between + below)) * 100);
      out.push(Math.abs(way - 50) <= 4 ? 'choices midway from the text to the bottom: your rule' : `choices ${way}% of the way from the text to the bottom (your rule is midway)`);
    } else {
      out.push(`space above ${Math.round(told.top)}, below ${Math.round(H - told.bottom)} px`);
    }
    out.push(`${Math.floor(wide / ((letter.right - letter.left) / 20))} letters fit on a line`);
    if (info.note) out.push(info.note);
    return out;
  }

  return { place };
}
