// Draws a View into the page. Builds the elements once, then touches only what changed.
// Gets views and events only; never sees the game object.

import { paintCell } from './palette.js';
import { TEXT } from './text.js';
import { CONFIG } from './config.js';
import { createMarks } from './marks.js';

const LOG_KEEP = 12; // lines kept in #log-lines
const FX_SAFETY_MS = 900; // remove an effect class even if no animationend comes
const SCREEN_SAFETY_MS = 1300;
const SLIDE_SAFETY_MS = 900;
const DIRS = ['n', 'e', 's', 'w'];
const JOLT_FX = ['fx-jolt', 'fx-hurt'];
const COVER_FX = ['fx-death', 'fx-descend'];
// The classes of the sense wave: an open cell the front crosses, one that takes it in, and a
// unit (the toad, the bust), whose icon steps instead: "the individual icon (not the square)".
const WAVE_FX = ['fx-wave', 'fx-absorb', 'fx-wave-icon'];
const CELL_FX = ['fx-hit', 'fx-miss', 'fx-kill', 'fx-observe', 'fx-dig', 'fx-unlock', ...WAVE_FX];

// withMarks: draw the marks round a held or aimed square (marks.js). The marks study
// draws its own, so it turns these off.
// moreMark: the esoteric edition's square for "more", a new version of it each call: given,
// it is set as --more on each item listed as it is made.
// stairs: the edition's way of going up and down stairs (esoteric/stairs.js), made with
// { host, size, num, paint, pixels }; without it, taking stairs blacks the map for two frames.
// pixels: the edition's way of showing a drawing one bit (esoteric/pixels.js): given a
// drawing's svg mask and how many screen pixels it is shown across, the picture to show. A
// drawing on the map is made again whenever the squares change size on the screen.
export function createRenderer(root = document, { marks: withMarks = true, cellPainter = paintCell, size = CONFIG.roomSize, moreMark = null, stairs: makeStairs = null, pixels = null } = {}) {
  const $ = (id) => root.querySelector('#' + id);
  const screen = $('screen');
  const map = $('map');
  const mapHost = map.parentElement; // the grid, its marks and any sliding copy share this box
  const mapField = $('map-field'); // the inset frame of the esoteric room
  const logLines = $('log-lines');
  const invEl = $('inv');
  const invTitle = $('inv-title');
  const invRows = $('inv-rows');
  const eventEl = $('event');
  const eventLines = $('event-lines');
  const eventLinks = $('event-links');
  const eventItems = $('event-items'); // esoteric: things listed under the text, not choices
  const eventMenu = $('btn-event-sys');
  const controls = $('controls');
  const btnContext = $('btn-context');
  const btnSecondary = $('btn-secondary');
  const btnSense = $('btn-sense'); // the main game's page only
  const btnMemories = $('btn-memories'); // the studies' pages: the book, below the room
  const btnMenu = $('btn-menu'); // esoteric: the word menu, at the end of the stat row
  // The main game's box at the end of the abilities' rows, the way to the menu (December 4: "a
  // very simple outline of a rectangle, no irregularities"; December 5: "make the menu box,
  // say menu"): the word in a box, the box drawn by the page at whole screen pixels (drawBox).
  const btnOptions = $('btn-options');
  let boxKey = '';
  const statRow = $('stats');
  const wavesHost = $('waves'); // the main game's page only: where its waves are drawn
  const menuButtons = { inv: $('btn-inv'), psy: $('btn-psy'), act: $('btn-act'), sys: $('btn-sys') };
  const btnWait = $('btn-wait');
  const btnUse = $('btn-use');
  const optButtons = [0, 1, 2, 3].map((i) => root.querySelector(`#options [data-choose="${i}"]`));

  screen.style.setProperty('--room-size', size);
  const cells = buildMap(map, size);
  const lastPaint = new Array(size * size).fill(null);
  // One bit on the screen: how many screen pixels a square is across, and a drawing as the
  // picture for that (or the drawing itself, without the edition's pixels).
  let cellPx = 0;
  const picture = (svg, px = cellPx) => (pixels && svg && px > 0 ? pixels(svg, px) : svg);
  const mores = new WeakMap(); // a listed item -> its square's drawing
  const ratio = () => screen.ownerDocument.defaultView?.devicePixelRatio || 1;
  // a drawing set with the type, `ems` of its line's type across: the square that means more
  // is .75 of it (controls.css)
  const typePicture = (el, svg, ems) => picture(svg, Math.round(parseFloat(el.ownerDocument.defaultView.getComputedStyle(el).fontSize) * ems * ratio()));
  const morePicture = (el, svg) => typePicture(el, svg, 0.75);
  const stats = buildStats(statRow);
  const logEls = new Map(); // Line.id -> { el, text, turn }
  let invKey = null; // what the inventory screen last showed
  let eventKey = null; // what the event panel last showed
  let eventDrawn = { sig: null, texts: [] }; // the open event, and the text of each passage drawn
  let passageTimer = null;
  let sung = null; // the song a page begins with, while it comes and goes (songComes)
  let linksKey = null;
  let roomKey = null;
  let canBlink = false;
  const fx = createFx();
  let slide = null; // { ghost, dirClass, timer }
  let wave = null; // the sense wave while it is going: { els, timer }
  // The trail: the cells of the way a fast move would walk (or is walking), whether it is a
  // fast move's way ahead (route) rather than a drag's, and the cell a drag is aimed at.
  const trail = { els: [], route: false, aimEl: null };
  let lookEl = null; // the cell doing its observing blink
  let shown = null; // the view last drawn
  let lastTurn = null;
  const win = screen.ownerDocument.defaultView;
  const style = win.getComputedStyle(screen);
  const num = (name, fallback) => {
    const n = parseFloat(style.getPropertyValue(name));
    return Number.isFinite(n) ? n : fallback;
  };
  const frameMs = num('--f', 70);
  const passageMs = frameMs * num('--ev-every', 4);
  const paceChoices = screen.ownerDocument.documentElement.dataset.edition === 'esoteric';
  const blinkMs = frameMs * num('--blink-on', 2);
  const blinkEveryMs = frameMs * num('--blink-every', 28);
  const stepMs = frameMs * num('--step-on', 5); // a unit's icon stepping to white and back
  // The times a press on the map runs by. input.js and main.js wait on these, so there is
  // one clock.
  const timing = {
    frameMs,
    graceMs: frameMs * num('--hold-grace', 2), // held this long, the observing blink starts
    lookMs: frameMs * num('--look-on', 4), // the observing blink; held through it, you observe
    stepMs: frameMs * num('--travel-step', 1), // a fast move's step
    slideMs: (frameMs / 2) * size, // a room sliding in: --slide-step, half a frame, a tile
  };
  // A new line in the log blinks in, in frames (--log-* in esoteric/type.css, decision 384).
  // Without them, as in the original, it just appears.
  const logFrames = blinkFrames({
    blinks: num('--log-blinks', 0),
    off: num('--log-off', 0),
    on: num('--log-on', 0),
    starts: num('--log-starts', 1),
  });
  let logBlink = null; // the lines blinking in: { els, t0, timer }
  let logUnseen = []; // lines that went in under an event page, to blink when it closes
  // going up and down stairs, if the edition has its own way (decision 346)
  const stairs = makeStairs ? makeStairs({ host: mapHost, size, num, paint: cellPainter, pixels: (svg) => picture(svg) }) : null;
  // the marks round the square under a finger (--mark-* in style.css)
  const marks = withMarks ? createMarks(mapHost, { size, frameMs, num, dragCorners: !mapField }) : null;
  // The blink: about every two seconds, all in step. An item in the inventory goes white for
  // a couple of frames ("blink"); a unit's icon on the map steps to white and back ("stepping").
  // Nothing blinks while a sense wave is going; when the wave ends the blinking starts
  // again from there, so the first blink comes just after the wave and never during it.
  let blinkOff = null;
  let stepOff = null;
  let blinkNext = null;
  function blinkLoop(wait) {
    clearTimeout(blinkNext);
    blinkNext = setTimeout(() => {
      blinkLoop(blinkEveryMs);
      if (!canBlink || wave || screen.ownerDocument.hidden) return;
      screen.classList.add('blink', 'stepping');
      clearTimeout(blinkOff);
      clearTimeout(stepOff);
      blinkOff = setTimeout(() => screen.classList.remove('blink'), blinkMs);
      stepOff = setTimeout(() => screen.classList.remove('stepping'), stepMs);
    }, wait);
  }
  blinkLoop(blinkEveryMs);
  map.addEventListener('animationend', onWaveCellEnd);

  function draw(view, events = []) {
    if (!view) return;
    events = Array.isArray(events) ? events : [];
    const before = shown;
    shown = view;

    const nextRoom = `${view.depth}:${view.room?.id}:${view.room?.key}`;
    const fresh = nextRoom !== roomKey || events.some((e) => e.type === 'death' || e.type === 'restart');
    if (mapField && (fresh || view.event || view.inv || view.menu)) {
      for (const cls of JOLT_FX) fx.stop(screen, cls);
    }
    if (fresh) {
      stopWave();
      clearTrail();
      dropLook();
      if (marks) marks.clear();
      for (const cell of cells) for (const cls of CELL_FX) fx.stop(cell, cls);
      endSlide();
      if (stairs) stairs.stop();
      roomKey = nextRoom;
    }
    // An event or the inventory takes the map's place: a wave under it is dropped, so
    // none of it is left to finish when the map comes back.
    if (view.event || view.inv) stopWave();
    // and a menu over it, or either, takes the marks away
    if (marks && (view.event || view.inv || view.menu)) marks.clear();
    const room = events.find((e) => e && e.type === 'room' && DIRS.includes(e.dir));
    if (room) startSlide(room.dir);

    // Taking stairs: the map still shows the floor you were on until it is drawn.
    const stairway = stairs ? events.find((e) => e && (e.type === 'descend' || e.type === 'ascend')) : null;
    const oldMap = stairway ? map.cloneNode(true) : null;

    drawLook(view);
    drawMap(view);
    const onStairs = !!oldMap && stairs.play({ oldMap, newMap: map.cloneNode(true), before, after: view, way: stairway.type === 'descend' ? 'down' : 'up' });
    drawLog(view.log, view.fresh, !!view.event);
    drawScreenMode(view);
    drawInv(view.inv);
    drawEvent(view.event);
    if (paceChoices && !view.event && (before?.event || before?.menu?.id !== view.menu?.id)) {
      stopPassages();
      if (view.menu) streamPassages(); // A map menu has no opening paragraph.
    }
    drawEventLinks(view.event, view.menu);
    drawStats(view.stats);
    // the mood, for the waves at the end of the stat row (esoteric/waves.js reads it there)
    setAttr(wavesHost, 'data-mood', Number(view.mood ?? 0).toFixed(3));
    drawButtons(view);
    drawOptions(view.event ? null : view.menu);
    // What can blink: on the map, a unit with something new to observe; in the inventory,
    // an item with something new to inspect. The sense button never blinks.
    const blinkers = view.inv ? view.inv.items : view.cells;
    canBlink = !view.event && !view.menu && Array.isArray(blinkers) && blinkers.some((c) => c && c.more);
    if (!canBlink) screen.classList.remove('blink', 'stepping');

    const died = events.some((e) => e.type === 'death');
    for (const e of events) {
      // The map already shows the entrance after death; the old room's tile effects
      // must not flash unrelated squares there. The screen still jolts and flashes.
      if (!died) cellEffect(e, view);
      // the stairs' own animation takes the place of the black
      if (!(onStairs && (e.type === 'descend' || e.type === 'ascend'))) screenEffect(e);
    }
    if (!died) drawTrail(view, events);
    lastTurn = view.turn;
  }

  // --- map ---

  function inRoom(x, y) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size && y < size;
  }

  // The squares' size on the screen, in its pixels. When it changes (the window, a zoom,
  // another screen), every drawing on the map is made again for it.
  function measure() {
    if (!pixels) return false;
    const across = map.getBoundingClientRect().width / size;
    if (!(across > 0)) return false;
    const px = Math.round(across * ratio());
    if (px === cellPx) return false;
    cellPx = px;
    lastPaint.fill(null);
    return true;
  }
  function remeasure() {
    if (measure() && shown) drawMap(shown);
    if (pixels && eventItems) {
      for (const link of [...eventItems.children, ...eventLines.querySelectorAll('.part-links .link')]) if (mores.has(link)) link.style.setProperty('--more', morePicture(link, mores.get(link)));
    }
    drawBox();
  }
  if (pixels) {
    const Observer = win.ResizeObserver;
    if (Observer) new Observer(remeasure).observe(map);
    win.addEventListener('resize', remeasure);
    let query = null;
    const watchRatio = () => {
      query?.removeEventListener?.('change', onRatio);
      query = win.matchMedia?.(`(resolution: ${ratio()}dppx)`);
      query?.addEventListener?.('change', onRatio);
    };
    function onRatio() {
      watchRatio();
      remeasure();
    }
    watchRatio();
  }

  function drawMap(view) {
    measure();
    const list = Array.isArray(view.cells) ? view.cells : [];
    const p = view.player || { x: -99, y: -99 };
    const env = { look: view.look, px: p.x, py: p.y, key: view.room ? view.room.key : 0, style: view.room?.style ?? null, cells: list, size, turn: view.turn ?? 0 };
    for (let i = 0; i < size * size; i++) {
      const x = i % size;
      const y = (i - x) / size;
      const paint = cellPainter(list[i] || null, x, y, env);
      const last = lastPaint[i];
      const el = cells[i];
      el.classList.toggle('more', !!list[i]?.more);
      if (last?.passage !== paint.passage) {
        if (paint.passage) el.dataset.passage = paint.passage;
        else delete el.dataset.passage;
      }
      if (last?.mask !== paint.mask) {
        // a drawing wider than its square (the closet) is on a square `wide` times as big,
        // centred on its own, over the squares beside it (edition.css)
        if (paint.mask) el.style.setProperty('--drawing', picture(paint.mask, cellPx * (paint.wide ?? 1)));
        else el.style.removeProperty('--drawing');
        el.toggleAttribute('data-drawing', !!paint.mask);
        el.toggleAttribute('data-wide', !!paint.wide);
      }
      if (last?.glints !== paint.glints) {
        // a second drawing that stands over its square's edge (a lantern beside its wall) is on
        // a square `glintsWide` times as big, as a wide drawing is
        if (paint.glints) el.style.setProperty('--glints', picture(paint.glints, cellPx * (paint.glintsWide ?? 1)));
        else el.style.removeProperty('--glints');
        el.toggleAttribute('data-glints', !!paint.glints);
        el.toggleAttribute('data-glints-wide', !!paint.glintsWide);
      }
      if (last?.glintInk !== paint.glintInk) {
        if (paint.glintInk) el.style.setProperty('--glint-ink', paint.glintInk);
        else el.style.removeProperty('--glint-ink');
      }
      if (last?.label !== paint.label) {
        if (paint.label) {
          el.setAttribute('role', 'img');
          el.setAttribute('aria-label', paint.label);
        } else {
          el.removeAttribute('role');
          el.removeAttribute('aria-label');
        }
      }
      if (!last || last.ch !== paint.ch) el.textContent = paint.ch;
      if (!last || last.fg !== paint.fg) el.style.setProperty('--fg', paint.fg);
      if (!last || last.bg !== paint.bg) el.style.setProperty('--bg', paint.bg);
      if (!last || last.bold !== paint.bold) el.classList.toggle('b', !!paint.bold);
      lastPaint[i] = paint;
    }
  }

  function drawLook(view) {
    if (view.look && screen.getAttribute('data-look') !== view.look) screen.setAttribute('data-look', view.look);
    // the lines round the buttons: style.css draws each step
    if (Number.isInteger(view.outlines)) setAttr(screen, 'data-outlines', view.outlines);
  }

  // --- room slide ---

  function startSlide(dir) {
    endSlide();
    const ghost = map.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.className = `map ghost out-${dir}`;
    for (const c of ghost.children) {
      c.className = c.classList.contains('b') ? 'c b' : 'c';
      c.removeAttribute('data-cell');
    }
    mapHost.appendChild(ghost);
    const dirClass = `in-${dir}`;
    map.classList.remove(...DIRS.map((d) => `in-${d}`));
    void map.offsetWidth;
    map.classList.add(dirClass);
    const done = (e) => {
      if (e && e.target !== ghost && e.target !== map) return;
      endSlide();
    };
    ghost.addEventListener('animationend', done);
    map.addEventListener('animationend', onMapSlideEnd);
    slide = { ghost, dirClass, done, timer: setTimeout(endSlide, SLIDE_SAFETY_MS) };
  }

  function onMapSlideEnd(e) {
    if (slide && e.target === map && String(e.animationName || '').startsWith('in-')) endSlide();
  }

  function endSlide() {
    if (!slide) return;
    clearTimeout(slide.timer);
    slide.ghost.removeEventListener('animationend', slide.done);
    if (slide.ghost.parentNode) slide.ghost.parentNode.removeChild(slide.ghost);
    map.removeEventListener('animationend', onMapSlideEnd);
    map.classList.remove(slide.dirClass);
    slide = null;
  }

  // --- effects ---

  function cellEffect(e, view) {
    if (!e) return;
    if (e.type === 'sense') return startWave(e, view);
    if (!inRoom(e.x, e.y)) return;
    const el = cells[e.y * size + e.x];
    // An observation does not blink its cell: the hold before it already did (showLook).
    if (e.type === 'attack') fx.play(el, e.hit ? 'fx-hit' : 'fx-miss', CELL_FX);
    else if (e.type === 'kill') fx.play(el, 'fx-kill', CELL_FX);
    else if (e.type === 'dig') fx.play(el, 'fx-dig', CELL_FX);
    else if (e.type === 'unlock') fx.play(el, 'fx-unlock', CELL_FX);
  }

  // --- the sense wave ---
  // The rules say which cells the sensing reaches and on which step (d), and which of
  // them take it in (absorb). Each cell gets its step as --d and one class; style.css
  // waits d steps and then flashes it, so a front of flat colour moves out a ring a step
  // and the walls hold it a little longer. Sensing again starts it over from nothing.
  // Any other tile effect on a cell takes that cell out of the wave (one to a tile).
  function startWave(e, view) {
    stopWave();
    const list = Array.isArray(e.wave) ? e.wave : [];
    const f = num('--f', 70);
    const step = num('--sense-step', 0.5);
    const on = num('--sense-on', 1);
    const hold = num('--sense-absorb', 4);
    const stepOn = num('--step-on', 5);
    // Asked for less motion: nothing travels. Only your own square flashes.
    const still = !!win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const todo = [];
    let frames = 0; // how long the whole wave lasts
    for (const c of list) {
      if (!c || !inRoom(c.x, c.y) || !(c.d >= 0)) continue;
      if (still && c.d !== 0) continue;
      const i = c.y * size + c.x;
      // a cell you have never seen is drawn as nothing, and stays that way
      const seen = view.cells && view.cells[i];
      if (!seen || seen.state === 'unknown') continue;
      const el = cells[i];
      for (const cls of CELL_FX) fx.stop(el, cls);
      el.style.setProperty('--d', String(c.d));
      const unit = seen.thing?.kind === 'toad' || seen.t === 'statue';
      todo.push([el, unit ? 'fx-wave-icon' : c.absorb ? 'fx-absorb' : 'fx-wave']);
      frames = Math.max(frames, c.d * step + (unit ? stepOn : c.absorb ? hold : on));
    }
    if (!todo.length) return;
    void map.offsetWidth; // reflow, so a wave that was cut short starts again
    for (const [el, cls] of todo) el.classList.add(cls);
    screen.classList.remove('blink', 'stepping');
    // The timer is what ends the wave; it is set a frame past the last cell's last frame.
    wave = { els: todo.map((t) => t[0]), timer: setTimeout(endWave, (frames + 1) * f) };
  }

  // A cell's part in the wave is over: it goes back to being an ordinary cell.
  function onWaveCellEnd(e) {
    if (!WAVE_FX.includes(e.animationName) || !e.target.classList) return;
    e.target.classList.remove(...WAVE_FX);
    e.target.style.removeProperty('--d');
  }

  // Drop the wave at once, wherever it has got to, leaving nothing on the cells.
  function stopWave() {
    if (!wave) return;
    clearTimeout(wave.timer);
    for (const el of wave.els) {
      el.classList.remove(...WAVE_FX);
      el.style.removeProperty('--d');
    }
    wave = null;
  }

  // The wave has run its course: now what it found may blink, starting two frames on.
  function endWave() {
    stopWave();
    blinkLoop(frameMs * 2);
  }

  // --- the trail, as Brogue draws its travel route ---
  // A drag lights the way to the cell under the finger, bright, and marks that cell; main.js
  // says which (showAim, clearAim). A fast move keeps the way still ahead drawn dim, shorter
  // each step. Anything else that takes a turn, or takes the map away, clears it. Only
  // classes change here (style.css draws the wash), so drawMap's painting never fights it.
  function drawTrail(view, events) {
    if (view.event || view.inv || view.menu) return clearTrail();
    let travel = null;
    for (const e of events) if (e && e.type === 'travel') travel = e;
    if (travel) {
      setTrail(travel.path, view);
      trail.route = true;
      return;
    }
    const turned = lastTurn != null && view.turn !== lastTurn;
    if (turned || (trail.route && !view.going)) clearTrail();
  }

  // A drag over (x, y): the way there bright, and the cell marked steady.
  // The square is under the finger, so its corners are marked round it too.
  function showAim(x, y, path) {
    if (!shown || shown.event || shown.inv || shown.menu || !inRoom(x, y)) return clearAim();
    setTrail(path, shown);
    map.classList.add('trail-hot');
    trail.aimEl = cells[y * size + x];
    trail.aimEl.classList.add('aim');
    if (marks) marks.aim(x, y);
  }

  // The drag has nothing to go to: no way, no mark. A fast move's way is left alone.
  function clearAim() {
    if (marks) marks.aim(null, null);
    if (!trail.route) clearTrail();
  }

  // A tap, or letting go of a drag, that goes somewhere: the corners flash round where
  // the finger was, so you see which square it hit.
  function flashAim(x, y) {
    if (!marks || !shown || shown.event || shown.inv || shown.menu || !inRoom(x, y)) return;
    marks.flash(x, y);
  }

  function setTrail(path, view) {
    clearTrail();
    for (const c of Array.isArray(path) ? path : []) {
      if (!c || !inRoom(c.x, c.y)) continue;
      const i = c.y * size + c.x;
      // dark cells too: the way goes through them as if they were open
      cells[i].classList.add('trail');
      trail.els.push(cells[i]);
    }
  }

  function clearTrail() {
    for (const el of trail.els) el.classList.remove('trail');
    trail.els = [];
    trail.route = false;
    if (trail.aimEl) trail.aimEl.classList.remove('aim');
    trail.aimEl = null;
    map.classList.remove('trail-hot');
  }

  // --- the observing blink: a held cell blinks, and when it is done you observe ---

  function showLook(x, y) {
    dropLook();
    if (!inRoom(x, y)) return;
    lookEl = cells[y * size + x];
    fx.play(lookEl, 'fx-observe', CELL_FX);
    // the box closing in round it, as long as the blink
    if (marks) marks.look(x, y, num('--look-on', 4));
  }

  // Let go early, or dragged away: the blink stops at once.
  function dropLook() {
    if (lookEl) fx.stop(lookEl, 'fx-observe');
    lookEl = null;
    if (marks) marks.endLook();
  }

  function screenEffect(e) {
    if (!e) return;
    if (e.type === 'attack' && e.hit) fx.play(screen, e.by === 'player' ? 'fx-jolt' : 'fx-hurt', JOLT_FX);
    else if (e.type === 'death') fx.play(screen, 'fx-death', COVER_FX);
    else if (e.type === 'descend' || e.type === 'ascend' || e.type === 'restart') fx.play(screen, 'fx-descend', COVER_FX);
  }

  // --- log: one list. The lines the latest action said are bright; older ones dim. ---

  function drawLog(log, fresh, covered) {
    const lines = Array.isArray(log) ? log.filter(Boolean).slice(-LOG_KEEP).reverse() : [];
    const freshFrom = Number.isInteger(fresh) ? fresh : lines.length ? lines[0].id : 0;
    const keep = new Set();
    const arrived = []; // the latest action's lines, just gone in

    lines.forEach((line, i) => {
      let rec = logEls.get(line.id);
      if (rec && (rec.text !== line.text || rec.turn !== line.turn)) {
        // Same id but a different line (e.g. a new game restarted the ids).
        rec.el.remove();
        logEls.delete(line.id);
        rec = null;
      }
      if (!rec) {
        const el = logLines.ownerDocument.createElement('div');
        const message = words(line.text);
        // Every line at the reading size; a long one wraps (decision 381).
        el.textContent = line.count > 1 ? TEXT.repeated(message, line.count) : message;
        rec = { el, text: line.text, turn: line.turn, kind: null, link: linkGained(el, line.link) };
        logEls.set(line.id, rec);
        el.className = 'line';
        if (line.id >= freshFrom) arrived.push(el);
      }
      if (rec.kind !== line.kind) {
        if (rec.kind) rec.el.classList.remove(`k-${rec.kind}`);
        rec.el.classList.add(`k-${line.kind}`);
        rec.kind = line.kind;
      }
      // a gained item's name is a way to its page while you have it
      if (rec.link) rec.link.disabled = !line.link.held;
      const now = line.id >= freshFrom;
      rec.el.classList.toggle('now', now);
      rec.el.classList.toggle('old', !now);
      if (logLines.children[i] !== rec.el) logLines.insertBefore(rec.el, logLines.children[i] || null);
      keep.add(line.id);
    });

    for (const [id, rec] of logEls) {
      if (!keep.has(id)) {
        rec.el.remove();
        logEls.delete(id);
      }
    }
    // Lines that go in under an event page (the opening's first line, say) wait to blink
    // until it closes, unless newer ones have come since.
    if (covered) {
      if (arrived.length) {
        stopLogBlink();
        logUnseen = arrived;
      }
      return;
    }
    const blinking = arrived.length ? arrived : logUnseen.filter((el) => el.isConnected && el.classList.contains('now'));
    logUnseen = [];
    if (blinking.length) blinkLog(blinking);
  }

  // New lines blink in together, in hard frames, then stay; a line whose count went up is a
  // new line. Its first frame is set before the page is painted, so it never shows first.
  // The next lines to come end it.
  function blinkLog(els) {
    stopLogBlink();
    if (!logFrames.length) return;
    logBlink = { els, t0: win.performance.now(), timer: null };
    stepLogBlink();
  }

  function stepLogBlink() {
    const b = logBlink;
    if (!b) return;
    const k = Math.floor((win.performance.now() - b.t0) / frameMs);
    if (k >= logFrames.length) return stopLogBlink();
    for (const el of b.els) el.classList.toggle('blink-off', !logFrames[k]);
    b.timer = setTimeout(stepLogBlink, Math.max(0, b.t0 + (k + 1) * frameMs - win.performance.now()));
  }

  function stopLogBlink() {
    if (!logBlink) return;
    clearTimeout(logBlink.timer);
    for (const el of logBlink.els) el.classList.remove('blink-off');
    logBlink = null;
  }

  // --- the inventory: a list in place of the map ---

  // What takes the slab: an event, the inventory, or the game.
  function drawScreenMode(view) {
    const mode = view.event ? 'event' : view.inv ? 'inv' : null;
    if (mode) setAttr(screen, 'data-screen', mode);
    else screen.removeAttribute('data-screen');
  }

  function drawInv(inv) {
    const open = !!inv;
    if (!invEl) return;
    invEl.hidden = !open;
    const items = open && Array.isArray(inv.items) ? inv.items : [];
    const key = open ? JSON.stringify([inv.title, inv.cursor, items]) : '';
    if (key === invKey) return;
    invKey = key;
    setText(invTitle, open && inv.title != null ? String(inv.title) : '');
    while (invRows.firstChild) invRows.removeChild(invRows.firstChild);
    items.forEach((it, i) => {
      const doc = invRows.ownerDocument;
      const row = doc.createElement('div');
      // more: there is something about it you have not inspected; its name blinks
      row.className = (i === inv.cursor ? 'row cursor' : 'row') + (it && it.more ? ' more' : '');
      row.dataset.pick = String(i);
      const name = doc.createElement('span');
      name.className = 'name';
      name.textContent = words(it && it.name);
      const state = doc.createElement('span');
      state.className = 'state';
      state.textContent = words(it && it.state);
      row.appendChild(name);
      row.appendChild(state);
      invRows.appendChild(row);
    });
  }

  // --- an event: its own scrollable text and links, with the system menu below ---

  function stopPassages() {
    clearTimeout(passageTimer);
    passageTimer = null;
    screen.removeAttribute('data-streaming');
  }

  // The first new chunk is already visible. Reveal the rest, `rest`, a chunk (a list of
  // paragraphs) at a time, then the choices, on the same clock. Hidden paragraphs and links
  // reserve their space on the page.
  function streamPassages(rest = []) {
    screen.setAttribute('data-streaming', '');
    for (const chunk of rest) for (const p of chunk) p.style.visibility = 'hidden';
    let i = 0;
    function advance() {
      if (i >= rest.length) return stopPassages();
      for (const p of rest[i++]) p.style.visibility = '';
      passageTimer = setTimeout(advance, passageMs);
    }
    passageTimer = setTimeout(advance, passageMs);
  }

  // The new paragraphs in chunks (November 29: "text should come in more chunky like in terms
  // of timing", "first this", the song, "then this", the three paragraphs under it; "chunky is
  // the format we will use going forward"): a song is one chunk, and the paragraphs between
  // songs another.
  function chunks(passages) {
    const out = [];
    let last = null;
    for (const p of passages) {
      const sung = p.classList.contains('sung');
      if (!out.length || sung !== last) out.push([]);
      out[out.length - 1].push(p);
      last = sung;
    }
    return out;
  }

  // --- the song the game begins with: a line at a time, each in hard steps from black ---
  // (November 30: "ok I kind of like this", his settings in the song study; the numbers are
  // CONFIG.song.) The first line comes by itself, and each after it at a press ("it require
  // user input to go to the next line", December 1). The screen after the title fades in the
  // same way, slower ("then when it goes to the paragraph that should fade in to, but take
  // longer"): all of it at once, and a press brings it all there ("player can tap through
  // that if they want it to load quicker", December 2). All of it is worked out from the
  // clock on every frame.
  const SONG = CONFIG.song;
  const seconds = () => win.performance.now() / 1000;

  // Line `i`, `p` of the way there: under 0 not there, 1 and over all there, and between
  // them one of the steps.
  const takesOf = (a, i) => (Array.isArray(a.takes) ? a.takes[i] : a.takes);

  // How far line `i` is there at `t`: coming from its start, and going from its end (the
  // press that brought the line after it, December 1: "every time you press it fades out the
  // line that came before it"), from however far it had come by then.
  function songLevel(a, i, t) {
    const at = a.starts[i];
    if (at === null) return -1;
    const come = (t - at) / takesOf(a, i);
    const end = a.ends[i];
    if (end === null) return come;
    const had = Math.min(1, Math.max(0, (end - at) / takesOf(a, i)));
    return a.fades > 0 ? had * (1 - (t - end) / a.fades) : -1;
  }
  // When line `i` is done changing: all there, or all gone.
  const settles = (a, i) => (a.starts[i] === null ? Infinity : a.ends[i] === null ? a.starts[i] + takesOf(a, i) : a.ends[i] + a.fades);

  function songStep(a, i, p) {
    const n = SONG.steps;
    const k = p >= 1 ? n : p < 0 ? 0 : Math.floor(p * n);
    if (a.shown[i] === k) return;
    a.shown[i] = k;
    const st = a.els[i].style;
    st.visibility = k ? '' : 'hidden';
    st.opacity = k && k < n ? String(k / n) : '';
  }

  function songFrame() {
    const a = sung;
    if (!a) return;
    if (a.t0 === null) a.t0 = seconds(); // it begins when the page is first shown
    const t = seconds() - a.t0;
    if (a.kind === 'in') {
      const done = a.els.map((el, i) => settles(a, i));
      a.els.forEach((el, i) => songStep(a, i, songLevel(a, i, t)));
      if (t >= Math.max(...done)) {
        a.kind = 'there';
        return;
      }
      // every line begun is done changing, and the next waits for a press: nothing to draw
      if (t >= Math.max(...done.filter((d) => d < Infinity))) return;
    } else if (a.kind === 'out') {
      const gone = t >= a.goes;
      a.els.forEach((el, i) => songStep(a, i, gone ? -1 : 1 - t / a.goes));
      if (gone) {
        a.kind = 'gone';
        a.then();
        if (sung === a) stopSong(); // nothing came in its place: it is there again
        return;
      }
    } else return;
    a.raf = win.requestAnimationFrame(songFrame);
  }

  function stopSong() {
    if (!sung) return;
    win.cancelAnimationFrame(sung.raf);
    sung.els.forEach((el, i) => songStep(sung, i, 1));
    sung = null;
  }

  // The song's lines, `els`, begin to come: the first now, each other at a press (`oneByOne`),
  // or all at once. `takes`: how long each takes, or a list, one for each; `goes`: how long
  // it takes to go at a press, or 0 for at once. `locked`: a press does nothing until it is
  // all there ("the screen is locked until everything is faded in", December 1; nothing is
  // locked since December 2, "player can tap through that"). `fades`:
  // with each line after the first, the one before it goes, taking this long; 0 for not at
  // all. Where there are no frames to draw on, it is there at once.
  // `after`: with them all at once, how long each waits before it begins, or nothing.
  function songComes(els, { oneByOne = true, takes = SONG.takes, goes = SONG.goes, locked = false, fades = 0, after = [] } = {}) {
    stopSong();
    if (!els.length || !win.requestAnimationFrame || !win.performance || !([takes].flat().every((k) => k > 0))) return;
    const starts = els.map((el, i) => (i && oneByOne ? null : after[i] ?? 0));
    const ends = els.map(() => null);
    sung = { els, starts, ends, takes, goes, locked, fades, kind: 'in', t0: null, shown: [], raf: 0, then: null };
    els.forEach((el, i) => songStep(sung, i, -1));
    sung.raf = win.requestAnimationFrame(songFrame);
  }

  // A press while it is coming: the next line begins, and the one before it goes; with
  // every line begun, all of it is done.
  function songNext() {
    const a = sung;
    const t = a.t0 === null ? 0 : seconds() - a.t0;
    const next = a.starts.indexOf(null);
    if (next >= 0) {
      a.starts[next] = t;
      if (a.fades > 0 && next > 0) a.ends[next - 1] = t;
    } else a.t0 = seconds() - Math.max(t, ...a.els.map((el, i) => settles(a, i)));
    win.cancelAnimationFrame(a.raf);
    songFrame();
  }

  // A press when it is all there: it goes, in the same steps, and `then`.
  function songGoes(then) {
    const a = sung;
    a.kind = 'out';
    a.t0 = seconds();
    a.then = then;
    a.raf = win.requestAnimationFrame(songFrame);
  }

  // A press anywhere, or a key, on a screen with no choices: `then` goes on to the next
  // screen ("if there are no options clicking anywhere brings you to the next screen"), once
  // this one is all there. A song still coming brings its next line instead, and one that is
  // all there goes first. After the song comes the title, where a blank screen was ("make the
  // screen go full black immediately", December 1; "for the blank black screen it should say
  // in big letters LIKE LIKE", December 2).
  function goOn(then) {
    if (passageTimer !== null || stairs?.playing()) return;
    if (sung?.kind === 'in') return sung.locked ? undefined : songNext();
    if (sung?.kind === 'there' && sung.goes > 0) return songGoes(then);
    if (sung?.kind === 'there') stopSong();
    if (sung) return; // going
    then();
  }

  function drawEvent(event) {
    if (!eventEl) return;
    if (!event) {
      stopSong();
      eventEl.hidden = true;
      eventKey = null;
      eventDrawn = { sig: null, texts: [] };
      return;
    }
    const lines = Array.isArray(event.lines) ? event.lines.filter(Boolean) : [];
    const key = JSON.stringify([event.id, event.now, lines]);
    if (key === eventKey) return;
    stopPassages();
    stopSong();
    eventKey = key;
    setAttr(eventEl, 'data-id', event.id);
    setAttr(eventEl, 'data-page', event.page ?? '');
    setAttr(eventEl, 'data-color', event.color ?? ''); // the page's colour, by name: a sensed room's, a memory's (edition.css)
    const groups = [];
    for (const l of lines) {
      const n = Number.isInteger(l.passage) && l.passage >= 0 ? l.passage : 0;
      (groups[n] = groups[n] || []).push(l);
    }
    // The same event keeps the passages it already shows still, and brings in only
    // the ones that are new or changed.
    const sig = `${event.id}|${lines.length ? lines[0].text : ''}`;
    const texts = groups.map((group) => JSON.stringify(group || []));
    let from = 0;
    if (!eventEl.hidden && eventDrawn.sig === sig) {
      while (from < texts.length && texts[from] === eventDrawn.texts[from]) from++;
    }
    if (eventEl.hidden) {
      eventEl.hidden = false;
    }
    const doc = eventLines.ownerDocument;
    while (eventLines.firstChild) eventLines.removeChild(eventLines.firstChild);
    // A song's paragraphs are kept together, as wide as its widest line, so the song can stand
    // in the middle of the page with its lines in line at the left.
    let song = null;
    groups.forEach((group, n) => {
      const box = doc.createElement('div');
      box.className = 'passage ' + (n >= event.now ? 'now' : 'old') + (!paceChoices && n >= from ? ' enter' : '');
      // a paragraph that is all song: close under another (a song's lines run together)
      if (group?.length && group.every((l) => l.song)) box.classList.add('sung');
      box.style.setProperty('--k', Math.max(0, n - from));
      box.dataset.n = String(n); // which passage: a choice with a `part` goes under it
      let verse = null;
      for (const l of group || []) {
        const el = doc.createElement('div');
        el.className = l.slot ? 'ev-line slot' : l.title ? 'ev-line title' : 'ev-line';
        if (l.look) el.classList.add(l.look); // the title's: name, version, instructions
        // where a thing you carry is, in brackets (December 1: "sneakers [worn]")
        el.textContent = l.bracket ? `[${words(l.text)}]` : words(l.text);
        if (l.heading) el.classList.add('heading'); // what brought a memory, over it
        // "you gain a new memory": its underlined word opens the memory's page (data-memory)
        if (l.link?.memory) linkGained(el, { name: l.link.name, memory: l.link.memory });
        if (l.song) {
          if (!verse) {
            verse = doc.createElement('div');
            verse.className = 'verse';
            box.appendChild(verse);
          }
          verse.appendChild(el);
        } else {
          verse = null;
          box.appendChild(el);
        }
      }
      if (box.classList.contains('sung')) {
        if (!song) {
          song = doc.createElement('div');
          song.className = 'song';
          eventLines.appendChild(song);
          // the song a page begins with can stand lower, the space its notes took left over it
          if (n === 0 && event.lowered) song.classList.add('lowered');
        }
        song.appendChild(box);
      } else {
        song = null;
        eventLines.appendChild(box);
      }
    });
    if (paceChoices) streamPassages(chunks([...eventLines.querySelectorAll('.passage')].slice(from)).slice(1));
    // the song this page begins with, a line at a time
    const first = paceChoices && event.song && from === 0 ? eventLines.querySelector('.song') : null;
    if (first) songComes([...first.children], { fades: SONG.fades });
    // the screen after it, all at once and slower
    else if (paceChoices && event.fades && from === 0) {
      // just the words "you stir" fast, the rest slower; a press brings all of it there, and
      // the next goes on (December 2: "player can tap through that if they want it to load
      // quicker"; until then "the screen is locked until everything is faded in")
      const els = [...eventLines.querySelectorAll('.passage')];
      const line = els[0]?.querySelector('.ev-line');
      const fast = event.fast ? words(event.fast) : '';
      if (fast && line && line.textContent.startsWith(fast)) {
        const rest = line.textContent.slice(fast.length);
        const parts = [fast, rest].map((text) => {
          const span = doc.createElement('span');
          span.textContent = text;
          return span;
        });
        line.replaceChildren(...parts);
        els.splice(0, 1, ...parts);
      }
      const takes = els.map((el, i) => (fast && i === 0 ? SONG.fast : fast && i === 1 ? SONG.rest : SONG.paragraph));
      // the rest of its first paragraph a while after "you stir" ("there should be a 1 second
      // delay before it starts coming in")
      const after = els.map((el, i) => (fast && i === 1 ? SONG.restAfter : fast && i > 1 ? SONG.paragraphAfter : 0));
      songComes(els, { oneByOne: false, takes, after, goes: 0 });
    }
    eventDrawn = { sig, texts };
    eventLines.scrollTop = from > 0 ? eventLines.scrollHeight : 0;
  }

  function drawEventLinks(event, menu) {
    const choices = event && (menu?.id === 'sys' ? menu : event);
    // a page whose only choice is back or continue shows none: a press anywhere takes it
    const opts = event?.out && choices === event ? [] : choices?.options || [];
    // A choice with a `part` is drawn under that passage, with the things listed there (the
    // psyche's stats, then its memories, each with its more); the rest under all the text, as
    // ever. Those in the text are drawn again whenever the text is.
    const parted = opts.some((o) => Number.isInteger(o?.part));
    const key = JSON.stringify(parted ? [opts, eventKey] : opts);
    if (key !== linksKey) {
      linksKey = key;
      eventLinks.replaceChildren();
      eventItems?.replaceChildren();
      for (const old of eventLines.querySelectorAll('.part-links')) old.remove();
      const parts = new Map();
      const partBox = (n) => {
        if (!parts.has(n)) {
          const passage = eventLines.querySelector(`.passage[data-n="${n}"]`);
          const box = passage ? eventLines.ownerDocument.createElement('div') : null;
          if (box) {
            box.className = 'part-links';
            passage.after(box);
          }
          parts.set(n, box);
        }
        return parts.get(n);
      };
      opts.forEach((o, i) => {
        if (!o) return;
        const link = eventLinks.ownerDocument.createElement('button');
        link.type = 'button';
        link.className = 'link';
        link.dataset.choose = String(i);
        link.dataset.kind = o.kind;
        // what you say aloud is set in capitals (controls.css)
        if (o.said) link.dataset.said = '';
        // set apart from those above it (the menu's options, December 3; nothing since December 4)
        if (o.apart) link.dataset.apart = '';
        // an ability in the star's list, in its colour
        if (o.color) link.dataset.color = o.color;
        link.textContent = o.place ? `${words(o.label)} [${words(o.place)}]` : words(o.label);
        link.disabled = !!o.disabled;
        // Items (and memories) are things in a list, under the text, not choices; the
        // choices, marked with an arrow, come after them (decision 305).
        const part = Number.isInteger(o.part) ? partBox(o.part) : null;
        (part ?? (o.kind === 'item' && eventItems ? eventItems : eventLinks)).appendChild(link);
        // only a memory keeps the square that means more (December 1: "get rid of the squares
        // near given items")
        if (o.kind === 'item' && o.more && moreMark) {
          const mark = moreMark();
          mores.set(link, mark);
          link.dataset.more = '';
          link.style.setProperty('--more', pixels ? morePicture(link, mark) : mark);
        }
      });
      // A page in halves (the attributes over the memories, December 4: "take up 45% of the page
      // each"): each half's passages, and the choices under them, in a box of its own, which the
      // page gives its share of the height (controls.css). `halves`: the passage each begins with.
      if (Array.isArray(event?.halves) && choices === event) {
        // (the choices drawn again over the same text: out of the halves it is already in first)
        for (const old of eventLines.querySelectorAll(':scope > .half')) old.replaceWith(...old.childNodes);
        const boxes = event.halves.map(() => {
          const box = eventLines.ownerDocument.createElement('div');
          box.className = 'half';
          return box;
        });
        let half = 0;
        for (const child of [...eventLines.children]) {
          const n = child.dataset.n == null ? null : Number(child.dataset.n);
          if (n != null) half = Math.max(0, event.halves.findLastIndex((start) => start <= n));
          boxes[half].appendChild(child);
        }
        eventLines.replaceChildren(...boxes);
      }
    }
    for (const link of [...eventLines.querySelectorAll('.part-links .link'), ...(eventItems?.children ?? []), ...eventLinks.children]) {
      link.classList.toggle('cursor', Number(link.dataset.choose) === choices?.cursor);
    }
    nameOnly(eventMenu, TEXT.button.sys);
    eventMenu.classList.toggle('open', !!event && menu?.id === 'sys');
  }

  // --- stats ---

  function drawStats(s) {
    s = s || {};
    setStat(stats.str, s.str);
    setStat(stats.love, s.love);
    const hpKnown = s.hp != null && s.maxHp != null;
    setStat(stats.hp, hpKnown ? `${s.hp}/${s.maxHp}` : null);
    stats.hp.wrap.classList.toggle('hurt', hpKnown && s.hp < s.maxHp);
    stats.hp.wrap.classList.toggle('low', s.hp != null && s.hp <= 1);
    // only the stats the game puts on the row ("the stats can come in and out"); the main
    // game's row gives each a place before the waves' (controls.css): two ("ok there will only
    // be room for 2 options"), unless more come in, when each has an even share
    const bar = s.bar ?? ['str', 'love', 'hp'];
    for (const key of ['str', 'love', 'hp']) stats[key].wrap.hidden = !bar.includes(key);
    if (statRow.parentElement?.id === 'bar') {
      setStyle(statRow, '--stat-tracks', bar.length > 2 ? Array(bar.length).fill('minmax(0, 1fr)').join(' ') : null);
    }
    if (statRow.dataset.menu === 'psy') {
      const values = bar.map((key) => stats[key]).map(({ wrap, v }) =>
        wrap.firstChild.textContent + ' ' + v.textContent
      );
      setAttr(statRow, 'aria-label', [TEXT.button.psyche, ...values].join(', '));
      setAttr(statRow, 'title', TEXT.button.psyche);
    }
  }

  // --- buttons ---

  function drawButtons(view) {
    nameOnly(menuButtons.sys, TEXT.button.sys);
    setText(menuButtons.act, TEXT.button.act);
    setText(menuButtons.psy, TEXT.button.psy);
    // The esoteric edition (it has a second ability's place). Since November 23 its page has
    // no icons at the bottom; the studies' pages still do.
    const esoteric = !!btnSecondary;
    if (btnMemories) {
      nameOnly(btnMemories, TEXT.button.memories);
      setAttr(btnMemories, 'title', TEXT.button.memories);
    }
    setText(btnMenu, TEXT.button.sys);
    if (esoteric) {
      setAttr(menuButtons.act, 'aria-label', TEXT.button.abilities);
      setAttr(menuButtons.act, 'title', TEXT.button.abilities);
      const invLabel = view.inv ? TEXT.menu.back : TEXT.button.inventory;
      setText(menuButtons.inv, view.inv ? invLabel : '');
      setAttr(menuButtons.inv, 'aria-label', invLabel);
      setAttr(menuButtons.inv, 'title', invLabel);
    } else {
      setText(menuButtons.inv, view.inv ? TEXT.menu.back : TEXT.button.inv);
    }
    // The esoteric edition writes wait out, as its list of abilities does.
    setText(btnWait, (esoteric ? TEXT.button.waitName : TEXT.button.wait) ?? '');
    setText(btnUse, TEXT.button.use ?? '');
    // the two labels that are marks, not words: their ink in the middle of the button; the
    // studies' star a little above the middle of wait beside it (December 3: "only the star
    // a little bit higher so its perfectly vertically centered"). The main game's "more" is a
    // word on the line of the words beside it (December 5: "replace the dots with more"), and
    // its menu is a word in a box, the word's ink in the middle of it (drawBox).
    if (!btnOptions) centreInk(menuButtons.act, esoteric ? btnWait : null, esoteric ? STAR_LIFT : 0);
    if (!esoteric) centreInk(btnWait);
    if (btnOptions) {
      let word = btnOptions.firstElementChild;
      if (!word) {
        word = btnOptions.ownerDocument.createElement('span');
        word.className = 'word';
        btnOptions.replaceChildren(word);
      }
      setText(word, TEXT.button.sys);
      btnOptions.removeAttribute('aria-label');
      setAttr(btnOptions, 'title', TEXT.button.sys);
      centreInk(btnOptions);
      drawBox();
    }
    const shortcuts = view.abilities || [];
    // sense, always offered on the map, first on wait's line (December 3)
    if (btnSense) {
      btnSense.hidden = !view.sense;
      setText(btnSense, view.sense?.label ?? '');
      setColor(btnSense, view.sense?.color);
    }
    // each ability in its own colour, by name (December 4: "different abilities should have
    // different colors"); which is which is the game's
    if (esoteric) setColor(btnWait, view.waitColor);
    const ctx = btnSecondary && !view.inv ? shortcuts[0] || {} : shortcuts[0] || view.context || {};
    if (btnSecondary) {
      btnSecondary.hidden = !shortcuts[1];
      setText(btnSecondary, shortcuts[1]?.label);
      setColor(btnSecondary, shortcuts[1]?.color);
      setColor(btnContext, shortcuts[0]?.color);
      if (shortcuts[1]) setAttr(btnSecondary, 'data-ability', shortcuts[1].id);
      else btnSecondary.removeAttribute('data-ability');
      if (shortcuts[0]) setAttr(btnContext, 'data-ability', shortcuts[0].id);
      else btnContext.removeAttribute('data-ability');
      // nothing to do here: the first place stays, empty, so wait never moves
      btnContext.classList.toggle('empty', !ctx.label);
      btnContext.disabled = !ctx.label;
    }
    setText(btnContext, ctx.label == null ? '' : ctx.label);
    if (ctx.id) setAttr(btnContext, 'data-context', ctx.id);
    else btnContext.removeAttribute('data-context');
    // The main game: three rows, the abilities' two in three columns (December 4: "the bottom
    // two rows will house abilities"; December 5: "Sense and wait can be placed how they were
    // before"). Sense and wait always on the first of the
    // abilities' rows, what you can do where you stand always on the second: nothing moves
    // from one to the other. Every word keeps its size ("we should keep things the same
    // size"): one too wide for its column takes two ("if its too big for one it should take
    // over 2 slots at the bottom"), and when the two on a row need more than both, the second
    // is left off it (it is still in the list under ". . .").
    if (btnOptions) {
      fitColumns(btnWait.parentElement, [btnSense, btnWait]);
      fitColumns(btnContext.parentElement, [btnContext, btnSecondary], btnSecondary);
      return;
    }
    // The studies' pages: what you can do where you stand on one line, a second set smaller to
    // fit, down to ROW_FIT_LEAST of its size, and else left off.
    if (btnSecondary) {
      const row = btnSecondary.parentElement;
      row.style.removeProperty('--row-fit');
      if (!btnSecondary.hidden && row.scrollWidth > row.clientWidth + 1) {
        const words = [btnContext, btnSecondary, btnWait].reduce((w, b) => w + (b.parentElement === row && !b.hidden ? b.getBoundingClientRect().width : 0), 0);
        const fit = (words - (row.scrollWidth - row.clientWidth) - 2) / words;
        if (fit >= ROW_FIT_LEAST) row.style.setProperty('--row-fit', fit.toFixed(3));
        if (row.scrollWidth > row.clientWidth + 1) {
          row.style.removeProperty('--row-fit');
          btnSecondary.hidden = true;
        }
      }
    }
  }

  // One of the main game's abilities' rows: its two words in the columns before the last (the
  // first's place the first column, the second's the second), the mark in the last. A word
  // takes as many columns as it needs to end a letter short of the next column; the second
  // starts after the first when the first needs its column. If the second would run into the
  // last column, `drop` is left off; only what can't fit any other way (one word longer than
  // all the words' columns, or a second that can't be left off) is set smaller, down to
  // ROW_FIT_LEAST.
  function fitColumns(row, [first, second], drop = null) {
    row.style.removeProperty('--row-fit');
    for (const el of [first, second]) setStyle(el, 'grid-column', null);
    const shown = (el) => !!el && !el.hidden && !el.classList.contains('empty') && !!el.textContent;
    const cs = win.getComputedStyle(row);
    // where each column starts, and where the last (the mark's) starts
    const lines = [row.getBoundingClientRect().left + (parseFloat(cs.paddingLeft) || 0)];
    for (const w of cs.gridTemplateColumns.split(' ')) lines.push(lines[lines.length - 1] + (parseFloat(w) || 0));
    const slots = Math.max(1, lines.length - 2); // the words' columns: all but the last
    const width = (el) => {
      const r = el.getBoundingClientRect();
      const s = win.getComputedStyle(el);
      return r.width - (parseFloat(s.paddingLeft) || 0) - (parseFloat(s.paddingRight) || 0);
    };
    // how many columns a word needs from the column `from` (counted from 1), more than are
    // left if it runs into the last; and how small it would have to be to end in time
    const need = (el, from) => {
      const w = width(el);
      const letter = w / Math.max(1, el.textContent.length);
      let n = 1;
      while (from + n < lines.length && lines[from - 1] + w + letter > lines[from - 1 + n]) n++;
      return { n, fit: w > 0 ? (lines[slots] - lines[from - 1] - letter) / w : 1 };
    };
    const place = (el, from, n, home) => setStyle(el, 'grid-column', from === home && n === 1 ? null : `${from} / span ${n}`);
    let f = 1;
    let next = 2;
    if (shown(first)) {
      const { n, fit } = need(first, 1);
      if (n > slots) f = Math.min(f, fit);
      place(first, 1, Math.min(n, slots), 1);
      next = Math.max(next, 1 + Math.min(n, slots));
    }
    if (shown(second)) {
      const from = Math.min(next, slots);
      const { n, fit } = need(second, from);
      if (next > slots || from - 1 + n > slots) {
        if (drop === second) second.hidden = true;
        else f = Math.min(f, fit);
      }
      if (!second.hidden) place(second, from, Math.max(1, Math.min(n, slots + 1 - from)), 2);
    }
    if (f < 1) row.style.setProperty('--row-fit', Math.max(ROW_FIT_LEAST, Math.floor(f * 1000) / 1000).toFixed(3));
  }

  // The menu's box: a plain outline one pixel thick, as A Dark Room's buttons are, as tall
  // inside as the ink of the word in it ("make the menu the lettering go up to the top and
  // bottom of the menu button") and as wide as the word and BOX_ROOM of the type's size each
  // side, at whole screen pixels. Its word's ink is in the middle of the button (centreInk), as
  // the box is. The line under the stats is as thick as the old box's was: a ninth of the
  // words' type, in whole screen pixels (controls.css).
  function drawBox() {
    if (!btnOptions) return;
    const word = btnOptions.firstElementChild;
    const cs = win.getComputedStyle(btnOptions);
    const em = parseFloat(cs.fontSize) || 16;
    const r = ratio();
    const k = Math.max(1, Math.round((em * r) / 9));
    const range = word ? btnOptions.ownerDocument.createRange() : null;
    range?.selectNodeContents(word);
    const w = range ? range.getBoundingClientRect().width : 0;
    const ink = inkHeight(cs, word?.textContent ?? '');
    // a 1px line is as many screen pixels as the screen draws for it: whole ones, at least one
    const line = Math.max(1, Math.floor(r + 0.01));
    const wide = Math.round((w + 2 * BOX_ROOM * em) * r) + 2 * line;
    const tall = Math.round(ink * em * r) + 2 * line;
    const key = `${k}|${r}|${wide}|${tall}`;
    if (key === boxKey) return;
    boxKey = key;
    setStyle(btnOptions, '--box-w', `${wide / r}px`);
    setStyle(btnOptions, '--box-h', `${tall / r}px`);
    // a hair over k screen pixels, so it is never rounded down to fewer
    setStyle(controls, '--divider-line', `${(k + 0.05) / r}px`);
  }
  // when a face comes in late (the menu's, on a phone without Times New Roman), measure again
  win.document?.fonts?.addEventListener?.('loadingdone', () => {
    if (!btnOptions) return;
    delete btnOptions.dataset.ink;
    boxKey = '';
    centreInk(btnOptions);
    drawBox();
  });

  function drawOptions(menu) {
    if (menu && menu.id != null) setAttr(controls, 'data-menu', menu.id);
    else controls.removeAttribute('data-menu');

    const opts = menu && Array.isArray(menu.options) ? menu.options : [];
    optButtons.forEach((btn, i) => {
      if (!btn) return;
      const o = opts[i] || null;
      setText(btn, o ? String(o.label ?? '') : '');
      if (o && o.kind) setAttr(btn, 'data-kind', o.kind);
      else btn.removeAttribute('data-kind');
      btn.disabled = !!(o && o.disabled);
      btn.classList.toggle('empty', !o);
      btn.classList.toggle('cursor', !!(o && menu.cursor === i));
    });
  }

  // Ignore presses until the stairs finish or the event choices appear.
  return { draw, timing, showAim, clearAim, flashAim, showLook, dropLook, goOn, busy: () => passageTimer !== null || !!stairs?.playing(), stairs, destroy() {
    stopPassages();
    stopSong();
    if (stairs) stairs.stop();
    clearTimeout(blinkNext);
    if (marks) marks.destroy();
    clearTrail();
    dropLook();
    clearTimeout(stepOff);
    clearTimeout(blinkOff);
    stopWave();
    stopLogBlink();
    map.removeEventListener('animationend', onWaveCellEnd);
    screen.classList.remove('blink');
    endSlide();
  } };
}

