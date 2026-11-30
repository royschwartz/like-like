// The song study's panel. Two things are chosen apart: how the song is spaced, and how it
// comes and goes. The first of each, "as now", is the game as it is. Each has its variations, and each variation its own sliders, kept in
// localStorage. On a phone the whole screen is the game's: two thin rows at the very top step
// through the variations, play it again and open the settings over the bottom half. While a
// slider is held, only that slider shows. On a wide screen the panel stays open beside the game.

const KEY = 'likelike.study.song.4';

// How it is spaced: the game today (November 30, the settings he sent: closed, large).
export const LOOK = {
  letters: 0, //      between letters, in pixels of the type (a letter is 8 wide)
  words: 4, //        between words, the same
  spaced: 'all four', // which lines are spaced out; the others are plain words
  size: 130, //       the type, % of the pages'
  lines: 1, //        the space between lines, times the game's
  lined: 'centred', // centred, block (in the middle, lines in line at the left), left, one width
  notes: 'none', //   music notes: none; before (each line); both ends (of each line, and two
  //                  at the song's end, as captions mark what is sung); before, end
  stands: 'as now', // as now, middle (of the screen), or set by `down`
  down: 30, //        set: the song's middle, % down the screen
};

// How it comes and goes: the game today (the settings he sent, with the waits he asked for:
// CONFIG.song.gaps).
export const COME = {
  comes: 'by line', // at once, by line, by word, by letter
  order: 'in order', // or scattered
  each: 'steps', //   how each one comes: cut, fade, steps, dither, dissolve, blink
  after: 0, //        seconds of black before the first
  to2: 1.61, //       by line: seconds from the first line's start to the second's
  to3: 2.42, //       from the second's to the third's: the blank after "descend descend"
  to4: 2.01, //       from the third's to the fourth's
  apart: 1.61, //     by word, by letter: seconds from one to the next
  takes: 3.65, //     seconds each takes to come
  steps: 16, //       steps of a stepped fade or a pattern; blinks of a blink
  press: 'next line', // a press while it is coming brings: next line; next, whole; all of it
  pause: 0, //        seconds more at the end of a line (by word, by letter)
  opens: 0, //        seconds the letters take to move apart from plain words (0: they don't)
  holds: 0.5, //      seconds the plain words hold before they open
  leaves: 'steps', // how it goes when you press: cut, fade, steps, dither, dissolve
  goes: 0.45, //      seconds it takes to go
};

export const LOOKS = [
  { id: 'now', name: 'as now', says: 'the game today: plain words in larger type, each line in the middle. a letter is 8 pixels of the type wide, and a space 4', set: {} },
  { id: 'smaller', name: 'smaller', says: 'the same at the pages’ own size', set: { size: 100 } },
  { id: 'larger', name: 'larger', says: 'larger still', set: { size: 150 } },
  { id: 'block', name: 'a block', says: 'the lines in line at the left, and the block in the middle', set: { lined: 'block' } },
  { id: 'width', name: 'one width', says: 'every line stretched to the width of the longest', set: { lined: 'one width' } },
  { id: 'air', name: 'a little air', says: 'the letters a little apart: 2 pixels', set: { letters: 2, words: 12, size: 110 } },
  { id: 'spaced', name: 'spaced out', says: 'as it was for a day: the letters 5 pixels apart and the words 15, at the pages’ size', set: { letters: 5, words: 15, size: 100, lined: 'block' } },
  { id: 'first', name: 'first line only', says: 'only the first line is spaced out. the other three are plain words', set: { letters: 5, words: 15, spaced: 'first only', size: 100 } },
  { id: 'apart', name: 'lines apart', says: 'three times the space between the lines', set: { lines: 3 } },
  { id: 'middle', name: 'in the middle', says: 'the song in the middle of the screen', set: { stands: 'middle' } },
  { id: 'notes', name: 'notes', says: 'a music note before each line, as it was for a while', set: { notes: 'before' } },
  { id: 'captions', name: 'notes as captions', says: 'music notes where captions put them: one at each end of a line, and two at the end of the song', set: { notes: 'both ends' } },
  { id: 'ended', name: 'a note to end', says: 'a music note before each line, and one more after the last', set: { notes: 'before, end' } },
];

