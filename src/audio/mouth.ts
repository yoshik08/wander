/** A throat, a tongue and two lips: formant synthesis for the man who is eating, and for anyone else with a mouth. */
import type { Key } from './theory.ts';
import { between, pluck, rnd, swell, type Pool, type Rig, type Voice } from './rig.ts';

/** centre frequencies and strengths of the first three formants */
type Shape = readonly [f1: number, f2: number, f3: number, a1: number, a2: number, a3: number];
export const SHAPES: Record<string, Shape> = {
  a: [740, 1150, 2500, 1, 0.8, 0.34],
  e: [540, 1800, 2500, 1, 0.6, 0.4],
  i: [300, 2250, 3000, 1, 0.55, 0.45],
  o: [510, 880, 2450, 1, 0.8, 0.2],
  u: [330, 820, 2300, 1, 0.5, 0.12],
  /** lips shut */
  m: [260, 960, 2150, 1, 0.13, 0.05],
  /** nose */
  n: [280, 1450, 2400, 0.9, 0.25, 0.1],
  /** mostly air */
  h: [620, 1400, 2600, 0.5, 0.6, 0.5],
};

export interface Syllable {
  v: string;
  /** seconds */
  d: number;
  /** semitones above the speaker's own pitch at the end of the syllable */
  p: number;
  /** loudness */
  g: number;
}
export interface Manner {
  /** 0 clean .. 1 gravel */
  rough?: number;
  /** flutter rate of the gravel, Hz */
  flap?: number;
  /** 0 pure voice .. 1 pure breath */
  air?: number;
  gain?: number;
  prio?: number;
  pan?: number;
  tag?: string;
  /** through a telephone */
  phone?: boolean;
  /** starting pitch */
  from?: number;
  /** vibrato depth in cents */
  shake?: number;
  speed?: number;
}
export interface Speaker {
  /** semitones above D3, before the key is applied */
  pitch: number;
  /** size of the head: below 1 is a bigger one */
  size: number;
  rough: number;
  speed: number;
  shake: number;
}
const DENNIS: Speaker = { pitch: -5, size: 0.93, rough: 0.12, speed: 1, shake: 8 };
export const SPEAKERS: Record<string, Speaker> = {
  dennis: DENNIS,
  nan: { pitch: 7, size: 1.1, rough: 0.2, speed: 1.1, shake: 55 },
  baby: { pitch: 17, size: 1.42, rough: 0, speed: 0.95, shake: 14 },
  shark: { pitch: -14, size: 0.76, rough: 0.55, speed: 0.95, shake: 0 },
  count: { pitch: -7, size: 0.9, rough: 0.08, speed: 1.2, shake: 70 },
  horse: { pitch: -2, size: 0.72, rough: 0.35, speed: 1.05, shake: 90 },
  dentist: { pitch: -3, size: 1, rough: 0, speed: 0.9, shake: 6 },
  hen: { pitch: 19, size: 1.5, rough: 0.3, speed: 0.62, shake: 30 },
  snail: { pitch: -17, size: 0.7, rough: 0.2, speed: 1.55, shake: 20 },
};
/** shift of the whole key per mouth */
export const HOST_KEYS: Record<string, number> = { nan: 1, baby: 5, shark: -3, count: -1, horse: -2, dentist: 2, hen: 4, snail: -4 };

export class Mouth {
  who: Speaker = DENNIS;
  private readonly rig: Rig;
  private readonly pool: Pool;
  private readonly key: Key;

  constructor(rig: Rig, pool: Pool, key: Key) {
    this.rig = rig;
    this.pool = pool;
    this.key = key;
  }
  host(id: string): void {
    this.who = SPEAKERS[id] ?? DENNIS;
  }