// A new log line's blink, frame by frame from when it goes in: true is shown, false is not.
// It shows for `on` frames first if it starts on (1), then `blinks` times off and on; after
// the last frame it stays.
function blinkFrames({ blinks, off, on, starts }) {
  const out = [];
  if (!(blinks > 0) || !(off > 0)) return out;
  if (starts) for (let i = 0; i < on; i++) out.push(true);
  for (let b = 0; b < blinks; b++) {
    for (let i = 0; i < off; i++) out.push(false);
    for (let i = 0; i < on; i++) out.push(true);
  }
  return out;
}

// --- building, once ---

function buildMap(map, size) {
  const doc = map.ownerDocument;
  while (map.firstChild) map.removeChild(map.firstChild);
  const cells = [];
  for (let i = 0; i < size * size; i++) {
    const c = doc.createElement('span');
    c.className = 'c';
    c.dataset.cell = String(i);
    map.appendChild(c);
    cells.push(c);
  }
  return cells;
}

function buildStats(box) {
  const doc = box.ownerDocument;
  // the stats go before what else the row holds of its own (the main game's waves, in its third
  // column), which stays
  const keep = box.querySelector('#waves');
  for (const child of [...box.childNodes]) if (child !== keep) box.removeChild(child);
  const make = (key) => {
    const wrap = doc.createElement('span');
    wrap.className = key === 'hp' ? 'stat hp' : 'stat';
    const k = doc.createElement('span');
    k.className = 'k';
    k.textContent = TEXT.stat[key];
    const v = doc.createElement('span');
    v.className = 'v';
    wrap.appendChild(k);
    wrap.appendChild(v);
    box.insertBefore(wrap, keep);
    return { wrap, v, value: undefined };
  };
  return { str: make('str'), love: make('love'), hp: make('hp') };
}

