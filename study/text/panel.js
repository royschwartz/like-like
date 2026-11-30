// The text study's panel. On a phone the whole screen is the game's: a thin bar at the very
// top steps through the layouts, and "settings" opens the panel over the bottom half. While a
// slider is held, only that slider shows, so the page can be seen moving. On a wide screen
// the panel stays open beside the game. What's changed is kept in localStorage.

const KEY = 'likelike.study.text.1';

export const LAYOUTS = [
  { id: 'now', name: 'as now', says: 'text at the top, choices midway below it', uses: [] },
  { id: 'even', name: 'shared', says: 'the space left over is shared: above the text, between it and the choices, and below. nearest sorcery! on a phone', uses: ['above', 'alone', 'drop'] },
  { id: 'spread', name: 'spread', says: 'every paragraph, and the choices, with the same space between each. like lifeline’s messages', uses: [] },
  { id: 'place', name: 'in place', says: 'each screen’s words stand where they would if all the screens up to the next choice were on one', uses: [] },
  { id: 'block', name: 'block', says: 'text with its choices right under it, in the middle. like 80 days. not your rule for choices', uses: ['middle', 'near'] },
  { id: 'line', name: 'same height', says: 'the text always starts at the same height, choices midway below it', uses: ['start', 'drop'] },
  { id: 'low', name: 'low', says: 'the text just above the choices, and the choices at the bottom. like blood & laurels. not your rule for choices', uses: ['low', 'near'] },
];

export const DEFAULTS = {
  layout: 'even',
  above: 33, //    shared: % of the space left over that goes above the text, with choices
  alone: 40, //    shared: the same, with no choices
  drop: 50, //     shared, same height: how far the choices are from the text to the bottom, %
  middle: 47, //   block: where its middle is, % down
  near: 1, //      block, low: the space from text to choices, in the game's paragraph spaces
  start: 30, //    same height: where the text starts, % down
  low: 8, //       low: the space under the choices, %
  text: 'left', //  left, block (in the middle, its lines in line at the left), centred
  choices: 'left',
  sides: 2.5, //   the margin at each side, in hundredths of the width: the game's
  leading: 1.42, // line spacing: the game's
  gap: 1, //       the space between paragraphs, times the game's
  lists: 'as now', // the inventory, the psyche and the other lists
};

const RANGES = {
  above: { min: 0, max: 60, step: 1 },
  alone: { min: 0, max: 60, step: 1 },
  drop: { min: 20, max: 90, step: 1 },
  middle: { min: 25, max: 65, step: 1 },
  near: { min: 0.5, max: 4, step: 0.1 },
  start: { min: 5, max: 60, step: 1 },
  low: { min: 4, max: 30, step: 1 },
  sides: { min: 1, max: 20, step: 0.5 },
  leading: { min: 1.1, max: 2, step: 0.02 },
  gap: { min: 0.4, max: 3, step: 0.1 },
};

const CHOICES = {
  layout: LAYOUTS.map((l) => l.id),
  text: ['left', 'block', 'centred'],
  choices: ['left', 'block', 'centred'],
  lists: ['as now', 'the same'],
};

const clamp = (v, { min, max, step }) => Number((Math.round(Math.min(max, Math.max(min, Number(v))) / step) * step).toFixed(2));

function load() {
  const s = { ...DEFAULTS };
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return s;
  for (const [k, r] of Object.entries(RANGES)) if (Number.isFinite(saved[k])) s[k] = clamp(saved[k], r);
  for (const [k, list] of Object.entries(CHOICES)) if (list.includes(saved[k])) s[k] = saved[k];
  return s;
}

