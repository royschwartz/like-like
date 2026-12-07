// Water in a tank, seen from the side, moved by physics (December 4: "let's try a more
// programatic style", "Can you build a 2d real simulation of waves using physics", "then we
// bring it into the game, stylezed if necessary", "let's focus on getting a 2 nice 2d animation
// going. color doesn't matter we can stylize it after"). It is in the game since later that
// day, at the end of the stat row (sea.js shows it there): "I LIKE THESE SETTINGS PUT THEM INTO
// THE GAME". The numbers below that he set on the water study are marked his.
//
// This is a real fluid, in two dimensions (across and up), not a line drawn by rule. The water
// is some thousands of particles that carry its mass and its speed. Each step:
//
// 1. every particle moves on at its own speed;
// 2. particles that have come too close are pushed apart, and none leaves the tank;
// 3. gravity, and whatever is moving the tank, pull on every particle, and their speeds are
//    laid on a grid of cells; a cell with particles in it is water, one without is air;
// 4. the grid is made incompressible: no cell of water may gain or lose water, which is what
//    pressure does (solved a cell at a time, many times over, with air at no pressure, so the
//    water has a free surface);
// 5. the particles take the grid's change of speed back (FLIP), with a little of the grid's own
//    speed (PIC), which is the water's thickness.
//
// Nothing says what a wave is. Rock the tank and the water piles up at one wall, falls back,
// sloshes, stands in humps, throws a crest over when it is thrown hard, breaks into drops, and
// settles by itself when left alone. (The method is Zhu and Bridson's FLIP, in the form Matthias
// Müller teaches in Ten Minute Physics; this code is written here.)
//
// What moves the tank is the other half, `stir`: the tank is rocked from side to side in the
// water's own time, knocked now and then, and, when violent, lumps are driven up from below as
// in a boil. How much of each for a mood, from 0 (placid) to 1 (violent), is `STIR`.
//
// No screen here, and none of the game's dice: it has its own, from a seed. Lengths are metres,
// times seconds. The numbers are Claude's, provisional, but for his.

const AIR = 0;
const WATER_CELL = 1;
const WALL = 2;

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, v) => a + (b - a) * v;

// The tank and its water.
export const WATER = {
  across: 95, // cells across the inside of the tank (his: 80, then 64; 95 since December 5, the picture longer to the left)
  down: 32, // and up
  fill: 0.36, // how much of the tank's height is water, at rest (his: 0.38 before)
  wide: 95 / 64, // metres across; with gravity it sets how fast the water sloshes (a cell is a 64th of a metre, as in his tank)
  gravity: 9.8,
  splash: 0.6, // 1: lively, thin, splashes (all FLIP); 0: thick, slow to move (all PIC) (his: 0.93 before)
  // seconds a step. The game makes a picture every 200 thousandths of a second ("let's set it to
  // 200 ms actually"), which at its speed is 40 of the water's: two steps of this (his own was
  // 16, for a picture every 80; 1 / 120 before that)
  step: 0.02,
  pressure: 16, // times over the grid, making it incompressible
  over: 1.85, // each time a little too far, so it gets there sooner
  apart: 1, // times particles are pushed apart, a step
  loose: 1.05, // how loosely the particles are packed at rest (1: as close as they can be)
  drift: 0.2, // how hard a cell too full of particles pushes them out again
  // how fast the water comes to rest: the part of its speed it loses a second, as against the
  // tank ("the waves I feel like rock too much, they should settle down faster": with none, a
  // slosh rocked on for about a minute of the game's time; with this it swings over once, back
  // once, and is level in about seven seconds)
  rub: 2,
};

// What moves the tank, for a mood: each number as [placid, violent, bend], what it is at mood 0,
// at mood 1, and how it goes between (1: evenly; more: late, most of the change near violent).
export const STIR = {
  // ("playing on my phone it should be much more placid": at the placid end the tank is hardly
  // rocked and hardly blown on now, a twelfth of what it was, and the wind comes in late as the
  // mood rises, so calm water shifts a particle about once a second and a fright still shows)
  rock: [0.0005, 0.04, 2.5], // the tank rocked from side to side: the pull sideways, as a part of gravity (0.0055, bend 2 before)
  rockTime: [0.47, 0.59, 1], // in what time: 1 is the water's own, so it builds; off 1 it fights itself (his: 1, 1 before)
  wander: [0.12, 0.3, 1], // how far the rocking strays from that time, slowly, either way
  second: [0.1, 0.9, 1], // a quicker rocking with it, in the time of the water's three humps (0.3 placid before)
  wind: [0.0015, 0.3, 2.5], // wind on the water, in gusts that raise waves: its push, as a part of gravity (0.022, bend 1.3 before)
  waves: [3, 6, 1], // the shortest waves the wind raises: how many humps from wall to wall
  heave: [0, 0.2, 2], // the tank shaken up and down, as a part of gravity
  knocks: [0, 0.35, 2], // knocks against the tank, a second
  knock: [0.15, 0.7, 1], // how hard one is: the speed it gives the water, metres a second
  lumps: [0, 4, 2.2], // lumps driven up from below, a second, as in a boil
  lump: [0.5, 1.2, 1], // how hard: the speed it gives the water over it
};