// How it came and went before November 30: what the older variations were made on.
const WAS = { comes: 'at once', each: 'cut', apart: 0.5, takes: 1.2, steps: 4, leaves: 'cut', goes: 0.8 };
const was = (set) => ({ ...WAS, ...set });
const evenly = (v) => ({ to2: v, to3: v, to4: v }); // by line: every wait the same

export const COMES = [
  { id: 'now', name: 'as now', says: 'the game today: a line at a time, each in sixteen hard steps from black, with the longest wait after the second', set: {} },
  { id: 'longer', name: 'a longer blank', says: 'as it was before: twice the wait after the second line, and the others all the same', set: { to3: 3.22, to4: 1.61 } },
  { id: 'even', name: 'no blank', says: 'every line the same time after the one before', set: evenly(1.61) },
  { id: 'once', name: 'at once', says: 'as it was: all there at once, and gone at a press', set: was({}) },
  { id: 'lines', name: 'line by line', says: 'a line, then the next, each whole', set: was({ comes: 'by line', ...evenly(0.7) }) },
  { id: 'typed', name: 'typed', says: 'a letter at a time, with a rest at the end of a line', set: was({ comes: 'by letter', apart: 0.05, pause: 0.3 }) },
  { id: 'scattered', name: 'scattered', says: 'a letter at a time, in no order', set: was({ comes: 'by letter', order: 'scattered', apart: 0.04 }) },
  { id: 'blink', name: 'blink', says: 'each line blinks in, as a new line in the log does', set: was({ comes: 'by line', each: 'blink', ...evenly(0.6), takes: 0.4, steps: 2 }) },
  { id: 'fade', name: 'fade', says: 'the whole song fades in, and fades out at a press', set: was({ each: 'fade', takes: 1.6, leaves: 'fade' }) },
  { id: 'fadelines', name: 'fade, by line', says: 'each line fades in, the next starting before the last is done', set: was({ comes: 'by line', each: 'fade', ...evenly(0.8), takes: 1.4, leaves: 'fade' }) },
  { id: 'fadeletters', name: 'fade, by letter', says: 'the letters fade in one after another, like a wave', set: was({ comes: 'by letter', each: 'fade', apart: 0.04, takes: 0.7, leaves: 'fade' }) },
  { id: 'steps', name: 'fade in steps', says: 'the whole song in four hard steps of grey', set: was({ each: 'steps', takes: 0.6, steps: 4, leaves: 'steps', goes: 0.45 }) },
  { id: 'dither', name: 'dither', says: 'a fade with no grey: a checked pattern fills in, in hard steps', set: was({ each: 'dither', takes: 0.9, steps: 8, leaves: 'dither', goes: 0.6 }) },
  { id: 'dissolve', name: 'dissolve', says: 'a fade with no grey: the pixels come a few at a time, in no order', set: was({ each: 'dissolve', takes: 1.4, steps: 16, leaves: 'dissolve' }) },
  { id: 'dissolvelines', name: 'dissolve, by line', says: 'each line dissolves in, then the next', set: was({ comes: 'by line', each: 'dissolve', ...evenly(0.7), takes: 1, steps: 12, leaves: 'dissolve' }) },
  { id: 'opens', name: 'opens out', says: 'plain words at first. then the letters move apart, a pixel at a time (with a spacing that has them apart)', set: was({ opens: 1.2 }) },
  { id: 'fadeopen', name: 'fade and open', says: 'fades in while the letters move apart (with a spacing that has them apart)', set: was({ each: 'fade', takes: 1.8, opens: 1.8, holds: 0, leaves: 'fade' }) },
];

