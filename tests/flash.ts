/**
 * Photosensitivity meter, after WCAG 2.2 "general flash and red flash thresholds" (SC 2.3.1).
 *
 * General flash: a pair of opposing changes in relative luminance of 10 % or more of the maximum (1.0),
 *   where the darker image is below 0.80.
 * Red flash: a pair of opposing transitions where one side has R/(R+G+B) >= 0.8 (linear light) and the two states are more
 *   than 0.2 apart in the CIE 1976 u'v' diagram.
 * Allowed: no more than three flashes in any one second, or flashing over less than 25 % of any 341 x 256 CSS px window.
 *
 * WCAG limits "the combined area of flashes occurring concurrently". Both rules below therefore need the area to change together:
 *   window rule  25 % of some window changed the same way at (nearly) the same time, back and forth, more than 3 times a second.
 *   cell rule    25 % of some window consists of cells that each flashed more than 3 times, AND 25 % of that window changed at once
 *                more than 3 times. This catches regions that take turns, where brighter and darker halves cancel out.
 * Corrected on 2026-12-26: the cell rule used to leave out the second half. It then counted anything that moves (a tongue swinging, crumbs
 * raining) as one large flash although no two places changed at the same moment. That number is still reported, as `motion`.
 * Corrected on the same day: one event in which some cells brighten and their neighbours darken (a jaw closing) was counted as several
 * reversals a frame apart. Reversals closer together than TOGETHER_MS now count once, as the word already meant everywhere else.
 * Every single opposing change counts as half a flash, so 7 changes in a second (3.5 flashes) already fail.
 */
export const WINDOW_W = 341;
export const WINDOW_H = 256;
export const AREA = 0.25;
export const MAX_FLASHES = 3;
/** changes at most this far apart are "at the same time": three frames at 60 fps */
const TOGETHER_MS = 50;
const STRIDE = 4;
/** one second, minus half a millisecond so that rounding does not decide whether a change belongs to it */
const SECOND = 999.5;

export interface Worst {
  /** worst number of flashes within one second over at least 25 % of a window */
  flashes: number;
  rule: 'none' | 'cell' | 'window';
  /** ms, end of the offending second */
  t: number;
  /** window position in CSS px */
  x: number;
  y: number;
}
const none = (): Worst => ({ flashes: 0, rule: 'none', t: 0, x: 0, y: 0 });

/** Counts opposing changes per cell and per window. Fed with "this cell just changed up / down" once per frame. */
class Counter {
  readonly worst = none();
  private readonly cols: number;
  private readonly rows: number;
  private readonly cell: number;
  private readonly ww: number;
  private readonly wh: number;
  private readonly need: number;
  private readonly count: Uint16Array;
  private readonly log: { t: number; cells: number[] }[] = [];
  private readonly upAt: Float64Array;
  private readonly downAt: Float64Array;
  private readonly sum: Int32Array;
  private readonly wx: number[] = [];
  private readonly wy: number[] = [];
  private readonly wdir: Int8Array;
  private readonly wlog: number[][] = [];
  /** per window: the moments at which 25 % of it changed at once, either way */
  private readonly bursts: number[][] = [];
  motion = 0;
  private cellWorst = 0;
  private windowWorst = 0;

  constructor(cols: number, rows: number, cell: number) {
    this.cols = cols;
    this.rows = rows;
    this.cell = cell;
    this.ww = Math.min(cols, Math.round(WINDOW_W / cell));
    this.wh = Math.min(rows, Math.round(WINDOW_H / cell));
    // the limit is a share of the 341 x 256 window, also when the screen is smaller than that
    this.need = Math.ceil((AREA * WINDOW_W * WINDOW_H) / (cell * cell));
    this.count = new Uint16Array(cols * rows);
    this.upAt = new Float64Array(cols * rows).fill(-1e9);
    this.downAt = new Float64Array(cols * rows).fill(-1e9);
    this.sum = new Int32Array((cols + 1) * (rows + 1));
    for (let x = 0; x < cols - this.ww; x += STRIDE) this.wx.push(x);
    this.wx.push(cols - this.ww);
    for (let y = 0; y < rows - this.wh; y += STRIDE) this.wy.push(y);
    this.wy.push(rows - this.wh);
    this.wdir = new Int8Array(this.wx.length * this.wy.length);
    for (let i = 0; i < this.wdir.length; i++) {
      this.wlog.push([]);
      this.bursts.push([]);
    }
  }