export function stirFor(mood) {
  const m = clamp(mood);
  const s = {};
  for (const [name, [placid, violent, bend]] of Object.entries(STIR)) s[name] = mix(placid, violent, m ** bend);
  return s;
}

// Dice of its own, from a seed (mulberry32).
export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(seed, i, k) {
  let h = (seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// A number from 0 to 1 that changes smoothly as `x` goes on.
function wandering(seed, kind, x) {
  const i = Math.floor(x);
  const u = x - i;
  return mix(hash(seed, i, kind), hash(seed, i + 1, kind), u * u * (3 - 2 * u));
}

export class Water {
  constructor(set = {}, seed = 1) {
    const o = (this.o = { ...WATER, ...set });
    o.across = Math.max(8, Math.round(o.across));
    o.down = Math.max(4, Math.round(o.down));
    // the grid: the inside of the tank and a wall one cell thick all round
    const nx = (this.nx = o.across + 2);
    const ny = (this.ny = o.down + 2);
    const h = (this.h = o.wide / o.across); // a cell's side
    const r = (this.r = 0.3 * h); // a particle's radius
    const cells = nx * ny;
    this.u = new Float32Array(cells); // speed across, on each cell's left side
    this.v = new Float32Array(cells); // speed up, on each cell's lower side
    this.du = new Float32Array(cells);
    this.dv = new Float32Array(cells);
    this.prevU = new Float32Array(cells);
    this.prevV = new Float32Array(cells);
    this.open = new Float32Array(cells); // 0 wall, 1 not
    this.type = new Int8Array(cells);
    this.dens = new Float32Array(cells); // particles about each cell
    this.blow = new Float32Array(nx); // a pull sideways that differs across the tank (the wind), by column of cells
    this.press = new Float32Array(cells); // the pressure found last step, to begin the next from
    for (let i = 0; i < nx; i++) {
      // (the roof is no wall to the pressure: water thrown against a wall it cannot leave would
      // hang there, as it never does; it is stopped at the roof and falls back)
      for (let j = 0; j < ny; j++) this.open[i * ny + j] = i === 0 || i === nx - 1 || j === 0 ? 0 : 1;
    }

    // the water at rest: particles packed like oranges, from the floor up to the fill
    const dx = 2 * r * o.loose;
    const dy = (Math.sqrt(3) / 2) * dx;
    this.rest = (h * h) / (dx * dy); // particles to a cell, in still water
    const left = h + r;
    const right = (nx - 1) * h - r;
    const floor = h + r;
    this.level = clamp(o.fill, 0.04, 0.92) * o.down * h; // the water's depth at rest
    const cols = Math.floor((right - left) / dx) + 1;
    const rows = Math.max(1, Math.round((this.level - r) / dy) + 1);
    const n = (this.n = cols * rows);
    this.pos = new Float32Array(2 * n);
    this.vel = new Float32Array(2 * n);
    const roll = dice(seed);
    let p = 0;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        this.pos[p++] = Math.min(right, left + dx * i + (j % 2 ? r : 0)) + (roll() - 0.5) * r * 0.2;
        this.pos[p++] = floor + dy * j;
      }
    }

    // for finding a particle's neighbours: a coarser grid of what is in each of its cells
    this.pInv = 1 / (2.2 * r);
    this.pnx = Math.floor(nx * h * this.pInv) + 1;
    this.pny = Math.floor(ny * h * this.pInv) + 1;
    this.count = new Int32Array(this.pnx * this.pny);
    this.first = new Int32Array(this.pnx * this.pny + 1);
    this.ids = new Int32Array(n);
    this.cellOf = new Int32Array(n);
    this.wet = new Int32Array(cells); // the cells that are water now, and how many
    this.wets = 0;
    this.time = 0;
  }

  // How fast the water sloshes of itself: the rate (radians a second) at which it stands in `n`
  // half-waves from wall to wall. Real water's: w² = g k tanh(k d), k = n π / the tank's width.
  sloshRate(n = 1) {
    const k = (n * Math.PI) / this.o.wide;
    return Math.sqrt(this.o.gravity * k * Math.tanh(k * this.level));
  }

  // One step on: `ax`, `ay` are what is pulling on the water besides gravity (the tank moving).
  step(ax = 0, ay = 0) {
    const dt = this.o.step;
    this.move(dt);
    this.pushApart(this.o.apart);
    this.keepIn();
    this.pull(dt, ax, ay - this.o.gravity);
    this.transfer(true, 0);
    this.count_();
    this.squeeze(this.o.pressure, dt);
    this.transfer(false, this.o.splash);
    this.time += dt;
  }

  // Each particle goes on at its own speed: the speed pressure left it with last step, by which
  // no water is lost, so still water stays exactly still.
  move(dt) {
    const { pos, vel, n } = this;
    for (let p = 0; p < 2 * n; p++) pos[p] += vel[p] * dt;
  }

  // Gravity and whatever moves the tank pull on every particle; and the water rubs against the
  // tank, which takes a part of its speed (`rub`), so a slosh dies down.
  pull(dt, ax, ay) {
    const { vel, pos, n, blow, nx } = this;
    const invH = 1 / this.h;
    const keeps = Math.exp(-this.o.rub * dt);
    for (let p = 0; p < n; p++) {
      let i = Math.floor(pos[2 * p] * invH);
      i = i < 0 ? 0 : i >= nx ? nx - 1 : i;
      vel[2 * p] = vel[2 * p] * keeps + (ax + blow[i]) * dt;
      vel[2 * p + 1] = vel[2 * p + 1] * keeps + ay * dt;
    }
  }

  pushApart(times) {
    const { pos, n, pInv, pnx, pny, count, first, ids, cellOf } = this;
    count.fill(0);
    for (let p = 0; p < n; p++) {
      let xi = Math.floor(pos[2 * p] * pInv);
      let yi = Math.floor(pos[2 * p + 1] * pInv);
      xi = xi < 0 ? 0 : xi >= pnx ? pnx - 1 : xi;
      yi = yi < 0 ? 0 : yi >= pny ? pny - 1 : yi;
      const c = xi * pny + yi;
      cellOf[p] = c;
      count[c]++;
    }
    let sum = 0;
    const cells = pnx * pny;
    for (let c = 0; c < cells; c++) {
      sum += count[c];
      first[c] = sum;
    }
    first[cells] = sum;
    for (let p = 0; p < n; p++) ids[--first[cellOf[p]]] = p;
    const least = 2 * this.r;
    const least2 = least * least;
    for (let t = 0; t < times; t++) {
      for (let p = 0; p < n; p++) {
        let px = pos[2 * p];
        let py = pos[2 * p + 1];
        // (its cell as it was when the grid was made: near enough, and the same for all)
        const c = cellOf[p];
        const pyi = c % pny;
        const pxi = (c - pyi) / pny;
        const x0 = pxi > 0 ? pxi - 1 : 0;
        const x1 = pxi < pnx - 1 ? pxi + 1 : pnx - 1;
        const y0 = pyi > 0 ? pyi - 1 : 0;
        const y1 = pyi < pny - 1 ? pyi + 1 : pny - 1;
        for (let xi = x0; xi <= x1; xi++) {
          // the cells of one column are one after another in `ids`
          const from = first[xi * pny + y0];
          const to = first[xi * pny + y1 + 1];
          for (let k = from; k < to; k++) {
            const q = ids[k];
            if (q <= p) continue; // each pair once
            const ex = pos[2 * q] - px;
            const ey = pos[2 * q + 1] - py;
            const d2 = ex * ex + ey * ey;
            if (d2 > least2 || d2 === 0) continue;
            const d = Math.sqrt(d2);
            const s = (0.5 * (least - d)) / d;
            px -= ex * s;
            py -= ey * s;
            pos[2 * q] += ex * s;
            pos[2 * q + 1] += ey * s;
          }
        }
        pos[2 * p] = px;
        pos[2 * p + 1] = py;
      }
    }
  }

  keepIn() {
    const { pos, vel, n, h, r, nx, ny } = this;
    const x0 = h + r;
    const x1 = (nx - 1) * h - r;
    const y0 = h + r;
    const y1 = (ny - 1) * h - r;
    for (let p = 0; p < n; p++) {
      const x = pos[2 * p];
      const y = pos[2 * p + 1];
      if (x < x0) {
        pos[2 * p] = x0;
        vel[2 * p] = 0;
      } else if (x > x1) {
        pos[2 * p] = x1;
        vel[2 * p] = 0;
      }
      if (y < y0) {
        pos[2 * p + 1] = y0;
        vel[2 * p + 1] = 0;
      } else if (y > y1) {
        pos[2 * p + 1] = y1;
        vel[2 * p + 1] = 0;
      }
    }
  }

  // How many particles are about each cell's middle.
  count_() {
    const { pos, n, h, nx, ny, dens } = this;
    const invH = 1 / h;
    const h2 = 0.5 * h;
    const xMost = (nx - 1) * h;
    const yMost = (ny - 1) * h;
    dens.fill(0);
    for (let p = 0; p < n; p++) {
      let x = pos[2 * p];
      let y = pos[2 * p + 1];
      x = x < h ? h : x > xMost ? xMost : x;
      y = y < h ? h : y > yMost ? yMost : y;
      const x0 = Math.floor((x - h2) * invH);
      const tx = (x - h2 - x0 * h) * invH;
      const x1 = Math.min(x0 + 1, nx - 2);
      const y0 = Math.floor((y - h2) * invH);
      const ty = (y - h2 - y0 * h) * invH;
      const y1 = Math.min(y0 + 1, ny - 2);
      const sx = 1 - tx;
      const sy = 1 - ty;
      if (x0 < nx && y0 < ny) dens[x0 * ny + y0] += sx * sy;
      if (x1 < nx && y0 < ny) dens[x1 * ny + y0] += tx * sy;
      if (x1 < nx && y1 < ny) dens[x1 * ny + y1] += tx * ty;
      if (x0 < nx && y1 < ny) dens[x0 * ny + y1] += sx * ty;
    }
  }

  // The particles' speeds to the grid, or the grid's back to the particles.
  transfer(toGrid, flip) {
    const { nx, ny, h, pos, vel, type, open, n } = this;
    const invH = 1 / h;
    const h2 = 0.5 * h;
    const xMost = (nx - 1) * h;
    const yMost = (ny - 1) * h;
    if (toGrid) {
      this.du.fill(0);
      this.dv.fill(0);
      this.u.fill(0);
      this.v.fill(0);
      for (let c = 0; c < nx * ny; c++) type[c] = open[c] === 0 ? WALL : AIR;
      for (let p = 0; p < n; p++) {
        let xi = Math.floor(pos[2 * p] * invH);
        let yi = Math.floor(pos[2 * p + 1] * invH);
        xi = xi < 0 ? 0 : xi >= nx ? nx - 1 : xi;
        yi = yi < 0 ? 0 : yi >= ny ? ny - 1 : yi;
        const c = xi * ny + yi;
        if (type[c] === AIR) type[c] = WATER_CELL;
      }
      let wets = 0;
      for (let c = 0; c < nx * ny; c++) if (type[c] === WATER_CELL) this.wet[wets++] = c;
      this.wets = wets;
    }
    for (let part = 0; part < 2; part++) {
      const dx = part === 0 ? 0 : h2;
      const dy = part === 0 ? h2 : 0;
      const f = part === 0 ? this.u : this.v;
      const prevF = part === 0 ? this.prevU : this.prevV;
      const d = part === 0 ? this.du : this.dv;
      const beside = part === 0 ? ny : 1;
      for (let p = 0; p < n; p++) {
        let x = pos[2 * p];
        let y = pos[2 * p + 1];
        x = x < h ? h : x > xMost ? xMost : x;
        y = y < h ? h : y > yMost ? yMost : y;
        const x0 = Math.min(Math.floor((x - dx) * invH), nx - 2);
        const tx = (x - dx - x0 * h) * invH;
        const x1 = Math.min(x0 + 1, nx - 2);
        const y0 = Math.min(Math.floor((y - dy) * invH), ny - 2);
        const ty = (y - dy - y0 * h) * invH;
        const y1 = Math.min(y0 + 1, ny - 2);
        const sx = 1 - tx;
        const sy = 1 - ty;
        const d0 = sx * sy;
        const d1 = tx * sy;
        const d2 = tx * ty;
        const d3 = sx * ty;
        const c0 = x0 * ny + y0;
        const c1 = x1 * ny + y0;
        const c2 = x1 * ny + y1;
        const c3 = x0 * ny + y1;
        if (toGrid) {
          const pv = vel[2 * p + part];
          f[c0] += pv * d0;
          d[c0] += d0;
          f[c1] += pv * d1;
          d[c1] += d1;
          f[c2] += pv * d2;
          d[c2] += d2;
          f[c3] += pv * d3;
          d[c3] += d3;
        } else {
          // only what has water on one side of it counts
          const w0 = type[c0] !== AIR || type[c0 - beside] !== AIR ? d0 : 0;
          const w1 = type[c1] !== AIR || type[c1 - beside] !== AIR ? d1 : 0;
          const w2 = type[c2] !== AIR || type[c2 - beside] !== AIR ? d2 : 0;
          const w3 = type[c3] !== AIR || type[c3 - beside] !== AIR ? d3 : 0;
          const w = w0 + w1 + w2 + w3;
          if (w > 0) {
            const pic = (w0 * f[c0] + w1 * f[c1] + w2 * f[c2] + w3 * f[c3]) / w;
            const change = (w0 * (f[c0] - prevF[c0]) + w1 * (f[c1] - prevF[c1]) + w2 * (f[c2] - prevF[c2]) + w3 * (f[c3] - prevF[c3])) / w;
            vel[2 * p + part] = (1 - flip) * pic + flip * (vel[2 * p + part] + change);
          }
        }
      }
      if (toGrid) {
        for (let c = 0; c < f.length; c++) if (d[c] > 0) f[c] /= d[c];
      }
    }
    if (toGrid) {
      // nothing goes through a wall. (What the grid had before this is kept as the speeds
      // "before pressure", so a particle against a wall loses what it had toward the wall, as it
      // loses anything else pressure takes; without this the water at the floor never rests.)
      const { u, v } = this;
      this.prevU.set(u);
      this.prevV.set(v);
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < ny; j++) {
          const c = i * ny + j;
          const wall = open[c] === 0;
          if (wall || (i > 0 && open[c - ny] === 0)) u[c] = 0;
          if (wall || (j > 0 && open[c - 1] === 0)) v[c] = 0;
        }
      }
    }
  }

  // Pressure: no cell of water gains or loses water. Each cell in turn lets out through its
  // open sides whatever it has gained, over and over until none has gained anything. It starts
  // from the pressure it found last step, which is nearly this step's (in still water, exactly:
  // the weight of the water above), so a few times over is enough.
  squeeze(times, dt) {
    const { ny, u, v, open, dens, rest, h, wet, wets, press, type } = this;
    const { over, drift } = this.o;
    const cells = press.length;
    for (let c = 0; c < cells; c++) if (type[c] !== WATER_CELL) press[c] = 0;
    // a cell too full of particles lets a little out, or the water would sink into itself
    const out = rest > 0 ? (drift * 0.35 * h) / dt / rest : 0;
    const extra = this.du; // (free now: the grid has its speeds)
    const share = this.dv; // 1 over a cell's open sides
    for (let k = 0; k < wets; k++) {
      const c = wet[k];
      // (and one too empty, with water all round it, draws a little in, or water thrown about
      // would lie looser than it was and the tank slowly fill)
      const full = dens[c] - rest;
      if (out === 0) extra[c] = 0;
      else if (full > 0) extra[c] = out * full;
      else extra[c] = type[c - 1] !== AIR && type[c + 1] !== AIR && type[c - ny] !== AIR && type[c + ny] !== AIR ? out * Math.max(full, -0.5 * rest) : 0;
      const s = open[c - ny] + open[c + ny] + open[c - 1] + open[c + 1];
      share[c] = s > 0 ? 1 / s : 0;
      // last step's pressure, to begin with
      const p = press[c] * dt;
      if (p !== 0) {
        u[c] -= open[c - ny] * p;
        u[c + ny] += open[c + ny] * p;
        v[c] -= open[c - 1] * p;
        v[c + 1] += open[c + 1] * p;
      }
    }
    const perDt = 1 / dt;
    for (let t = 0; t < times; t++) {
      for (let k = 0; k < wets; k++) {
        const c = wet[k];
        const right = c + ny;
        const top = c + 1;
        const p = (extra[c] - (u[right] - u[c] + v[top] - v[c])) * share[c] * over;
        press[c] += p * perDt;
        u[c] -= open[c - ny] * p;
        u[right] += open[right] * p;
        v[c] -= open[c - 1] * p;
        v[top] += open[top] * p;
      }
    }
  }

  // Push the water within `radius` of a place inside the tank (metres from its left wall and
  // its floor): the speed given, most at the middle, none at the edge.
  push(x, y, radius, dvx, dvy) {
    const { pos, vel, n, h } = this;
    const cx = x + h;
    const cy = y + h;
    const r2 = radius * radius;
    for (let p = 0; p < n; p++) {
      const ex = pos[2 * p] - cx;
      const ey = pos[2 * p + 1] - cy;
      const d2 = ex * ex + ey * ey;
      if (d2 >= r2) continue;
      const w = (1 - d2 / r2) ** 2;
      vel[2 * p] += dvx * w;
      vel[2 * p + 1] += dvy * w;
    }
  }

  // How much the water is moving: the mean of its particles' speed squared.
  stirred() {
    const { vel, n } = this;
    let sum = 0;
    for (let p = 0; p < 2 * n; p++) sum += vel[p] * vel[p];
    return sum / n;
  }

  // The water as a picture, `px` pixels to a cell: for each pixel how much water is about it
  // (1 inside the water, about a half at its edge, 0 in the air) and how fast that water goes.
  // `smooth` is how far a particle is felt, in cells. Row 0 is the top.
  picture(px = 2, smooth = 1.2, into = null) {
    const { pos, vel, n, h, o } = this;
    const across = o.across * px;
    const down = o.down * px;
    const size = across * down;
    const pic = into && into.across === across && into.down === down ? into : { across, down, ink: new Float32Array(size), fast: new Float32Array(size) };
    const { ink, fast } = pic;
    if (pic.reach !== smooth * px) {
      pic.reach = smooth * px;
      pic.inX = within(across, pic.reach, 0.3 * px);
      pic.inY = within(down, pic.reach, 0.3 * px);
    }
    ink.fill(0);
    fast.fill(0);
    const R = smooth * px;
    const R2 = R * R;
    const scale = px / h;
    for (let p = 0; p < n; p++) {
      const fx = (pos[2 * p] - h) * scale;
      const fy = down - (pos[2 * p + 1] - h) * scale;
      const speed = Math.hypot(vel[2 * p], vel[2 * p + 1]);
      const a0 = Math.max(0, Math.ceil(fx - R - 0.5));
      const a1 = Math.min(across - 1, Math.floor(fx + R - 0.5));
      const b0 = Math.max(0, Math.ceil(fy - R - 0.5));
      const b1 = Math.min(down - 1, Math.floor(fy + R - 0.5));
      for (let b = b0; b <= b1; b++) {
        const ey = b + 0.5 - fy;
        for (let a = a0; a <= a1; a++) {
          const ex = a + 0.5 - fx;
          const d2 = ex * ex + ey * ey;
          if (d2 >= R2) continue;
          const w1 = 1 - d2 / R2;
          const w = w1 * w1;
          ink[b * across + a] += w;
          fast[b * across + a] += w * speed;
        }
      }
    }
    // what a pixel deep in still water gets: particles to a square metre, by a particle's reach
    const deep = ((Math.PI * smooth * smooth) / 3) * this.rest;
    const { inX, inY } = pic;
    for (let b = 0; b < down; b++) {
      for (let a = 0; a < across; a++) {
        const c = b * across + a;
        if (ink[c] > 0) fast[c] /= ink[c];
        ink[c] /= deep * inX[a] * inY[b];
      }
    }
    return pic;
  }
}