  /** Says a string of syllables. Returns how long it takes, or 0 when there was no room for it. */
  say(now: number, t: number, word: readonly Syllable[], m: Manner = {}): number {
    const v = this.pool.get(now, m.prio ?? 5, 1, m.pan ?? 0, m.tag ?? 'voice');
    if (!v) return 0;
    const who = this.who;
    const sp = who.speed * (m.speed ?? 1);
    let total = 0;
    for (const s of word) total += s.d * sp;
    const stop = t + total + 0.22;
    const root = this.key.hz(who.pitch);
    const hz = (p: number): number => Math.max(24, root * Math.pow(2, p / 12));

    const src = v.gain(1);
    const air = m.air ?? 0.1;
    const osc = v.osc(this.rig.waves.glottis, hz(m.from ?? word[0].p), t, stop);
    const voiced = v.gain((1 - air) * 0.9);
    osc.connect(voiced).connect(src);
    if (air > 0) {
      const breath = v.tape(this.rig.tapes.white, t, stop, 0.9);
      const b = v.gain(air * 0.55);
      breath.connect(b).connect(src);
    }
    const shake = m.shake ?? who.shake;
    if (shake > 0) {
      const l = v.osc('sine', between(5.2, 6.4), t, stop);
      const depth = v.gain(0);
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(shake, t + Math.min(0.3, total * 0.6));
      l.connect(depth).connect(osc.detune);
    }
    // gravel: the vocal folds flap at half and third time
    const rough = Math.min(1, (m.rough ?? 0) + who.rough);
    let body: AudioNode = src;
    if (rough > 0.05) {
      const flap = v.gain(1 - rough * 0.5);
      const l = v.osc('sawtooth', (m.flap ?? 31) * between(0.92, 1.08), t, stop);
      const l2 = v.osc('triangle', (m.flap ?? 31) * 0.37, t, stop);
      const d1 = v.gain(rough * 0.5);
      const d2 = v.gain(rough * 0.3);
      l.connect(d1).connect(flap.gain);
      l2.connect(d2).connect(flap.gain);
      src.connect(flap);
      body = flap;
    }
    const mix = v.gain(0);
    const f: BiquadFilterNode[] = [];
    const a: GainNode[] = [];
    const first = SHAPES[word[0].v] ?? SHAPES.a;
    for (let i = 0; i < 3; i++) {
      const b = v.biquad('bandpass', first[i] * who.size, 5 + i * 2.4);
      const g = v.gain(first[i + 3]);
      body.connect(b).connect(g).connect(mix);
      f.push(b);
      a.push(g);
    }
    // a little chest underneath the formants
    const chest = v.biquad('lowpass', 420, 0.7);
    const cg = v.gain(0.3);
    body.connect(chest).connect(cg).connect(mix);

    let x = t;
    osc.frequency.setValueAtTime(hz(m.from ?? word[0].p), t);
    mix.gain.setValueAtTime(0, t);
    for (const s of word) {
      const d = s.d * sp;
      const shape = SHAPES[s.v] ?? SHAPES.a;
      osc.frequency.linearRampToValueAtTime(hz(s.p), x + d);
      mix.gain.setTargetAtTime(s.g * (m.gain ?? 1) * 1.5, x, Math.min(0.03, d * 0.25));
      for (let i = 0; i < 3; i++) {
        f[i].frequency.setTargetAtTime(shape[i] * who.size, x, Math.min(0.05, d * 0.3));
        a[i].gain.setTargetAtTime(shape[i + 3], x, Math.min(0.05, d * 0.3));
      }
      x += d;
    }
    mix.gain.setTargetAtTime(0, x, 0.028);
    if (m.phone) {
      const hp = v.biquad('highpass', 520, 0.8);
      const lp = v.biquad('lowpass', 2700, 1.4);
      const dirt = v.shaper(this.rig.buzz);
      const g = v.gain(0.62);
      mix.connect(hp).connect(dirt).connect(lp).connect(g).connect(v.out);
    } else mix.connect(v.out);
    return total;
  }

  // ------------------------------------------------------------------ vocabulary