  /** Summed-area table of a yes / no question per cell. */
  private tally(yes: (i: number) => boolean): void {
    const { cols, rows, sum } = this;
    const w = cols + 1;
    for (let y = 0; y < rows; y++) {
      let run = 0;
      for (let x = 0; x < cols; x++) {
        if (yes(y * cols + x)) run++;
        sum[(y + 1) * w + x + 1] = sum[y * w + x + 1] + run;
      }
    }
  }
  private area(x: number, y: number): number {
    const w = this.cols + 1;
    const s = this.sum;
    return s[(y + this.wh) * w + x + this.ww] - s[y * w + x + this.ww] - s[(y + this.wh) * w + x] + s[y * w + x];
  }

  frame(t: number, up: number[], down: number[]): void {
    while (this.log.length && this.log[0].t <= t - SECOND) for (const i of this.log.shift()!.cells) this.count[i]--;
    if (!up.length && !down.length) return;
    const cells = up.concat(down);
    this.log.push({ t, cells });
    for (const i of cells) this.count[i]++;
    for (const i of up) this.upAt[i] = t;
    for (const i of down) this.downAt[i] = t;

    // how much moves at all, together or not: information only
    for (;;) {
      const k = this.motion * 2 + 1;
      this.tally((i) => this.count[i] >= k);
      let hit = false;
      for (const y of this.wy) for (const x of this.wx) if (!hit && this.area(x, y) >= this.need) hit = true;
      if (!hit) break;
      this.motion = k / 2;
    }

    // window rule
    const from = t - TOGETHER_MS;
    this.tally((i) => this.upAt[i] > from);
    const ups: number[] = [];
    for (const y of this.wy) for (const x of this.wx) ups.push(this.area(x, y));
    this.tally((i) => this.downAt[i] > from);
    let n = 0;
    for (const y of this.wy) {
      for (const x of this.wx) {
        const u = ups[n];
        const d = this.area(x, y);
        const bl = this.bursts[n];
        if (Math.max(u, d) >= this.need && (!bl.length || t - bl[bl.length - 1] > TOGETHER_MS)) bl.push(t);
        while (bl.length && bl[0] <= t - SECOND) bl.shift();
        const dir = Math.max(u, d) < this.need ? 0 : u > d ? 1 : d > u ? -1 : 0;
        // what happens within TOGETHER_MS is one event, even if part of the area brightens while the rest darkens
        const last = this.wlog[n][this.wlog[n].length - 1] ?? -1e9;
        if (dir && dir !== this.wdir[n] && t - last >= TOGETHER_MS - 1) {
          this.wdir[n] = dir;
          const log = this.wlog[n];
          log.push(t);
          while (log[0] <= t - SECOND) log.shift();
          if (log.length > this.windowWorst) {
            this.windowWorst = log.length;
            if (log.length / 2 > this.worst.flashes) Object.assign(this.worst, { flashes: log.length / 2, rule: 'window', t, x: x * this.cell, y: y * this.cell });
          }
        }
        n++;
      }
    }

    // cell rule: raise the bar as long as some window clears it with enough changes that happened together
    for (;;) {
      const k = this.cellWorst + 1;
      if (!this.bursts.some((l) => l.length >= k)) break;
      this.tally((i) => this.count[i] >= k);
      let hit = false;
      n = 0;
      for (const y of this.wy) {
        for (const x of this.wx) {
          if (hit || this.bursts[n++].length < k || this.area(x, y) < this.need) continue;
          hit = true;
          this.cellWorst = k;
          if (k / 2 > this.worst.flashes) Object.assign(this.worst, { flashes: k / 2, rule: 'cell', t, x: x * this.cell, y: y * this.cell });
        }
      }
      if (!hit) break;
    }
  }
}

// CIE 1976 u'v' of the sRGB red primary; how "red" a state is = how close it is to this
const RED_U = 0.4507;
const RED_V = 0.5229;
/** below this much light there is no colour to speak of: call it neutral, so red against black still counts */
const DARK = 0.004;

export class FlashMeter {
  readonly cols: number;
  readonly rows: number;
  readonly general: Counter;
  readonly red: Counter;
  frames = 0;
  private readonly dir: Int8Array;
  private readonly hi: Float32Array;
  private readonly lo: Float32Array;
  private readonly rdir: Int8Array;
  private readonly ru: Float32Array;
  private readonly rv: Float32Array;

  /** cell: edge of one grid cell in CSS px */
  constructor(cols: number, rows: number, cell: number) {
    this.cols = cols;
    this.rows = rows;
    this.general = new Counter(cols, rows, cell);
    this.red = new Counter(cols, rows, cell);
    const n = cols * rows;
    this.dir = new Int8Array(n);
    this.hi = new Float32Array(n);
    this.lo = new Float32Array(n);
    this.rdir = new Int8Array(n);
    this.ru = new Float32Array(n);
    this.rv = new Float32Array(n);
  }