function store(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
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

// screens: [[name, go]], a button each, to jump to a page. onChange: the settings changed.
export function createPanel({ screen, screens, onChange }) {
  const settings = load();
  const root = el('div', 'closed');
  root.id = 'study';
  const panel = el('div', 'st-panel');

  const step = (by) => {
    const n = LAYOUTS.length;
    settings.layout = LAYOUTS[(LAYOUTS.findIndex((l) => l.id === settings.layout) + by + n) % n].id;
    changed();
  };
  const name = el('span', 'st-name');
  const bar = el('div', 'st-bar');
  const back = button('st-step', '<', () => step(-1));
  const on = button('st-step', '>', () => step(1));
  back.setAttribute('aria-label', 'the layout before');
  on.setAttribute('aria-label', 'the next layout');
  bar.append(back, name, on, button('st-open', 'settings', () => setOpen(root.classList.contains('closed'))));

  const head = el('div', 'st-head');
  const headButtons = el('span', 'st-head-buttons');
  headButtons.append(
    button('st-small', 'defaults', () => {
      Object.assign(settings, DEFAULTS);
      changed();
    }),
    button('st-small st-hide', 'hide', () => setOpen(false)),
  );
  head.append(el('span', 'st-title', 'text study'), headButtons);

  // ---- rows ----
  const rows = new Map(); // key -> { row, draw }
  const slider = (key, label, show) => {
    const r = RANGES[key];
    const row = el('label', 'st-row st-slider');
    const input = el('input');
    Object.assign(input, { type: 'range', min: r.min, max: r.max, step: r.step });
    const value = el('span', 'st-value');
    input.addEventListener('input', () => {
      settings[key] = clamp(input.value, r);
      changed();
    });
    // held: only this slider shows, so the page can be seen behind the panel
    const hold = (held) => {
      root.classList.toggle('holding', held);
      row.classList.toggle('held', held);
    };
    input.addEventListener('pointerdown', () => hold(true));
    for (const kind of ['pointerup', 'pointercancel', 'change', 'blur']) input.addEventListener(kind, () => hold(false));
    row.append(el('span', 'st-label', label), input, value);
    rows.set(key, {
      row,
      draw() {
        input.value = settings[key];
        value.textContent = show(settings[key]);
      },
    });
    return row;
  };
  const segments = (key, label) => {
    const row = el('div', 'st-row');
    row.append(el('span', 'st-label', label));
    const buttons = CHOICES[key].map((c) => {
      const b = button('st-seg', c, () => {
        settings[key] = c;
        changed();
      });
      row.append(b);
      return [c, b];
    });
    rows.set(key, {
      row,
      draw() {
        for (const [c, b] of buttons) b.classList.toggle('on', settings[key] === c);
      },
    });
    return row;
  };
  const section = (text) => el('div', 'st-section', text);

  const layoutRow = el('div', 'st-row st-grid');
  const layoutButtons = LAYOUTS.map((l) => {
    const b = button('st-seg', l.name, () => {
      settings.layout = l.id;
      changed();
    });
    layoutRow.append(b);
    return [l.id, b];
  });
  const says = el('div', 'st-says');

  const screenRow = el('div', 'st-row st-grid');
  for (const [label, go] of screens) screenRow.append(button('st-seg', label, go));

  const readout = el('div', 'st-readout');
  const pc = (v) => `${v}%`;
  panel.append(
    head,
    readout,
    section('layout'),
    layoutRow,
    says,
    slider('above', 'above, with choices', pc),
    slider('alone', 'above, with none', pc),
    slider('start', 'text starts', pc),
    slider('middle', 'middle of the block', pc),
    slider('drop', 'choices, how far', pc),
    slider('near', 'text to choices', (v) => `${v}x`),
    slider('low', 'under the choices', pc),
    section('lined up'),
    segments('text', 'text'),
    segments('choices', 'choices'),
    slider('sides', 'side margins', String),
    slider('leading', 'line spacing', String),
    slider('gap', 'between paragraphs', (v) => `${v}x`),
    segments('lists', 'lists'),
    section('go to a screen'),
    screenRow,
  );
  root.append(bar, panel);
  // the panel's keys and presses are its own, never the game's
  for (const kind of ['keydown', 'pointerdown', 'click']) root.addEventListener(kind, (e) => e.stopPropagation());
  document.body.append(root);

  function draw() {
    const at = LAYOUTS.findIndex((l) => l.id === settings.layout);
    const layout = LAYOUTS[at];
    name.textContent = `${at + 1}/${LAYOUTS.length} ${layout.name}`;
    says.textContent = layout.says;
    for (const [id, b] of layoutButtons) b.classList.toggle('on', id === layout.id);
    for (const r of rows.values()) r.draw();
    for (const key of ['above', 'alone', 'start', 'middle', 'drop', 'near', 'low']) rows.get(key).row.hidden = !layout.uses.includes(key);
  }

  function changed() {
    store(settings);
    draw();
    onChange();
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
    settings,
    root,
    read(text) {
      readout.textContent = text ? text.join('\n') : 'no page is open: go to a screen below';
    },
  };
}