// For each of `n` pixels in a row between two walls: how much of a particle's reach about that
// pixel is inside the tank (1 in the open; about a half hard against a wall, where particles
// are on one side of it only). Particles come no nearer a wall than `inset`.
function within(n, reach, inset) {
  const whole = (5 * Math.PI) / 16; // all of it: the sum of (1 - x²)^2.5 from -1 to 1
  const part = (s) => {
    if (s >= 1) return 1;
    if (s <= -1) return 0;
    const steps = 48;
    let sum = 0;
    for (let k = 0; k < steps; k++) {
      const x = -s + ((k + 0.5) / steps) * (1 + s);
      sum += (1 - x * x) ** 2.5;
    }
    return (sum * (1 + s)) / steps / whole;
  };
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.max(0.3, part((i + 0.5 - inset) / reach) * part((n - inset - (i + 0.5)) / reach));
  return out;
}

// The one bit picture of the water: each particle a pixel, and only the highest of them ("try
// to do it with 1 bit particles", "only the highest particles should be visible", "gradually
// less dense as we go towards the bottom", and then "the pixels at the sides should taper like
// they do at the bottom and also the pixels at the top, taper everywhere"). `pic` is the
// water's smooth picture (`picture`), which says where the water is. Every particle has a
// chance of showing, which is the least at the edges of what shows and 1 in its middle:
//   - from the top of the water down: none at the very top, rising to all over `rise` cells
//     (0: all of them at once);
//   - below `deep` cells of water, thinning out to none over `thin` cells (0: they stop at
//     once);
//   - from each side of the part of the picture that is shown (`from` to `to`, in pixels; the
//     whole of it if not given): none at the very edge, rising to all over `side` cells (0: no
//     thinning at the sides). A particle outside that part shows as if there were no sides.
// `bend` is how each thins (1: evenly; more: most of them gone early, a few lasting far out).
// A particle in the air, a drop, has the chance of one at the very top. Which particles show
// is fixed, one by one, so nothing flickers: each has a number of its own, and shows while its
// chance is above it. `edge`: how much water must be about a pixel for it to be water. Returns
// a byte for each of the picture's pixels, 1 where a particle shows (kept on `pic`, and used
// again).
export function highest(water, pic, { edge = 0.45, px = 1, deep = 1, thin = 0, bend = 1, rise = 0, side = 0, from = 0, to = pic.across } = {}) {
  const { across, down, ink } = pic;
  const size = across * down;
  const mask = pic.mask && pic.mask.length === size ? pic.mask : (pic.mask = new Uint8Array(size));
  mask.fill(0);
  const { pos, n, h } = water;
  const scale = px / h;
  const most = Math.max(1, Math.round(deep * px));
  const gone = thin * px;
  const up = rise * px;
  const edgeways = side * px;
  // how many pixels of water are over each pixel (none: air), going by the smooth picture
  const under = pic.under && pic.under.length === size ? pic.under : (pic.under = new Uint16Array(size));
  for (let a = 0; a < across; a++) {
    let count = 0;
    for (let b = 0; b < down; b++) {
      const c = b * across + a;
      if (ink[c] <= edge) count = 0;
      else count++;
      under[c] = count;
    }
  }
  // each particle's own number, from 0 to 1, always the same
  let own = pic.own && pic.own.length === n ? pic.own : null;
  if (!own) {
    own = pic.own = new Float32Array(n);
    for (let p = 0; p < n; p++) {
      let k = Math.imul(p + 1, 0x9e3779b1) >>> 0;
      k = Math.imul(k ^ (k >>> 16), 0x7feb352d);
      k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
      own[p] = ((k ^ (k >>> 16)) >>> 0) / 4294967296;
    }
  }
  // the chances that depend only on how deep a pixel is, or only on how far across: worked out once
  const byDepth = pic.byDepth && pic.byDepth.length === down + 1 ? pic.byDepth : (pic.byDepth = new Float32Array(down + 1));
  for (let d = 0; d <= down; d++) {
    const at = Math.max(1, d); // (a drop in the air is as the very top)
    let chance = up > 0 ? Math.min(1, (at - 0.5) / up) ** bend : 1;
    const over = at - most; // pixels below where they all show
    if (over > 0) chance *= over < gone ? (1 - over / gone) ** bend : 0;
    byDepth[d] = chance;
  }
  const byPlace = pic.byPlace && pic.byPlace.length === across ? pic.byPlace : (pic.byPlace = new Float32Array(across));
  for (let a = 0; a < across; a++) {
    const inside = Math.min(a + 0.5 - from, to - (a + 0.5));
    byPlace[a] = edgeways > 0 && inside > 0 ? Math.min(1, inside / edgeways) ** bend : 1;
  }
  for (let p = 0; p < n; p++) {
    const a = Math.floor((pos[2 * p] - h) * scale);
    const b = Math.floor(down - (pos[2 * p + 1] - h) * scale);
    if (a < 0 || a >= across || b < 0 || b >= down) continue;
    const c = b * across + a;
    if (own[p] < byDepth[under[c]] * byPlace[a]) mask[c] = 1;
  }
  return mask;
}