  /** rgb: linear-light averages, three per cell, row by row. t in ms. */
  push(rgb: Float32Array, t: number): void {
    const n = this.cols * this.rows;
    const first = this.frames++ === 0;
    const up: number[] = [];
    const down: number[] = [];
    const toRed: number[] = [];
    const fromRed: number[] = [];
    for (let i = 0; i < n; i++) {
      const r = rgb[i * 3];
      const g = rgb[i * 3 + 1];
      const b = rgb[i * 3 + 2];
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      // peak / valley follower
      if (first) this.hi[i] = this.lo[i] = L;
      const dir = this.dir[i];
      if (dir >= 0) this.hi[i] = Math.max(this.hi[i], L);
      if (dir <= 0) this.lo[i] = Math.min(this.lo[i], L);
      if (dir >= 0 && this.hi[i] - L >= 0.1 && L < 0.8) {
        down.push(i);
        this.dir[i] = -1;
        this.lo[i] = L;
      } else if (dir <= 0 && L - this.lo[i] >= 0.1 && this.lo[i] < 0.8) {
        up.push(i);
        this.dir[i] = 1;
        this.hi[i] = L;
      }
      // saturated red
      const sum = r + g + b;
      let u = 0.1978;
      let v = 0.4683;
      let sat = false;
      if (sum > DARK) {
        const X = 0.4124 * r + 0.3576 * g + 0.1805 * b;
        const Z = 0.0193 * r + 0.1192 * g + 0.9505 * b;
        const q = X + 15 * L + 3 * Z;
        u = (4 * X) / q;
        v = (9 * L) / q;
        sat = r / sum >= 0.8;
      }
      if (first) {
        this.rdir[i] = sat ? 1 : -1;
        this.ru[i] = u;
        this.rv[i] = v;
        continue;
      }
      const far = Math.hypot(u - this.ru[i], v - this.rv[i]) > 0.2;
      if (this.rdir[i] < 0) {
        if (sat && far) {
          toRed.push(i);
          this.rdir[i] = 1;
          this.ru[i] = u;
          this.rv[i] = v;
        } else if (!sat && toRedness(u, v) > toRedness(this.ru[i], this.rv[i])) {
          // remember the least red state since the last change
          this.ru[i] = u;
          this.rv[i] = v;
        }
      } else if (far) {
        fromRed.push(i);
        this.rdir[i] = -1;
        this.ru[i] = u;
        this.rv[i] = v;
      } else if (sat && toRedness(u, v) < toRedness(this.ru[i], this.rv[i])) {
        this.ru[i] = u;
        this.rv[i] = v;
      }
    }
    if (first) return;
    this.general.frame(t, up, down);
    this.red.frame(t, toRed, fromRed);
  }
  get ok(): boolean {
    return this.general.worst.flashes <= MAX_FLASHES && this.red.worst.flashes <= MAX_FLASHES;
  }
}
const toRedness = (u: number, v: number): number => Math.hypot(u - RED_U, v - RED_V);

/** 8-bit sRGB to linear light */
export const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Area-averages an RGBA image into linear-light cells. */
export class CellGrid {
  readonly cols: number;
  readonly rows: number;
  readonly rgb: Float32Array;
  private readonly w: number;
  private readonly h: number;
  private readonly col: Uint16Array;
  private readonly row: Uint16Array;
  private readonly per: Float32Array;

  constructor(w: number, h: number, cssW: number, cssH: number, cell: number) {
    this.w = w;
    this.h = h;
    this.cols = Math.ceil(cssW / cell);
    this.rows = Math.ceil(cssH / cell);
    this.rgb = new Float32Array(this.cols * this.rows * 3);
    this.per = new Float32Array(this.cols * this.rows);
    this.col = new Uint16Array(w);
    this.row = new Uint16Array(h);
    for (let x = 0; x < w; x++) this.col[x] = Math.min(this.cols - 1, Math.floor((((x + 0.5) / w) * cssW) / cell));
    for (let y = 0; y < h; y++) this.row[y] = Math.min(this.rows - 1, Math.floor((((y + 0.5) / h) * cssH) / cell));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.per[this.row[y] * this.cols + this.col[x]]++;
  }
  fill(px: Uint8Array | Uint8ClampedArray, bottomUp: boolean): Float32Array {
    const { w, h, col, row, rgb, per, cols } = this;
    rgb.fill(0);
    for (let y = 0; y < h; y++) {
      const base = row[bottomUp ? h - 1 - y : y] * cols;
      let p = y * w * 4;
      for (let x = 0; x < w; x++, p += 4) {
        const c = (base + col[x]) * 3;
        rgb[c] += LINEAR[px[p]];
        rgb[c + 1] += LINEAR[px[p + 1]];
        rgb[c + 2] += LINEAR[px[p + 2]];
      }
    }
    for (let i = 0; i < per.length; i++) {
      rgb[i * 3] /= per[i];
      rgb[i * 3 + 1] /= per[i];
      rgb[i * 3 + 2] /= per[i];
    }
    return rgb;
  }
}