function setStat(stat, value) {
  if (stat.value === value) return;
  stat.value = value;
  const unknown = value == null;
  stat.v.textContent = unknown ? TEXT.stat.unknown : String(value);
  stat.v.classList.toggle('unknown', unknown);
}

// --- effect classes: add, restart on re-add, remove on animationend or a safety timeout ---

function createFx() {
  const running = new WeakMap(); // el -> Map(cls -> timer)

  function play(el, cls, group = null) {
    const safety = group ? SCREEN_SAFETY_MS : FX_SAFETY_MS;
    let mine = running.get(el);
    if (!mine) {
      mine = new Map();
      running.set(el, mine);
      el.addEventListener('animationend', (e) => onEnd(el, e, group));
    }
    for (const other of group || []) if (other !== cls) stop(el, other);
    if (mine.has(cls)) clearTimeout(mine.get(cls));
    el.classList.remove(cls);
    void el.offsetWidth; // reflow, so the animation starts again
    el.classList.add(cls);
    mine.set(cls, setTimeout(() => stop(el, cls), safety));
  }

  function onEnd(el, e, group) {
    const mine = running.get(el);
    if (!mine || mine.size === 0) return;
    // a quieter version of an effect (for less motion) is named after it, with -still
    const name = String(e.animationName || '').replace(/-still$/, '');
    if (mine.has(name)) return stop(el, name);
    // Screen effects bubble from children and must match by name; an element's own
    // animation with another name ends its only running effect.
    if (!group && e.target === el && mine.size === 1) stop(el, mine.keys().next().value);
  }

  function stop(el, cls) {
    const mine = running.get(el);
    if (mine && mine.has(cls)) {
      clearTimeout(mine.get(cls));
      mine.delete(cls);
    }
    el.classList.remove(cls);
  }

  return { play, stop };
}

