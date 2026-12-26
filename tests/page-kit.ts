/**
 * Everything verify and capture need inside the page: reading the canvas, playing in lockstep, making chaos, and timing.
 * It only uses window.__GAME_DEBUG__ and real events; the game does not know it is there.
 */
import { Bot, type BotName } from './bots.ts';
import { aim, click, playFast, playLive, pointer, stopLive } from './page-driver.ts';
import { CellGrid, FlashMeter, selfTest } from './flash.ts';
import { MAX_LOOSE, RUSH_LOOSE } from '../src/sim/sim.ts';

export { aim, click, playFast, playLive, pointer, stopLive, selfTest };

const dbg = (): any => (window as any).__GAME_DEBUG__;
const stage = (): HTMLCanvasElement => document.getElementById('stage') as HTMLCanvasElement;
/** Let the browser breathe: composite, run audio callbacks, answer the test. */
export const breathe = (): Promise<void> => new Promise((ok) => setTimeout(ok, 0));

// ------------------------------------------------------------------ looking at the canvas

/** Reads the stage right after a draw, in the same task, so nothing has been presented or cleared yet. */
export class Eye {
  readonly w: number;
  readonly h: number;
  readonly px: Uint8Array;
  private readonly gl: WebGL2RenderingContext | null;
  private readonly g2: CanvasRenderingContext2D | null;
  constructor() {
    const c = stage();
    this.w = c.width;
    this.h = c.height;
    this.px = new Uint8Array(this.w * this.h * 4);
    this.gl = c.getContext('webgl2');
    this.g2 = this.gl ? null : c.getContext('2d');
  }
  get bottomUp(): boolean {
    return !!this.gl;
  }
  read(): Uint8Array | Uint8ClampedArray {
    const gl = this.gl;
    if (!gl) return this.g2 ? this.g2.getImageData(0, 0, this.w, this.h).data : this.px;
    const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    const buf = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    if (buf) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.UNSIGNED_BYTE, this.px);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was);
    if (buf) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    return this.px;
  }
}