  mm(now: number, t: number, gain = 0.6): void {
    const up = rnd() < 0.5;
    this.say(now, t, [{ v: 'm', d: 0.09, p: 0, g: 0.7 }, { v: 'm', d: 0.16, p: up ? 5 : 3, g: 1 }, { v: 'm', d: 0.2, p: up ? 0 : -2, g: 0.7 }], { gain, prio: 3, from: -2, air: 0.04 });
  }
  /** a contented hum, a small tune of its own */
  hum(now: number, t: number, beat: number, gain = 0.5): void {
    this.say(now, t, [
      { v: 'm', d: beat * 0.9, p: 0, g: 0.8 }, { v: 'n', d: beat * 0.1, p: 3, g: 0.6 }, { v: 'm', d: beat * 0.9, p: 3, g: 1 },
      { v: 'n', d: beat * 0.1, p: 0, g: 0.6 }, { v: 'm', d: beat * 1.6, p: 0, g: 0.9 },
    ], { gain, prio: 3, air: 0.06, shake: 26, speed: 1 / this.who.speed });
  }
  ah(now: number, t: number, gain = 0.6): void {
    this.say(now, t, [{ v: 'h', d: 0.07, p: 4, g: 0.5 }, { v: 'a', d: 0.18, p: 5, g: 1 }, { v: 'a', d: 0.34, p: -4, g: 0.7 }], { gain, from: 2, air: 0.28 });
  }
  oh(now: number, t: number, gain = 0.7): void {
    this.say(now, t, [{ v: 'o', d: 0.1, p: 7, g: 1 }, { v: 'o', d: 0.12, p: 5, g: 1 }, { v: 'u', d: 0.16, p: 0, g: 0.7 }], { gain, from: 2 });
  }
  ow(now: number, t: number, gain = 1, high = 0): void {
    this.say(now, t, [{ v: 'a', d: 0.05, p: 9 + high, g: 1 }, { v: 'a', d: 0.13, p: 12 + high, g: 1.1 }, { v: 'o', d: 0.09, p: 8 + high, g: 1 }, { v: 'u', d: 0.18, p: 0, g: 0.7 }], { gain, from: 3, prio: 8, rough: 0.14 });
  }
  /** the same, by somebody whose face is asleep */
  mumble(now: number, t: number, gain = 0.6): void {
    this.say(now, t, [{ v: 'm', d: 0.08, p: 4, g: 1 }, { v: 'u', d: 0.14, p: 5, g: 0.8 }, { v: 'm', d: 0.2, p: -3, g: 0.6 }], { gain, from: 2, prio: 6 });
  }
  hrm(now: number, t: number, gain = 0.7): void {
    this.say(now, t, [{ v: 'h', d: 0.05, p: -5, g: 0.7 }, { v: 'm', d: 0.14, p: -2, g: 1 }, { v: 'm', d: 0.2, p: -8, g: 0.8 }], { gain, from: -7, rough: 0.6 });
  }
  gag(now: number, t: number, gain = 1, level = 1): void {
    this.say(now, t, [
      { v: 'h', d: 0.04, p: 0, g: 0.9 }, { v: 'e', d: 0.09, p: 5 + level * 2, g: 1.1 }, { v: 'o', d: 0.03, p: 3, g: 0.05 },
      { v: 'a', d: 0.07, p: 4, g: 1 }, { v: 'u', d: 0.14, p: -5, g: 0.8 },
    ], { gain, from: -3, prio: 8, rough: 0.72, flap: 38, air: 0.3 });
  }
  cough(now: number, t: number, gain = 0.9, n = 2): void {
    const w: Syllable[] = [];
    for (let i = 0; i < n; i++) w.push({ v: 'h', d: 0.035, p: 4 - i, g: 1.3 }, { v: 'a', d: 0.075, p: -3 - i, g: 0.8 }, { v: 'u', d: 0.08, p: -6, g: 0.02 });
    this.say(now, t, w, { gain, from: 5, prio: 6, rough: 0.5, air: 0.72 });
  }
  /** The big one. Sweeps every vowel he owns and rattles the glasses. */
  burp(now: number, t: number, sec: number, gain = 1): void {
    const u = sec / 10;
    this.say(now, t, [
      { v: 'u', d: u * 0.5, p: -8, g: 0.6 }, { v: 'o', d: u * 0.7, p: -3, g: 1 }, { v: 'a', d: u * 2, p: -1, g: 1.1 }, { v: 'e', d: u * 1.1, p: -4, g: 1.05 },
      { v: 'a', d: u * 1.5, p: 1, g: 1.1 }, { v: 'o', d: u * 1.4, p: -5, g: 1 }, { v: 'a', d: u * 0.9, p: -3, g: 1 }, { v: 'o', d: u * 0.9, p: -8, g: 0.9 },
      { v: 'u', d: u * 0.7, p: -11, g: 0.6 }, { v: 'a', d: u * 0.3, p: -9, g: 0.8 },
    ], { gain: gain * 1.25, from: -12, prio: 9, rough: 0.68, flap: 27, air: 0.1, shake: 20, tag: 'burp', speed: 1 / this.who.speed });
  }
  growl(now: number, t: number, sec: number, gain = 0.6): void {
    this.say(now, t, [{ v: 'u', d: sec * 0.3, p: -9, g: 0.8 }, { v: 'o', d: sec * 0.4, p: -7, g: 1 }, { v: 'm', d: sec * 0.3, p: -12, g: 0.7 }], { gain, from: -14, prio: 3, rough: 0.85, flap: 23, tag: 'growl' });
  }
  /** in through the nose, out through the lips */
  snore(now: number, t: number, gain = 0.8): void {
    const n = this.say(now, t, [
      { v: 'n', d: 0.2, p: -12, g: 0.4 }, { v: 'o', d: 0.55, p: -9, g: 1 }, { v: 'e', d: 0.25, p: -7, g: 0.9 }, { v: 'n', d: 0.25, p: -9, g: 0.02 },
    ], { gain, from: -15, prio: 5, rough: 0.9, flap: 21, air: 0.42, tag: 'snore' });
    if (n) this.whistle(now, t + n + 0.12, 0.8, 26, 16, gain * 0.13, 0.5);
  }
  sneeze(now: number, t: number, gain = 1): void {
    this.say(now, t, [{ v: 'a', d: 0.07, p: 9, g: 0.9 }, { v: 'h', d: 0.02, p: 12, g: 0.1 }, { v: 'u', d: 0.12, p: 14, g: 1.1 }, { v: 'u', d: 0.26, p: -2, g: 0.8 }], { gain, from: 4, prio: 8, air: 0.35 });
    const v = this.pool.get(now, 8, gain);
    if (!v) return;
    const at = t + 0.08;
    const e = v.gain(0);
    const end = pluck(e.gain, at, 0.012, 0.42, 0.75);
    const n = v.tape(this.rig.tapes.white, at, end);
    const bp = v.biquad('bandpass', 4200, 0.8);
    bp.frequency.setValueAtTime(5200, at);
    bp.frequency.exponentialRampToValueAtTime(1300, at + 0.4);
    n.connect(bp).connect(e).connect(v.out);
  }
  yawn(now: number, t: number, gain = 0.8): void {
    const n = this.say(now, t, [
      { v: 'h', d: 0.25, p: 2, g: 0.35 }, { v: 'o', d: 0.4, p: 9, g: 0.8 }, { v: 'a', d: 0.55, p: 12, g: 1 }, { v: 'a', d: 0.4, p: 5, g: 0.8 }, { v: 'o', d: 0.35, p: -3, g: 0.5 }, { v: 'm', d: 0.15, p: -5, g: 0.4 },
    ], { gain, from: -2, prio: 6, air: 0.4, shake: 30 });
    if (n) for (let i = 0; i < 2; i++) this.smack(now, t + n + 0.18 + i * 0.17, gain * 0.35);
  }
  hiccup(now: number, t: number, gain = 0.9): void {
    this.say(now, t, [{ v: 'h', d: 0.022, p: 6, g: 0.6 }, { v: 'i', d: 0.055, p: 19, g: 1.2 }, { v: 'u', d: 0.02, p: 12, g: 0 }], { gain, from: 5, prio: 7, air: 0.18, shake: 0 });
  }
  kiss(now: number, t: number, gain = 0.9): void {
    this.say(now, t, [{ v: 'm', d: 0.17, p: 4, g: 0.9 }, { v: 'u', d: 0.05, p: 5, g: 0.2 }], { gain: gain * 0.6, from: 0, prio: 6 });
    const v = this.pool.get(now, 6, gain);
    if (!v) return;
    const at = t + 0.19;
    const e = v.gain(0);
    const end = pluck(e.gain, at, 0.004, 0.09, 0.4);
    const o = v.osc('sine', 620, at, end);
    o.frequency.exponentialRampToValueAtTime(2300, at + 0.06);
    o.connect(e);
    const n = v.tape(this.rig.tapes.white, at, end);
    const bp = v.biquad('bandpass', 2600, 3);
    n.connect(bp).connect(e).connect(v.out);
    this.say(now, at + 0.05, [{ v: 'a', d: 0.16, p: 5, g: 0.8 }, { v: 'a', d: 0.1, p: 0, g: 0.5 }], { gain: gain * 0.6, from: 7, prio: 6, air: 0.3, tag: 'kiss' });
  }
  /** Nonsense down a bad line. */
  talk(now: number, t: number, sec: number, gain = 0.85): void {
    const w: Syllable[] = [];
    let x = 0;
    let p = 0;
    const vowels = 'aeiouoaea';
    while (x < sec) {
      const words = 2 + ((rnd() * 4) | 0);
      for (let i = 0; i < words; i++) {
        p = between(-4, 8) * 0.6 + p * 0.4;
        const d = between(0.07, 0.15);
        w.push({ v: rnd() < 0.3 ? 'm' : 'n', d: 0.03, p, g: 0.35 }, { v: vowels[(rnd() * vowels.length) | 0], d, p: p + between(-2, 3), g: 1 });
        x += d + 0.03;
      }
      const gap = between(0.08, 0.26);
      w.push({ v: 'u', d: gap, p: rnd() < 0.35 ? 9 : -3, g: 0.01 });
      x += gap;
    }
    this.say(now, t, w, { gain, prio: 6, phone: true, tag: 'talk', shake: 0 });
  }
  /** lips, wet */
  smack(now: number, t: number, gain = 0.3, pan = 0): void {
    const v: Voice | null = this.pool.get(now, 2, gain, pan);
    if (!v) return;
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.002, 0.06, 0.9);
    const o = v.osc('sine', between(420, 560), t, end);
    o.frequency.exponentialRampToValueAtTime(between(1100, 1500), t + 0.035);
    const n = v.tape(this.rig.tapes.squelch[(rnd() * 4) | 0], t, end, between(1.1, 1.5), 0);
    o.connect(e);
    n.connect(e).connect(v.out);
  }
  whistle(now: number, t: number, sec: number, p0: number, p1: number, gain: number, air = 0.25): void {
    const v = this.pool.get(now, 4, gain);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, 0.06, sec * 0.7, sec * 0.3, 1);
    const o = v.osc('sine', this.key.hz(p0), t, end);
    o.frequency.exponentialRampToValueAtTime(this.key.hz(p1), t + sec);
    const n = v.tape(this.rig.tapes.white, t, end);
    const bp = v.biquad('bandpass', this.key.hz(p0), 14);
    bp.frequency.setValueAtTime(this.key.hz(p0), t);
    bp.frequency.exponentialRampToValueAtTime(this.key.hz(p1), t + sec);
    const g = v.gain(air * 3);
    o.connect(e);
    n.connect(bp).connect(g).connect(e).connect(v.out);
  }
}