// --- small helpers ---

function setText(el, text) {
  text = words(text);
  if (el && el.textContent !== text) el.textContent = text;
}

// Words as the player reads them: with no square brackets ("all the brackets should be
// removed like around cinnamon"). text.js keeps an empty slot in brackets, so the rules can
// tell it is one (it is still drawn in the slot's grey); the screen leaves them off.
function words(text) {
  return text == null ? '' : String(text).replace(/[[\]]/g, '');
}

// A log line that says you gained an item: its name in the line becomes a button, underlined,
// that opens the item's page (data-item, input.js). The button, or null if the name isn't in it.
function linkGained(el, link) {
  const text = el.textContent;
  const name = link && words(link.name);
  const at = name ? text.indexOf(name) : -1;
  if (at < 0) return null;
  const button = el.ownerDocument.createElement('button');
  button.type = 'button';
  button.className = 'gained';
  if (link.memory) button.dataset.memory = link.memory;
  else button.dataset.item = link.key;
  button.textContent = name;
  el.replaceChildren(text.slice(0, at), button, text.slice(at + name.length));
  return button;
}

// The least the actions row's words are set, as a share of their size, to fit two actions.
const ROW_FIT_LEAST = 0.8;
// The room each side of the menu's word in its box, in the type's size (drawBox; A Dark Room's
// buttons have about 0.6 of theirs).
const BOX_ROOM = 0.5;
// How far above the middle of wait the star's middle is, in the type's size (December 3: "a
// little bit higher", then "move the star a little bit down").
const STAR_LIFT = 0.05;