const RANGES = {
  letters: { min: 0, max: 10, step: 1 },
  words: { min: 4, max: 40, step: 1 },
  size: { min: 60, max: 160, step: 2 },
  lines: { min: 0, max: 6, step: 0.1 },
  down: { min: 10, max: 90, step: 1 },
  after: { min: 0, max: 3, step: 0.1 },
  to2: { min: 0.05, max: 5, step: 0.01 },
  to3: { min: 0.05, max: 5, step: 0.01 },
  to4: { min: 0.05, max: 5, step: 0.01 },
  apart: { min: 0, max: 2, step: 0.01 },
  takes: { min: 0.05, max: 4, step: 0.05 },
  steps: { min: 2, max: 16, step: 1 },
  pause: { min: 0, max: 2, step: 0.05 },
  opens: { min: 0, max: 4, step: 0.1 },
  holds: { min: 0, max: 3, step: 0.1 },
  goes: { min: 0.05, max: 3, step: 0.05 },
};

const CHOICES = {
  spaced: ['all four', 'first only'],
  lined: ['block', 'centred', 'left', 'one width'],
  notes: ['none', 'before', 'both ends', 'before, end'],
  stands: ['as now', 'middle', 'set'],
  comes: ['at once', 'by line', 'by word', 'by letter'],
  order: ['in order', 'scattered'],
  each: ['cut', 'fade', 'steps', 'dither', 'dissolve', 'blink'],
  press: ['next line', 'next, whole', 'all of it'],
  leaves: ['cut', 'fade', 'steps', 'dither', 'dissolve'],
};

const clamp = (v, { min, max, step }) => Number((Math.round(Math.min(max, Math.max(min, Number(v))) / step) * step).toFixed(2));
const valid = (key, v) => (RANGES[key] ? (Number.isFinite(v) ? clamp(v, RANGES[key]) : undefined) : CHOICES[key]?.includes(v) ? v : undefined);

// What is kept: which two variations, and what was changed in each. { look, come, looks, comes }
function load() {
  const kept = { look: 'now', come: 'now', looks: {}, comes: {} };
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return kept;
  if (LOOKS.some((l) => l.id === saved.look)) kept.look = saved.look;
  if (COMES.some((c) => c.id === saved.come)) kept.come = saved.come;
  for (const [list, base, into] of [[LOOKS, LOOK, 'looks'], [COMES, COME, 'comes']]) {
    for (const { id } of list) {
      const edits = saved[into]?.[id];
      if (!edits || typeof edits !== 'object') continue;
      for (const key of Object.keys(base)) {
        const v = valid(key, edits[key]);
        if (v !== undefined) (kept[into][id] ||= {})[key] = v;
      }
    }
  }
  return kept;
}

