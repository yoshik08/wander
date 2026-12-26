/** The physical side: noise tapes, waveforms, voices and the bus everything ends up on. Works with live and offline contexts. */

/** Small private noise source. Sound may differ from run to run, the simulation may not, so they never share one. */
let seed = 0x2f6e2b1;
export function rnd(): number {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
}
export const vary = (x: number, by: number): number => x * (1 + (rnd() * 2 - 1) * by);
export const between = (a: number, b: number): number => a + (b - a) * rnd();
export function reseed(n: number): void {
  seed = n | 0 || 1;
}

// ------------------------------------------------------------------ voices

/** One sound: a handful of nodes that are thrown away together. The object itself is reused. */
export class Voice {
  readonly ctx: BaseAudioContext;
  out!: GainNode;
  /** seconds on the context clock */
  born = 0;
  end = 0;
  prio = 0;
  /** sounds with the same tag replace each other */
  tag = '';
  busy = false;
  dying = false;
  private pan: StereoPannerNode | null = null;
  private readonly srcs: AudioScheduledSourceNode[] = [];
  private readonly nodes: AudioNode[] = [];
  private pending = 0;
  private readonly offline: boolean;

  constructor(ctx: BaseAudioContext, offline: boolean) {
    this.ctx = ctx;
    this.offline = offline;
  }
  open(dest: AudioNode, now: number, prio: number, gain: number, pan: number): void {
    this.busy = true;
    this.dying = false;
    this.born = now;
    this.end = now;
    this.prio = prio;
    this.tag = '';
    this.out = this.gain(gain);
    if (pan && this.ctx.createStereoPanner) {
      this.pan = this.ctx.createStereoPanner();
      this.pan.pan.value = Math.max(-0.75, Math.min(0.75, pan));
      this.out.connect(this.pan).connect(dest);
      this.nodes.push(this.pan);
    } else this.out.connect(dest);
  }
  gain(v: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = v;
    this.nodes.push(g);
    return g;
  }
  biquad(type: BiquadFilterType, f: number, q = 1): BiquadFilterNode {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = Math.max(20, Math.min(this.ctx.sampleRate * 0.45, f));
    b.Q.value = q;
    this.nodes.push(b);
    return b;
  }
  shaper(curve: Float32Array<ArrayBuffer>): WaveShaperNode {
    const w = this.ctx.createWaveShaper();
    w.curve = curve;
    this.nodes.push(w);
    return w;
  }
  osc(wave: OscillatorType | PeriodicWave, f: number, t0: number, t1: number): OscillatorNode {
    const o = this.ctx.createOscillator();
    if (typeof wave === 'string') o.type = wave as OscillatorType;
    else o.setPeriodicWave(wave);
    o.frequency.setValueAtTime(f, t0);
    this.run(o, t0, t1);
    return o;
  }
  tape(b: AudioBuffer, t0: number, t1: number, rate = 1, offset = -1): AudioBufferSourceNode {
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    s.loop = true;
    this.run(s, t0, t1, offset < 0 ? rnd() * b.duration * 0.98 : offset);
    return s;
  }
  private run(s: AudioScheduledSourceNode, t0: number, t1: number, offset?: number): void {
    if (offset === undefined) s.start(t0);
    else (s as AudioBufferSourceNode).start(t0, offset);
    s.stop(t1);
    s.onended = this.ended;
    this.srcs.push(s);
    this.nodes.push(s);
    this.pending++;
    if (t1 > this.end) this.end = t1;
  }
  private readonly ended = (): void => {
    if (--this.pending <= 0) this.free();
  };
  /** Fade out within a few milliseconds and go away. */
  kill(now: number, tau = 0.006): void {
    if (!this.busy || this.dying) return;
    this.dying = true;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, tau);
    const stop = Math.max(now, this.born) + tau * 8;
    for (const s of this.srcs) s.stop(stop);
    this.end = stop;
  }
  free(): void {
    if (!this.busy) return;
    for (const s of this.srcs) s.onended = null;
    if (!this.offline) for (const n of this.nodes) n.disconnect();
    this.srcs.length = 0;
    this.nodes.length = 0;
    this.pan = null;
    this.pending = 0;
    this.busy = false;
    this.dying = false;
  }
}