// Put the ink of a short mark ("*", "...") in the middle of its button. A line of type is
// centred by its line, not its ink: Monaco draws "*" high and Menlo near the middle, and
// "..." sits on the baseline in both. So measure the mark in the font the device actually
// uses and give the button --ink-y, how far to move it, in em (style.css pads it by that).
// Given `level`, a button of words in the same row, the mark's ink goes level with the middle
// of their small letters (an "x") instead of the middle of the line.
let inkCanvas = null;
function centreInk(el, level = null, lift = 0) {
  if (!el) return;
  const win = el.ownerDocument.defaultView;
  const cs = win.getComputedStyle(el);
  const ls = level ? win.getComputedStyle(level) : null;
  const key = `${el.textContent}|${cs.fontFamily}|${cs.fontSize}|${ls ? `${ls.fontFamily}|${ls.fontSize}` : ''}`;
  if (el.dataset.ink === key) return;
  el.dataset.ink = key;
  if (!el.textContent) return;
  inkCanvas = inkCanvas || el.ownerDocument.createElement('canvas').getContext('2d');
  if (!inkCanvas) return;
  // where the ink of `text` has its middle, below the middle of the line, in em of that font
  const below = (style, text) => {
    inkCanvas.font = `${style.fontStyle} ${style.fontWeight} 100px ${style.fontFamily}`;
    const m = inkCanvas.measureText(text);
    const parts = [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
    if (!parts.every(Number.isFinite)) return null; // an old browser: leave it on its line
    return (parts[0] - parts[1] + parts[3] - parts[2]) / 2 / 100;
  };
  const mark = below(cs, el.textContent);
  if (mark == null) return;
  // where it should be, in em of its own size: the line's middle, or the middle of the word
  // beside it (the star beside wait, December 3: "the star should be higher")
  const xs = ls ? below(ls, level.textContent || 'x') - lift : null;
  const target = xs == null ? 0 : (xs * parseFloat(ls.fontSize)) / parseFloat(cs.fontSize);
  el.style.setProperty('--ink-y', `${(target - mark).toFixed(3)}em`);
}

// How tall the ink of `text` is in `style`'s face, in em, as the device draws it (the menu's
// box is as tall inside); about an x-height for a word with no tall or deep letters.
function inkHeight(style, text) {
  inkCanvas = inkCanvas || (typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null);
  if (!inkCanvas || !text) return 0.5;
  inkCanvas.font = `${style.fontStyle} ${style.fontWeight} 100px ${style.fontFamily}`;
  const m = inkCanvas.measureText(text);
  const h = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 100;
  return Number.isFinite(h) && h > 0 ? h : 0.5;
}

// A button drawn as a picture (the menu's square): its word is its name, not its text.
function nameOnly(el, name) {
  setText(el, '');
  setAttr(el, 'aria-label', name ?? '');
}

// A colour by name on a button, or none.
function setColor(el, name) {
  if (!el) return;
  if (name) setAttr(el, 'data-color', name);
  else el.removeAttribute('data-color');
}

function setAttr(el, name, value) {
  if (el && el.getAttribute(name) !== String(value)) el.setAttribute(name, value);
}

// A css property on an element, or none (null).
function setStyle(el, name, value) {
  if (!el) return;
  if (value == null) el.style.removeProperty(name);
  else if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
}