function store(kept) {
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch (e) {
    // storage unavailable: nothing to do
  }
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

const button = (cls, text, onClick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
};

// onChange(what): the settings changed; what is 'look' (its spacing) or 'come' (its coming
// and going). onAgain: play it again.
export function createPanel({ screen, onChange, onAgain }) {
  const kept = load();
  const root = el('div', 'closed');
  root.id = 'study';
  const panel = el('div', 'st-panel');

  const lookNow = () => LOOKS.find((l) => l.id === kept.look);
  const comeNow = () => COMES.find((c) => c.id === kept.come);
  const settings = () => ({ ...LOOK, ...lookNow().set, ...kept.looks[kept.look], ...COME, ...comeNow().set, ...kept.comes[kept.come] });
  const isLook = (key) => key in LOOK;
  const set = (key, value) => {
    const [into, id] = isLook(key) ? ['looks', kept.look] : ['comes', kept.come];
    (kept[into][id] ||= {})[key] = value;
    changed(isLook(key) ? 'look' : 'come');
  };
  const stepLook = (by) => {
    kept.look = LOOKS[(LOOKS.indexOf(lookNow()) + by + LOOKS.length) % LOOKS.length].id;
    changed('look');
  };
  const stepCome = (by) => {
    kept.come = COMES[(COMES.indexOf(comeNow()) + by + COMES.length) % COMES.length].id;
    changed('come');
  };

  // ---- the bar, on a phone ----
  const bar = el('div', 'st-bar');
  const row = (name, back, on, last) => {
    const r = el('div', 'st-bar-row');
    const b = button('st-step', '<', back);
    const o = button('st-step', '>', on);
    b.setAttribute('aria-label', 'the one before');
    o.setAttribute('aria-label', 'the next');
    r.append(b, name, o, last);
    return r;
  };
  const lookName = el('span', 'st-name');
  const comeName = el('span', 'st-name');
  bar.append(
    row(lookName, () => stepLook(-1), () => stepLook(1), button('st-open', 'settings', () => setOpen(root.classList.contains('closed')))),
    row(comeName, () => stepCome(-1), () => stepCome(1), button('st-open', 'again', () => onAgain())),
  );

  const head = el('div', 'st-head');
  const headButtons = el('span', 'st-head-buttons');
  headButtons.append(
    button('st-small', 'again', () => onAgain()),
    button('st-small', 'defaults', () => {
      delete kept.looks[kept.look];
      delete kept.comes[kept.come];
      changed('come');
    }),
    button('st-small st-hide', 'hide', () => setOpen(false)),
  );
  head.append(el('span', 'st-title', 'song study'), headButtons);

  // ---- rows ----
  const rows = new Map(); // key -> { row, draw }
  const slider = (key, label, show) => {
    const r = RANGES[key];
    const row = el('label', 'st-row st-slider');
    const input = el('input');
    Object.assign(input, { type: 'range', min: r.min, max: r.max, step: r.step });
    const value = el('span', 'st-value');
    input.addEventListener('input', () => set(key, clamp(input.value, r)));
    // held: only this slider shows, so the song can be seen behind the panel
    const hold = (held) => {
      root.classList.toggle('holding', held);
      row.classList.toggle('held', held);
    };
    input.addEventListener('pointerdown', () => hold(true));
    for (const kind of ['pointerup', 'pointercancel', 'change', 'blur']) input.addEventListener(kind, () => hold(false));
    row.append(el('span', 'st-label', label), input, value);
    rows.set(key, {
      row,
      draw(s) {
        input.value = s[key];
        value.textContent = show(s[key], s);
      },
    });
    return row;
  };
  const segments = (key, label) => {
    const row = el('div', 'st-row st-pick');
    const segs = el('span', 'st-segs');
    row.append(el('span', 'st-label', label), segs);
    const buttons = CHOICES[key].map((c) => {
      const b = button('st-seg', c, () => set(key, c));
      segs.append(b);
      return [c, b];
    });
    rows.set(key, {
      row,
      draw(s) {
        for (const [c, b] of buttons) b.classList.toggle('on', s[key] === c);
      },
    });
    return row;
  };
  const section = (text) => el('div', 'st-section', text);
  const grid = (list, pick) => {
    const row = el('div', 'st-row st-grid');
    const buttons = list.map((item) => {
      const b = button('st-seg', item.name, () => pick(item.id));
      row.append(b);
      return [item.id, b];
    });
    return { row, buttons };
  };

  const looks = grid(LOOKS, (id) => {
    kept.look = id;
    changed('look');
  });
  const comes = grid(COMES, (id) => {
    kept.come = id;
    changed('come');
  });
  const lookSays = el('div', 'st-says');
  const comeSays = el('div', 'st-says');
  const readout = el('div', 'st-readout');
  const px = (v) => `${v} px`;
  const sec = (v) => `${v} s`;
  const times = (v) => `${v}x`;

  panel.append(
    head,
    readout,
    section('spacing'),
    looks.row,
    lookSays,
    slider('letters', 'between letters', px),
    slider('words', 'between words', px),
    segments('spaced', 'spaced lines'),
    slider('size', 'type size', (v) => `${v}%`),
    slider('lines', 'between lines', times),
    segments('lined', 'lined up'),
    segments('notes', 'music notes'),
    segments('stands', 'stands'),
    slider('down', 'how far down', (v) => `${v}%`),
    section('comes'),
    comes.row,
    comeSays,
    segments('comes', 'comes'),
    segments('order', 'order'),
    segments('each', 'each one'),
    slider('after', 'black before it', sec),
    slider('to2', 'awake to descend', sec),
    slider('to3', 'descend to find', sec),
    slider('to4', 'find to spell', sec),
    slider('apart', 'one to the next', sec),
    slider('takes', 'each takes', sec),
    slider('steps', 'steps or blinks', String),
    segments('press', 'a press brings'),
    slider('pause', 'rest at a line’s end', sec),
    slider('opens', 'letters open over', sec),
    slider('holds', 'closed for, first', sec),
    section('goes, at a press'),
    segments('leaves', 'goes'),
    slider('goes', 'takes', sec),
  );
  root.append(bar, panel);
  // the panel's keys and presses are its own, never the screen's
  for (const kind of ['keydown', 'pointerdown', 'click']) root.addEventListener(kind, (e) => e.stopPropagation());
  document.body.append(root);

  function draw() {
    const s = settings();
    const look = lookNow();
    const come = comeNow();
    lookName.textContent = `${LOOKS.indexOf(look) + 1}/${LOOKS.length} ${look.name}`;
    comeName.textContent = `${COMES.indexOf(come) + 1}/${COMES.length} ${come.name}`;
    lookSays.textContent = look.says;
    comeSays.textContent = come.says;
    for (const [id, b] of looks.buttons) b.classList.toggle('on', id === look.id);
    for (const [id, b] of comes.buttons) b.classList.toggle('on', id === come.id);
    for (const r of rows.values()) r.draw(s);
    const some = s.comes !== 'at once';
    const stepped = (how) => ['steps', 'dither', 'dissolve', 'blink'].includes(how);
    const show = {
      down: s.stands === 'set',
      order: some && s.comes !== 'by line',
      to2: s.comes === 'by line',
      to3: s.comes === 'by line',
      to4: s.comes === 'by line',
      apart: some && s.comes !== 'by line',
      takes: s.each !== 'cut',
      steps: stepped(s.each) || stepped(s.leaves),
      press: some && s.order === 'in order',
      pause: some && s.comes !== 'by line' && s.order === 'in order',
      holds: s.opens > 0,
      goes: s.leaves !== 'cut',
    };
    for (const [key, on] of Object.entries(show)) rows.get(key).row.hidden = !on;
  }

  function changed(what) {
    store(kept);
    draw();
    onChange(what);
  }

  function setOpen(open) {
    root.classList.toggle('closed', !open);
    fitPanel();
  }

  // Beside the game if there's room (and open); else over its bottom half.
  let wasSide = null;
  function fitPanel() {
    const slab = screen.getBoundingClientRect();
    const side = slab.left >= 290;
    if (side !== wasSide) {
      wasSide = side;
      root.classList.toggle('side', side);
      root.classList.toggle('closed', !side);
    }
    Object.assign(bar.style, { left: `${slab.left}px`, width: `${slab.width}px`, top: `${slab.top}px` });
    if (side) {
      const width = Math.min(360, slab.left - 16);
      Object.assign(panel.style, { left: `${slab.left - width - 8}px`, width: `${width}px`, top: '0px', bottom: '0px', maxHeight: 'none' });
    } else {
      Object.assign(panel.style, { left: `${slab.left}px`, width: `${slab.width}px`, top: 'auto', bottom: '0px', maxHeight: '52%' });
    }
  }
  addEventListener('resize', fitPanel);
  if (window.ResizeObserver) new ResizeObserver(fitPanel).observe(screen);
  fitPanel();
  draw();

  return {
    get settings() {
      return settings();
    },
    // is the spacing the game's own, nothing changed?
    get asNow() {
      const s = settings();
      return Object.keys(LOOK).every((key) => key === 'down' || s[key] === LOOK[key]);
    },
    root,
    read(lines) {
      readout.textContent = lines.join('\n');
    },
  };
}