/** A bounded set of voices. When it is full the least important one goes. */
export class Pool {
  readonly cap: number;
  private readonly slots: Voice[] = [];
  private readonly dest: AudioNode;

  constructor(ctx: BaseAudioContext, dest: AudioNode, cap: number, offline: boolean) {
    this.cap = cap;
    this.dest = dest;
    // stolen voices need a moment to fade, so there are more slots than voices
    for (let i = 0; i < cap + 16; i++) this.slots.push(new Voice(ctx, offline));
  }
  count(): number {
    let n = 0;
    for (const v of this.slots) if (v.busy && !v.dying) n++;
    return n;
  }
  /** Anything whose time has passed is freed even if the browser forgot to tell us. */
  sweep(now: number): void {
    for (const v of this.slots) if (v.busy && v.end + 0.25 < now) v.free();
  }
  get(now: number, prio: number, gain: number, pan = 0, tag = ''): Voice | null {
    let free: Voice | null = null;
    let worst: Voice | null = null;
    let n = 0;
    for (const v of this.slots) {
      if (!v.busy) {
        free ??= v;
        continue;
      }
      if (v.dying) continue;
      if (tag && v.tag === tag) {
        v.kill(now, 0.012);
        continue;
      }
      n++;
      if (!worst || v.prio < worst.prio || (v.prio === worst.prio && v.end < worst.end)) worst = v;
    }
    if (n >= this.cap) {
      if (!worst || worst.prio > prio) return null;
      worst.kill(now);
    }
    if (!free) return null;
    free.open(this.dest, now, prio, gain, pan);
    free.tag = tag;
    return free;
  }
  killAll(now: number, tau = 0.008, keepTag = ''): void {
    for (const v of this.slots) if (v.busy && (!keepTag || v.tag !== keepTag)) v.kill(now, tau);
  }
}

// ------------------------------------------------------------------ envelopes

/** Percussive: up in `a`, then gone after about `d` seconds. Returns when it is safe to stop the source. */
export function pluck(p: AudioParam, t: number, a: number, d: number, g: number): number {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(g, t + a);
  p.setTargetAtTime(0, t + a, d / 5);
  return t + a + d * 1.7;
}
/** Held for `hold`, with soft shoulders. */
export function swell(p: AudioParam, t: number, a: number, hold: number, r: number, g: number): number {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(g, t + a);
  p.setTargetAtTime(0, t + a + hold, r / 5);
  return t + a + hold + r * 1.7;
}

// ------------------------------------------------------------------ noise tapes and waves

function buffer(ctx: BaseAudioContext, sec: number, channels = 1): AudioBuffer {
  return ctx.createBuffer(channels, Math.max(1, Math.floor(sec * ctx.sampleRate)), ctx.sampleRate);
}
/** Adds a decaying grain of noise. */
function grain(d: Float32Array, at: number, len: number, g: number): void {
  const n = Math.min(d.length - at, len);
  for (let i = 0; i < n; i++) {
    const k = 1 - i / len;
    d[at + i] += (rnd() * 2 - 1) * g * k * k * k;
  }
}
/** Adds a short upward chirp: one bubble bursting. */
function bubble(d: Float32Array, at: number, len: number, f0: number, f1: number, g: number, sr: number): void {
  let ph = 0;
  const n = Math.min(d.length - at, len);
  for (let i = 0; i < n; i++) {
    const k = i / len;
    ph += (2 * Math.PI * (f0 + (f1 - f0) * k * k)) / sr;
    d[at + i] += Math.sin(ph) * g * Math.sin(Math.PI * Math.sqrt(k)) * (1 - k);
  }
}
/** The tail of a tape is faded so that loops and ends never click. */
function trim(d: Float32Array, sr: number): void {
  const n = Math.min(d.length >> 2, Math.floor(sr * 0.012));
  let peak = 1e-6;
  for (let i = 0; i < n; i++) {
    d[i] *= Math.min(1, i / 24);
    d[d.length - 1 - i] *= i / n;
  }
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  for (let i = 0; i < d.length; i++) d[i] /= peak;
}