// --- what moves the tank ---

const MOST = 10; // no shorter waves from the wind than this many humps

export function newStir(seed = 1) {
  return { seed: seed >>> 0, roll: dice((seed ^ 0x51ed270b) >>> 0), t: 0, turn: [0, 0, 0], gust: new Float64Array(MOST + 1), pulses: [] };
}

// A knock against the tank: the water is given `speed` sideways (and a little up or down)
// over a moment.
export function knock(st, speed, side = st.roll() < 0.5 ? -1 : 1) {
  const lasts = 0.07;
  st.pulses.push({ left: lasts, ax: (side * speed) / lasts, ay: ((st.roll() - 0.5) * speed * 0.6) / lasts });
}

// The tank's movement over the next step of `water`, in a mood: the pull on the water, { ax, ay }.
// Lumps from below are pushed into the water here.
export function stir(st, mood, water) {
  const s = stirFor(mood);
  const dt = water.o.step;
  const g = water.o.gravity;
  // The numbers are for a tank a metre long. A longer one holds as many more waves of the same
  // length: where a metre stands in `n` humps, this tank stands in `span(n)`.
  const long = water.o.wide;
  const span = (n) => Math.max(1, Math.round(n * long));
  st.t += dt;
  let ax = 0;
  let ay = 0;

  // rocked from side to side, in the water's own time or near it: the long slosh (one
  // half-wave from wall to wall), and a quicker one with it (three)
  const kinds = [1, 3];
  for (let k = 0; k < kinds.length; k++) {
    const stray = 2 * wandering(st.seed, 10 + k, st.t * 0.13 + k * 3.7) - 1;
    st.turn[k] += dt * water.sloshRate(span(kinds[k])) * s.rockTime * (1 + s.wander * stray);
    const now = 0.35 + 1.3 * wandering(st.seed, 20 + k, st.t * 0.09 + k * 5.1); // it swells and dies down
    ax += g * s.rock * (k === 0 ? 1 : s.second) * now * Math.sin(st.turn[k]);
  }
  // the wind: it pushes the water along, one way here and the other way there, in the pattern
  // and the time of each kind of wave the tank can hold (two humps, three, and on), each gust
  // swelling and dying down by itself. So waves rise and fall where they stand, never the same.
  const { blow, nx, h } = water;
  blow.fill(0);
  if (s.wind > 0) {
    const most = Math.min(MOST, Math.ceil(s.waves));
    for (let n = 2; n <= most; n++) {
      const stray = 2 * wandering(st.seed, 30 + n, st.t * 0.11 + n * 2.3) - 1;
      const m = span(n);
      st.gust[n] += dt * water.sloshRate(m) * (1 + s.wander * stray);
      const swell = wandering(st.seed, 50 + n, st.t * 0.17 + n * 6.1);
      // (the shortest comes in little by little as the number of kinds goes up)
      const push = g * s.wind * clamp(s.waves - n + 1) * (swell * swell * 2) * Math.sin(st.gust[n]) / Math.sqrt(n / 2);
      const k = (m * Math.PI) / water.o.wide;
      for (let i = 1; i < nx - 1; i++) blow[i] += push * Math.sin(k * (i - 0.5) * h);
    }
  }
  // shaken up and down, at twice the rate of the two humps, which is what raises them
  if (s.heave > 0) {
    st.turn[2] += dt * 2 * water.sloshRate(span(2)) * (1 + 0.5 * s.wander * (2 * wandering(st.seed, 12, st.t * 0.1) - 1));
    ay += g * s.heave * (0.3 + 1.4 * wandering(st.seed, 22, st.t * 0.12)) * Math.sin(st.turn[2]);
  }
  // knocked
  if (st.roll() < s.knocks * dt) knock(st, s.knock * mix(0.5, 1.3, st.roll()));
  for (const p of st.pulses) {
    const part = Math.min(dt, p.left) / dt;
    ax += p.ax * part;
    ay += p.ay * part;
    p.left -= dt;
  }
  if (st.pulses.length) st.pulses = st.pulses.filter((p) => p.left > 0);
  // lumps from below
  if (st.roll() < s.lumps * dt * long) {
    const deep = water.level;
    water.push(mix(0.06, 0.94, st.roll()) * water.o.wide, deep * mix(0.15, 0.6, st.roll()), deep * mix(0.35, 0.7, st.roll()), (st.roll() - 0.5) * s.lump * 0.5, s.lump * mix(0.6, 1.4, st.roll()));
  }
  return { ax, ay };
}