/** The meter must be able to fail. Synthetic sequences at 60 fps on a 640 x 360 screen; returns the names of wrong answers. */
export function selfTest(): { name: string; expect: boolean; got: boolean; flashes: number }[] {
  const cell = 5;
  const cols = 128;
  const rows = 72;
  const run = (name: string, expect: boolean, paint: (t: number, x: number, y: number) => readonly [number, number, number]) => {
    const m = new FlashMeter(cols, rows, cell);
    const f = new Float32Array(cols * rows * 3);
    for (let k = 0; k < 150; k++) {
      const t = (k * 1000) / 60;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) f.set(paint(t, x, y), (y * cols + x) * 3);
      m.push(f, t);
    }
    return { name, expect, got: m.ok, flashes: Math.max(m.general.worst.flashes, m.red.worst.flashes) };
  };
  const wave = (t: number, hz: number): boolean => Math.floor(((t + 1) / 1000) * hz * 2) % 2 === 0;
  const W = [1, 1, 1] as const;
  const K = [0, 0, 0] as const;
  const G = [0.5, 0.5, 0.5] as const;
  const inside = (x: number, y: number, share: number): boolean => x >= 20 && y >= 10 && (x - 20) * (y - 10) >= 0 && x < 20 + Math.sqrt(share * 68 * 51) && y < 10 + Math.sqrt(share * 68 * 51);
  return [
    run('5 Hz full screen', false, (t) => (wave(t, 5) ? W : K)),
    run('4 Hz full screen', false, (t) => (wave(t, 4) ? W : K)),
    run('3 Hz full screen', true, (t) => (wave(t, 3) ? W : K)),
    run('2 Hz full screen', true, (t) => (wave(t, 2) ? W : K)),
    run('10 Hz in a small patch', true, (t, x, y) => (inside(x, y, 0.2) && wave(t, 10) ? W : K)),
    run('10 Hz in a patch just too large', false, (t, x, y) => (inside(x, y, 0.3) && wave(t, 10) ? W : K)),
    run('10 Hz but faint (8 %)', true, (t) => (wave(t, 10) ? [0.5, 0.5, 0.5] : [0.42, 0.42, 0.42])),
    run('10 Hz between two bright states', true, (t) => (wave(t, 10) ? W : [0.82, 0.82, 0.82])),
    run('smooth 5 Hz sine', false, (t) => {
      const v = 0.5 + 0.4 * Math.sin((t / 1000) * Math.PI * 10);
      return [v, v, v];
    }),
    run('halves taking turns at 5 Hz', false, (t, x) => (wave(t, 5) === x < 64 ? W : K)),
    // red and a grey of the same luminance: no general flash, only the red rule can see it
    run('5 Hz red against equally bright grey', false, (t) => (wave(t, 5) ? [1, 0, 0] : [0.2126, 0.2126, 0.2126])),
    run('2 Hz red against grey', true, (t) => (wave(t, 2) ? [1, 0, 0] : [0.2126, 0.2126, 0.2126])),
    run('5 Hz dark red against black', false, (t) => (wave(t, 5) ? [0.2, 0, 0] : K)),
    run('5 Hz dull pink against grey', true, (t) => (wave(t, 5) ? [0.5, 0.42, 0.45] : G)),
    run('one shutter a second, halves crossing over in four frames', true, (t, x) => {
      const phase = ((t / 1000) * 2) % 2, k = Math.floor((phase % 1) * 60), late = (x >> 3) % 2 ? 3 : 0;
      return (phase >= 1) === (k >= late) !== (x >> 2) % 2 > 0 ? W : K;
    }),
    run('15 Hz full screen', false, (t) => (wave(t, 15) ? W : K)),
    run('a disc racing round in circles', true, (t, x, y) => {
      const a = (t / 1000) * Math.PI * 9;
      return Math.hypot(x - 40 - Math.cos(a) * 18, y - 32 - Math.sin(a) * 18) < 9 ? W : K;
    }),
    run('quarters taking turns at 5 Hz', false, (t, x, y) => (wave(t, 5) === ((x >> 4) + (y >> 4)) % 2 < 1 ? W : K)),
    run('a still picture', true, (_t, x) => (x % 2 ? W : K)),
  ];
}