export function tanhCurve(drive: number, bias = 0): Float32Array<ArrayBuffer> {
  const n = 1024;
  const c = new Float32Array(n);
  const z = Math.tanh(bias * drive);
  const m = Math.max(Math.tanh(drive * (1 + bias)) - z, z - Math.tanh(drive * (bias - 1)));
  for (let i = 0; i < n; i++) c[i] = (Math.tanh(drive * ((i / (n - 1)) * 2 - 1 + bias)) - z) / m;
  return c;
}
/** Straight up to 0.6, then bends over and never passes 0.89. */
export function ceilingCurve(): Float32Array<ArrayBuffer> {
  const n = 8193;
  const c = new Float32Array(n);
  const knee = 0.6;
  const top = 0.89;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + (top - knee) * Math.tanh((a - knee) / (top - knee));
    c[i] = Math.sign(x) * Math.min(top, y);
  }
  return c;
}

export interface Tapes {
  white: AudioBuffer;
  /** warm, for breath and rooms */
  brown: AudioBuffer;
  crunch: AudioBuffer[];
  squelch: AudioBuffer[];
  /** teeth dragged over teeth */
  scrape: AudioBuffer;
  /** loose ticks: sparks, foam, rain */
  spit: AudioBuffer;
}
export interface Waves {
  /** a comb and greaseproof paper */
  reed: PeriodicWave;
  /** a throat */
  glottis: PeriodicWave;
  /** a very small organ made of clenched teeth */
  choir: PeriodicWave;
}
export interface Rig {
  ctx: BaseAudioContext;
  tapes: Tapes;
  waves: Waves;
  buzz: Float32Array<ArrayBuffer>;
  hard: Float32Array<ArrayBuffer>;
}

function wave(ctx: BaseAudioContext, amps: number[]): PeriodicWave {
  const im = new Float32Array(amps.length + 1);
  const re = new Float32Array(amps.length + 1);
  amps.forEach((a, i) => (im[i + 1] = a));
  return ctx.createPeriodicWave(re, im);
}
const series = (n: number, f: (k: number) => number): number[] => Array.from({ length: n }, (_, i) => f(i + 1));

export function makeRig(ctx: BaseAudioContext): Rig {
  const sr = ctx.sampleRate;
  const white = buffer(ctx, 1.6);
  const w = white.getChannelData(0);
  for (let i = 0; i < w.length; i++) w[i] = rnd() * 2 - 1;

  const brown = buffer(ctx, 2.2);
  const b = brown.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < b.length; i++) {
    lp += ((rnd() * 2 - 1) - lp) * 0.05;
    b[i] = lp * 3.4;
  }
  // cross-fade the seam of the loop
  const seam = Math.floor(sr * 0.1);
  for (let i = 0; i < seam; i++) {
    const k = i / seam;
    const j = b.length - seam + i;
    b[j] = b[j] * (1 - k) + b[i] * k;
  }
  // after the cross-fade the end equals b[seam - 1], so the loop starts there
  b.copyWithin(0, seam);

  const crunch: AudioBuffer[] = [];
  for (let k = 0; k < 4; k++) {
    const u = buffer(ctx, 0.34);
    const d = u.getChannelData(0);
    let t = 0;
    while (t < 0.27) {
      const q = 1 - t / 0.3;
      grain(d, Math.floor(t * sr), Math.floor(sr * between(0.002, 0.011)), q * q * between(0.25, 1));
      t += between(0.002, 0.012 + t * 0.09);
    }
    trim(d, sr);
    crunch.push(u);
  }
  const squelch: AudioBuffer[] = [];
  for (let k = 0; k < 4; k++) {
    const u = buffer(ctx, 0.3);
    const d = u.getChannelData(0);
    for (let j = 0; j < 13; j++) {
      const t = rnd() * rnd() * 0.24;
      const f = between(220, 900);
      bubble(d, Math.floor(t * sr), Math.floor(sr * between(0.012, 0.045)), f, f * between(1.4, 2.6), between(0.3, 1) * (1 - t * 2.6), sr);
    }
    for (let j = 0; j < 14; j++) grain(d, Math.floor(rnd() * 0.1 * sr), Math.floor(sr * 0.006), between(0.05, 0.25));
    trim(d, sr);
    squelch.push(u);
  }
  const scrape = buffer(ctx, 0.4);
  {
    const d = scrape.getChannelData(0);
    for (let t = 0; t < 0.385; t += 1 / between(66, 80)) grain(d, Math.floor(t * sr), Math.floor(sr * 0.0055), between(0.6, 1));
    trim(d, sr);
  }
  const spit = buffer(ctx, 1.3);
  {
    const d = spit.getChannelData(0);
    for (let t = 0; t < 1.27; t += between(0.002, 0.03)) grain(d, Math.floor(t * sr), Math.floor(sr * between(0.0006, 0.004)), Math.pow(rnd(), 2.2));
    trim(d, sr);
  }
  return {
    ctx,
    tapes: { white, brown, crunch, squelch, scrape, spit },
    waves: {
      reed: wave(ctx, series(28, (n) => (n % 2 ? 1 : 0.72) / Math.pow(n, 0.72))),
      glottis: wave(ctx, series(36, (n) => 1 / Math.pow(n, 1.12))),
      choir: wave(ctx, series(12, (n) => [0, 1, 0.75, 0.6, 0.18, 0.4, 0.12, 0.22, 0.05, 0.1, 0.04, 0.06, 0.02][n])),
    },
    buzz: tanhCurve(3.2, 0.22),
    hard: tanhCurve(7, 0.1),
  };
}