/** How much is going on in the picture: number of distinct colours (12 bit) and the share of the commonest one. */
export function look(): { colours: number; flat: number; w: number; h: number } {
  dbg().draw();
  const eye = new Eye();
  const px = eye.read();
  const seen = new Uint32Array(4096);
  for (let i = 0; i < px.length; i += 4) seen[((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4)]++;
  let colours = 0;
  let top = 0;
  for (const n of seen) {
    if (n) colours++;
    if (n > top) top = n;
  }
  return { colours, flat: top / (px.length / 4), w: eye.w, h: eye.h };
}

// ------------------------------------------------------------------ playing

const queues = new WeakMap<object, (() => void)[]>();
/**
 * Run something inside the next sim step. A step starts by clearing the event list, so whatever is triggered between two
 * steps changes the sim but never reaches renderer, audio or the state machine. From in here it does, exactly like the real thing.
 */
export function inside(fn: () => void): void {
  const s = dbg().sim;
  let q = queues.get(s);
  if (!q) {
    const mine: (() => void)[] = [];
    const step = s.step;
    s.step = function (this: unknown, i: unknown): void {
      step.call(this, i);
      while (mine.length) mine.shift()!();
    };
    queues.set(s, (q = mine));
  }
  q.push(fn);
}
export function trigger(what: string, arg = ''): void {
  inside(() => dbg().trigger(what, arg));
}

/** A bot that is advanced one rendered frame at a time, through real pointer events. */
export class Hand {
  private bot: Bot;
  constructor(name: BotName, seed: number) {
    this.bot = new Bot(name, seed);
  }
  frame(ms = 1000 / 60): void {
    const d = dbg();
    if (d.mode === 'play') {
      const i = this.bot.think(d.sim, ms / 1000);
      if (i.act) click(i.tx, i.ty);
      else aim(i.tx, i.ty);
    }
    d.draw(ms);
  }
  /** the same without drawing: n sim steps */
  fast(n: number): void {
    const d = dbg();
    for (let k = 0; k < n && d.mode === 'play'; k++) {
      const i = this.bot.think(d.sim, 1 / 120);
      if (i.act) click(i.tx, i.ty);
      else aim(i.tx, i.ty);
      d.advance(1);
    }
  }
}

export const FLAVOURS = ['hot', 'sour', 'cold', 'fizz', 'sweet', 'bitter', 'funk', 'mint', 'booze', 'garlic', 'metal', 'numb', 'gum'];
const DINNER = ['steak', 'grape', 'cake', 'potato', 'egg', 'wasp', 'cherry', 'pretzel', 'coal', 'tomato'];
let mix = 0;

/** Course nine, the rush, two flavours, a crowded mouth. Everything at once, over and over. Called once per frame. */
export function stokeChaos(frame: number): void {
  const d = dbg();
  const s = d.sim;
  if (d.mode !== 'play') return;
  if (s.phase !== 'rush') {
    d.immortal(true);
    trigger('chaos', `${FLAVOURS[mix % 13]},${FLAVOURS[(mix + 5) % 13]}`);
    mix++;
  }
  if (frame % 60 === 30) trigger('flavour', FLAVOURS[(mix * 3 + (frame - 30) / 60) % 13]);
  if (frame % 12 === 0 && s.freeCount() < 14) trigger('serve', DINNER[(frame / 12) % DINNER.length]);
  if (frame % 150 === 75) bang(((frame - 75) / 150) % 3);
}
function bang(k: number): void {
  const s = dbg().sim;
  inside(() => {
    const f = s.spawnFood('banger', k * 60 - 60, -50, 0, 0);
    if (f) s.boom(f);
  });
}

let stoking = 0;
/** The same, next to the game's own loop, until stopLiveChaos(). A bot plays through it. */
export function liveChaos(seed: number): void {
  playLive('skilled', seed);
  const token = ++stoking;
  let n = 0;
  const tick = (): void => {
    if (token !== stoking) return;
    stokeChaos(n++);
    requestAnimationFrame(tick);
  };
  tick();
}
export function stopLiveChaos(): void {
  stoking++;
  stopLive();
}

/** Go from any screen into a fresh run, the way a player does: press until it starts. */
export function begin(seed: number): boolean {
  const d = dbg();
  d.setSeed(seed);
  for (let i = 0; i < 40 && d.mode !== 'play'; i++) {
    click(0, 40);
    if (d.mode === 'play') return true;
    d.draw(50); // past the short lock after a death
  }
  return d.mode === 'play';
}

// ------------------------------------------------------------------ flashing

export interface FlashResult {
  /** strict count of any movement, for information */
  motion: number;
  frames: number;
  general: { flashes: number; rule: string; t: number; x: number; y: number; scene: string };
  red: { flashes: number; rule: string; t: number; x: number; y: number; scene: string };
  /** contact sheet of the worst second, only if a limit was broken */
  sheet: string;
  cell: number;
}

/**
 * The game itself never has more on the table than this. Corrected 2026-12-26: the checks used to serve without end, also in the middle of a
 * rush, and built heaps that no player can meet. The limits are the game's own constants, not numbers of the check.
 */
const room = (): boolean => (dbg().sim.phase === 'rush' ? dbg().sim.looseCount() < RUSH_LOOSE : dbg().sim.freeCount() < MAX_LOOSE);

/** Plays the loudest moments frame by frame, each exactly 1/60 s of game time, and meters every one of them. */
export async function flashRun(fx: string[], seed: number, sabotage = false, lateRushes = 0): Promise<FlashResult> {
  const d = dbg();
  const cell = 5;
  const ms = 1000 / 60;
  d.lockstep(true);
  d.quality(3, 1);
  const W = stage().clientWidth;
  const H = stage().clientHeight;
  const eye = new Eye();
  const grid = new CellGrid(eye.w, eye.h, W, H, cell);
  const meter = new FlashMeter(grid.cols, grid.rows, cell);
  const hand = new Hand('skilled', seed);
  const best = {
    general: { flashes: 0, rule: 'none', t: 0, x: 0, y: 0, scene: '' },
    red: { flashes: 0, rule: 'none', t: 0, x: 0, y: 0, scene: '' },
  };
  const tail: Uint8Array[] = [];
  let sheetOf: Uint8Array[] | null = null;
  let over = 3;
  let n = 0;
  let scene = '';

  const frame = async (): Promise<void> => {
    hand.frame(ms);
    const rgb = grid.fill(eye.read(), eye.bottomUp);
    if (sabotage && Math.floor(n / 6) % 2) rgb.fill(1);
    meter.push(rgb, n * ms);
    n++;
    const small = new Uint8Array(grid.cols * grid.rows * 3);
    for (let i = 0; i < small.length; i++) small[i] = Math.round(255 * Math.min(1, rgb[i]) ** (1 / 2.2));
    tail.push(small);
    if (tail.length > 64) tail.shift();
    for (const k of ['general', 'red'] as const) {
      const w = meter[k].worst;
      if (w.flashes > best[k].flashes) Object.assign(best[k], w, { scene });
      if (w.flashes > over) {
        over = w.flashes;
        sheetOf = tail.slice();
      }
    }
    if (n % 20 === 0) await breathe();
  };
  const play = async (seconds: number, each?: (i: number) => void): Promise<void> => {
    const k = Math.round(seconds * 60);
    for (let i = 0; i < k; i++) {
      each?.(i);
      await frame();
    }
  };
  const fresh = (): void => {
    if (d.mode !== 'play' && !begin(seed)) throw new Error('could not start a run');
    d.immortal(true);
  };

  scene = 'title';
  await play(1.5);

  scene = 'start';
  begin(seed);
  await play(1);

  scene = 'rush with two flavours';
  for (const pair of ['hot,cold', 'mint,bitter', 'fizz,funk']) {
    fresh();
    trigger('chaos', pair);
    await play(2.6, (i) => i % 10 === 0 && room() && trigger('serve', DINNER[(i / 10) % DINNER.length]));
  }

  // the same run goes on: faster, with teeth missing and more on the table
  if (lateRushes) {
    for (let k = 0; k < lateRushes; k++) {
      scene = `late rush ${k + 1}`;
      for (const pair of ['hot,cold', 'mint,bitter', 'fizz,funk', 'sour,metal']) {
        fresh();
        trigger('chaos', pair);
        await play(2.6, (i) => i % 10 === 0 && room() && trigger('serve', DINNER[(i / 10) % DINNER.length]));
      }
    }
    return { frames: n, motion: meter.general.motion, general: best.general, red: best.red, sheet: sheetOf ? sheet(sheetOf, grid.cols, grid.rows) : '', cell };
  }

  scene = 'burp and calm';
  inside(() => (d.sim.phaseEnd = d.sim.beat));
  await play(3.2);

  scene = 'flavour floods back to back';
  fresh();
  trigger('chaos', 'hot,metal');
  await play(3.3, (i) => i % 15 === 0 && trigger('flavour', FLAVOURS[(i / 15) % 13]));
  for (const [a, b] of [['cold', 'bitter'], ['hot', 'cold'], ['hot', 'mint']]) await play(2, (i) => i % 12 === 0 && trigger('flavour', (i / 12) % 2 ? a : b));

  scene = 'overload';
  fresh();
  trigger('chaos', 'sour,gum');
  await play(4, (i) => {
    if (i % 9 === 0) trigger('flavour', FLAVOURS[((i / 9) * 5) % 13]);
    if (i % 24 === 6) trigger('hurt');
    if (i % 24 === 12) bang(((i - 12) / 24) % 3);
    if (i % 40 === 20 && d.sim.lumps.length < 2) trigger('gag', 'potato');
    if (i % 8 === 0 && room()) trigger('serve', DINNER[(i / 8) % DINNER.length]);
  });

  scene = 'content effects back to back';
  if (fx.length) {
    fresh();
    trigger('chaos', 'cold,booze');
    await play(Math.min(12, fx.length * 0.3 + 1), (i) => i % 18 === 0 && trigger('odd', 'fx:' + fx[(i / 18) % fx.length]));
  }

  scene = 'death and restart';
  for (let k = 0; k < 3; k++) {
    fresh();
    trigger('chaos', 'hot,cold');
    await play(0.8);
    d.immortal(false);
    trigger('die');
    await play(1.4);
    if (d.mode !== 'dead') throw new Error('the run did not end');
    begin(seed);
    await play(0.6);
  }
  return { frames: n, motion: meter.general.motion, general: best.general, red: best.red, sheet: sheetOf ? sheet(sheetOf, grid.cols, grid.rows) : '', cell };
}

function sheet(frames: Uint8Array[], cols: number, rows: number): string {
  const across = 8;
  const c = document.createElement('canvas');
  c.width = cols * across;
  c.height = rows * Math.ceil(frames.length / across);
  const g = c.getContext('2d')!;
  frames.forEach((f, k) => {
    const im = g.createImageData(cols, rows);
    for (let i = 0; i < cols * rows; i++) {
      im.data[i * 4] = f[i * 3];
      im.data[i * 4 + 1] = f[i * 3 + 1];
      im.data[i * 4 + 2] = f[i * 3 + 2];
      im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, (k % across) * cols, Math.floor(k / across) * rows);
  });
  return c.toDataURL('image/png').split(',')[1];
}