// ------------------------------------------------------------------ the bus

/** Level into the compressor. Tuned by measuring the peak behind it: see `peakPreClip`. */
const HEADROOM = 0.62;
/** sliders feel even when they are not linear */
export const taper = (v: number): number => Math.pow(Math.max(0, Math.min(1, v)), 1.6);

/** music + sfx > headroom > compressor > meter > ceiling > out. */
export class Bus {
  readonly music: GainNode;
  readonly sfx: GainNode;
  /** a small wet room: the mouth */
  readonly room: ConvolverNode;
  /** sits at the clipper's input */
  readonly meter: AnalyserNode;
  private readonly head: GainNode;

  constructor(ctx: BaseAudioContext) {
    this.music = ctx.createGain();
    this.sfx = ctx.createGain();
    this.music.gain.value = 0;
    this.sfx.gain.value = 0;
    this.head = ctx.createGain();
    this.head.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 14;
    comp.ratio.value = 5;
    comp.attack.value = 0.002;
    comp.release.value = 0.16;
    const clip = ctx.createWaveShaper();
    clip.curve = ceilingCurve();
    this.music.connect(this.head);
    this.sfx.connect(this.head);
    this.room = ctx.createConvolver();
    this.room.buffer = cavity(ctx);
    this.room.connect(this.head);
    for (const [from, amount] of [[this.music, 0.16], [this.sfx, 0.13]] as const) {
      const send = ctx.createGain();
      send.gain.value = amount;
      from.connect(send).connect(this.room);
    }
    const meter = ctx.createAnalyser();
    // two thirds of a second, so that polls overlap even at ten frames a second
    meter.fftSize = 32768;
    this.head.connect(comp).connect(meter).connect(clip).connect(ctx.destination);
    this.meter = meter;
  }
  volume(master: number, music: number, sfx: number, muted: boolean, now: number, tau = 0.03): void {
    ramp(this.head.gain, muted ? 0 : HEADROOM * taper(master), now, tau);
    ramp(this.music.gain, taper(music), now, tau);
    ramp(this.sfx.gain, taper(sfx), now, tau);
  }
}
export function ramp(p: AudioParam, v: number, now: number, tau: number): void {
  p.cancelScheduledValues(now);
  p.setTargetAtTime(v, now, tau);
}
function cavity(ctx: BaseAudioContext): AudioBuffer {
  const b = buffer(ctx, 0.42, 2);
  const sr = ctx.sampleRate;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const damp = 0.62 - Math.min(0.5, t * 2.2);
      lp += ((rnd() * 2 - 1) - lp) * damp;
      d[i] = lp * Math.exp(-t / 0.075) * Math.min(1, i / 40) * (1 - i / d.length);
    }
  }
  return b;
}
