/** The dinner band. Every instrument is something you can do with a mouth, near enough. */
import type { Key } from './theory.ts';
import type { Vowel } from './song.ts';
import { SHAPES } from './mouth.ts';
import { between, pluck, rnd, swell, vary, type Pool, type Rig } from './rig.ts';

/** Fade a running parameter and forget everything that was planned for it. */
function hush(p: AudioParam, now: number, tau: number): void {
  p.cancelScheduledValues(now);
  p.setTargetAtTime(0, now, tau);
}

/**
 * A comb-and-paper soloist. One set of oscillators runs for ever and is only opened and shut, so slides and vowels are
 * continuous and nothing is allocated per note.
 */
export class Kazoo {
  readonly out: GainNode;
  private readonly osc: OscillatorNode[] = [];
  private readonly amp: GainNode;
  private readonly f: BiquadFilterNode[] = [];
  private readonly a: GainNode[] = [];
  private readonly vib: GainNode;
  private readonly size: number;

  constructor(rig: Rig, dest: AudioNode, sway: AudioNode, size: number, spread: number) {
    const c = rig.ctx;
    this.size = size;
    this.out = c.createGain();
    this.amp = c.createGain();
    this.amp.gain.value = 0;
    this.vib = c.createGain();
    this.vib.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.frequency.value = 5.7;
    lfo.connect(this.vib);
    lfo.start();
    const pre = c.createGain();
    pre.gain.value = 0.42;
    for (const d of [-spread, spread]) {
      const o = c.createOscillator();
      o.setPeriodicWave(rig.waves.reed);
      o.frequency.value = 220;
      o.detune.value = d;
      this.vib.connect(o.detune);
      sway.connect(o.detune);
      o.connect(pre);
      o.start();
      this.osc.push(o);
    }
    const buzz = c.createWaveShaper();
    buzz.curve = rig.buzz;
    pre.connect(buzz);
    for (let i = 0; i < 3; i++) {
      const b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = SHAPES.a[i] * size;
      b.Q.value = 2.6 + i;
      const g = c.createGain();
      g.gain.value = SHAPES.a[i + 3];
      buzz.connect(b).connect(g).connect(this.amp);
      this.f.push(b);
      this.a.push(g);
    }
    // the paper itself: a nasal edge that never changes, and a little of the hum behind it
    const nose = c.createBiquadFilter();
    nose.type = 'bandpass';
    nose.frequency.value = 1750;
    nose.Q.value = 1.1;
    const ng = c.createGain();
    ng.gain.value = 0.26;
    buzz.connect(nose).connect(ng).connect(this.amp);
    const chest = c.createBiquadFilter();
    chest.type = 'lowpass';
    chest.frequency.value = 520;
    const cg = c.createGain();
    cg.gain.value = 0.2;
    buzz.connect(chest).connect(cg).connect(this.amp);
    const dc = c.createBiquadFilter();
    dc.type = 'highpass';
    dc.frequency.value = 90;
    this.amp.connect(dc).connect(this.out).connect(dest);
  }
  private shape(t: number, v: string, tau: number): void {
    const s = SHAPES[v] ?? SHAPES.a;
    for (let i = 0; i < 3; i++) {
      this.f[i].frequency.setTargetAtTime(s[i] * this.size, t, tau);
      this.a[i].gain.setTargetAtTime(s[i + 3], t, tau);
    }
  }
  /** `glide` is a time constant. `scoop` starts the note that many semitones off and lets it bend home. */
  note(t: number, hz: number, dur: number, gain: number, vowel: Vowel | string, glide = 0.006, scoop = 0): void {
    for (const o of this.osc) {
      if (scoop) {
        o.frequency.setTargetAtTime(hz * Math.pow(2, scoop / 12), t, 0.002);
        o.frequency.setTargetAtTime(hz, t + 0.03, Math.max(glide, 0.035));
      } else o.frequency.setTargetAtTime(hz, t, glide);
    }
    if (vowel === 'w') {
      this.shape(t, 'u', 0.004);
      this.shape(t + Math.min(0.05, dur * 0.25), 'a', 0.035);
    } else this.shape(t, vowel, 0.012);
    this.amp.gain.setTargetAtTime(gain, t, 0.007);
    this.amp.gain.setTargetAtTime(gain * 0.72, t + 0.06, 0.09);
    this.amp.gain.setTargetAtTime(0, t + Math.max(0.03, dur - 0.028), 0.014);
    this.vib.gain.setTargetAtTime(4, t, 0.01);
    if (dur > 0.24) this.vib.gain.setTargetAtTime(26, t + 0.16, 0.09);
  }
  stop(now: number, tau = 0.008): void {
    hush(this.amp.gain, now, tau);
    hush(this.vib.gain, now, 0.01);
    for (const o of this.osc) o.frequency.cancelScheduledValues(now);
    for (let i = 0; i < 3; i++) {
      this.f[i].frequency.cancelScheduledValues(now);
      this.a[i].gain.cancelScheduledValues(now);
    }
  }
}

/** Puckered lips, for the exotica bits. */
export class Whistler {
  private readonly osc: OscillatorNode;
  private readonly amp: GainNode;
  private readonly bp: BiquadFilterNode;
  private readonly vib: GainNode;

  constructor(rig: Rig, dest: AudioNode, sway: AudioNode) {
    const c = rig.ctx;
    this.osc = c.createOscillator();
    this.osc.frequency.value = 880;
    sway.connect(this.osc.detune);
    this.vib = c.createGain();
    this.vib.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.frequency.value = 6.1;
    lfo.connect(this.vib).connect(this.osc.detune);
    lfo.start();
    this.amp = c.createGain();
    this.amp.gain.value = 0;
    const air = c.createBufferSource();
    air.buffer = rig.tapes.white;
    air.loop = true;
    this.bp = c.createBiquadFilter();
    this.bp.type = 'bandpass';
    this.bp.Q.value = 9;
    this.bp.frequency.value = 880;
    const ag = c.createGain();
    ag.gain.value = 0.5;
    air.connect(this.bp).connect(ag).connect(this.amp);
    air.start();
    // a touch of the octave, so small speakers and small ears find it
    const warm = c.createWaveShaper();
    warm.curve = rig.buzz;
    const wg = c.createGain();
    wg.gain.value = 0.35;
    this.osc.connect(this.amp);
    this.osc.connect(wg).connect(warm).connect(this.amp);
    const dc = c.createBiquadFilter();
    dc.type = 'highpass';
    dc.frequency.value = 160;
    this.amp.connect(dc).connect(dest);
    this.osc.start();
  }
  note(t: number, hz: number, dur: number, gain: number, glide: number): void {
    this.osc.frequency.setTargetAtTime(hz * 0.94, t, 0.004);
    this.osc.frequency.setTargetAtTime(hz, t + 0.02, Math.max(0.018, glide));
    this.bp.frequency.setTargetAtTime(hz, t, 0.01);
    this.amp.gain.setTargetAtTime(gain, t, 0.018);
    this.amp.gain.setTargetAtTime(0, t + Math.max(0.05, dur - 0.05), 0.024);
    this.vib.gain.setTargetAtTime(6, t, 0.01);
    if (dur > 0.24) this.vib.gain.setTargetAtTime(34, t + 0.14, 0.08);
  }
  stop(now: number, tau = 0.008): void {
    hush(this.amp.gain, now, tau);
    hush(this.vib.gain, now, 0.01);
    this.osc.frequency.cancelScheduledValues(now);
    this.bp.frequency.cancelScheduledValues(now);
  }
}

/** The bass is somebody swallowing in tune: a resonance that opens and shuts like a gullet. */
export class Gulper {
  private readonly osc: OscillatorNode;
  private readonly sub: OscillatorNode;
  private readonly lp: BiquadFilterNode;
  private readonly amp: GainNode;

  constructor(rig: Rig, dest: AudioNode, sway: AudioNode) {
    const c = rig.ctx;
    this.osc = c.createOscillator();
    this.osc.setPeriodicWave(rig.waves.glottis);
    this.sub = c.createOscillator();
    this.sub.type = 'triangle';
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.Q.value = 11;
    this.lp.frequency.value = 200;
    this.amp = c.createGain();
    this.amp.gain.value = 0;
    const g1 = c.createGain();
    g1.gain.value = 0.5;
    const g2 = c.createGain();
    g2.gain.value = 0.55;
    this.osc.connect(g1).connect(this.lp).connect(this.amp);
    this.sub.connect(g2).connect(this.amp);
    const warm = c.createWaveShaper();
    warm.curve = rig.buzz;
    const mix = c.createGain();
    mix.gain.value = 0.5;
    const dc = c.createBiquadFilter();
    dc.type = 'highpass';
    dc.frequency.value = 38;
    this.amp.connect(mix).connect(warm).connect(dc).connect(dest);
    for (const o of [this.osc, this.sub]) {
      o.frequency.value = 73;
      sway.connect(o.detune);
      o.start();
    }
  }
  note(t: number, hz: number, dur: number, gain: number, glide = 0.012, scoop = -5): void {
    for (const o of [this.osc, this.sub]) {
      o.frequency.setTargetAtTime(hz * Math.pow(2, scoop / 12), t, 0.001);
      o.frequency.setTargetAtTime(hz, t + 0.012, Math.max(0.014, glide));
    }
    // "gl" - "ulp"
    this.lp.frequency.setTargetAtTime(vary(1250, 0.2), t, 0.012);
    this.lp.frequency.setTargetAtTime(260, t + 0.045, 0.05);
    this.lp.frequency.setTargetAtTime(420, t + Math.max(0.1, dur * 0.7), 0.03);
    this.amp.gain.setTargetAtTime(gain, t, 0.006);
    this.amp.gain.setTargetAtTime(gain * 0.6, t + 0.09, 0.14);
    this.amp.gain.setTargetAtTime(0, t + Math.max(0.05, dur - 0.03), 0.022);
  }
  stop(now: number, tau = 0.01): void {
    hush(this.amp.gain, now, tau);
    this.osc.frequency.cancelScheduledValues(now);
    this.sub.frequency.cancelScheduledValues(now);
    this.lp.frequency.cancelScheduledValues(now);
  }
}

/** Three sticky strings that never let go of the last note. Only heard when there is sugar. */
export class Strings {
  private readonly osc: OscillatorNode[] = [];
  private readonly amp: GainNode;

  constructor(rig: Rig, dest: AudioNode, sway: AudioNode) {
    const c = rig.ctx;
    this.amp = c.createGain();
    this.amp.gain.value = 0;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2300;
    lp.Q.value = 0.8;
    const vib = c.createGain();
    vib.gain.value = 16;
    const lfo = c.createOscillator();
    lfo.frequency.value = 5.1;
    lfo.connect(vib);
    lfo.start();
    for (let i = 0; i < 3; i++) {
      for (const d of [-7, 7]) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = 220 + i * 60;
        o.detune.value = d + i;
        vib.connect(o.detune);
        sway.connect(o.detune);
        o.connect(lp);
        o.start();
        this.osc.push(o);
      }
    }
    lp.connect(this.amp).connect(dest);
  }
  chord(t: number, a: number, b: number, c: number, gain: number): void {
    const f = [a, b, c];
    for (let i = 0; i < 6; i++) this.osc[i].frequency.setTargetAtTime(f[i >> 1], t, 0.075 + (i >> 1) * 0.03);
    this.amp.gain.setTargetAtTime(gain, t, 0.12);
  }
  stop(now: number, tau = 0.02): void {
    hush(this.amp.gain, now, tau);
    for (const o of this.osc) o.frequency.cancelScheduledValues(now);
  }
}

/** Everything that is struck, popped, clicked or scraped. */
export class Kit {
  private readonly rig: Rig;
  private readonly pool: Pool;
  private readonly key: Key;

  constructor(rig: Rig, pool: Pool, key: Key) {
    this.rig = rig;
    this.pool = pool;
    this.key = key;
  }
  /** tongue off the roof of the mouth */
  click(now: number, t: number, gain: number, high = 1, pan = 0): void {
    const v = this.pool.get(now, 3, gain, pan);
    if (!v) return;
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.0015, 0.055, 1);
    const f = vary(1180 * high, 0.03);
    const o = v.osc('sine', f * 1.7, t, end);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.014);
    const e2 = v.gain(0);
    const end2 = pluck(e2.gain, t, 0.001, 0.024, 0.5);
    const o2 = v.osc('triangle', f * 2.42, t, end2);
    o.connect(e).connect(v.out);
    o2.connect(e2).connect(v.out);
    const n = v.tape(this.rig.tapes.white, t, end2);
    const bp = v.biquad('bandpass', 2500 * high, 2);
    n.connect(bp).connect(e2);
  }
  /** lips: tuned to the key, so the congas sing along */
  pop(now: number, t: number, gain: number, note: number, pan = 0): void {
    const v = this.pool.get(now, 3, gain, pan);
    if (!v) return;
    const f = this.key.hz(note);
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.002, 0.15, 1);
    const o = v.osc('sine', f * 0.55, t, end);
    o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.012);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    o.connect(e).connect(v.out);
    const e2 = v.gain(0);
    const end2 = pluck(e2.gain, t, 0.001, 0.03, 0.34);
    const n = v.tape(this.rig.tapes.white, t, end2);
    const bp = v.biquad('bandpass', f * 5, 1.6);
    n.connect(bp).connect(e2).connect(v.out);
  }
  /** a hand on a wet cheek */
  slap(now: number, t: number, gain: number, pan = 0): void {
    const v = this.pool.get(now, 4, gain, pan);
    if (!v) return;
    const bp = v.biquad('bandpass', vary(1500, 0.1), 0.9);
    const n = v.tape(this.rig.tapes.white, t, t + 0.24);
    for (let i = 0; i < 3; i++) {
      const e = v.gain(0);
      pluck(e.gain, t + i * 0.009, 0.001, i === 2 ? 0.12 : 0.018, i === 2 ? 1 : 0.7);
      bp.connect(e).connect(v.out);
    }
    n.connect(bp);
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.001, 0.07, 0.6);
    const o = v.osc('triangle', 330, t, end);
    o.frequency.exponentialRampToValueAtTime(170, t + 0.05);
    o.connect(e).connect(v.out);
  }
  /** air between the front teeth */
  tss(now: number, t: number, gain: number, len = 0.045, f = 7200, pan = 0): void {
    const v = this.pool.get(now, 1, gain, pan);
    if (!v) return;
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.003, len, 1);
    const n = v.tape(this.rig.tapes.white, t, end);
    const hp = v.biquad('highpass', vary(f, 0.06), 0.9);
    n.connect(hp).connect(e).connect(v.out);
  }
  /** teeth dragged over teeth */
  scrape(now: number, t: number, gain: number, len: number, rate: number): void {
    const v = this.pool.get(now, 1, gain, 0.22);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, len * 0.5, len * 0.35, 0.03, 1);
    const n = v.tape(this.rig.tapes.scrape, t, end, rate * 0.86, 0);
    n.playbackRate.linearRampToValueAtTime(rate * 1.25, t + len);
    const bp = v.biquad('bandpass', 3300, 1.3);
    bp.frequency.linearRampToValueAtTime(4300, t + len);
    n.connect(bp).connect(e).connect(v.out);
  }
  /** a slow breath, brushed */
  brush(now: number, t: number, gain: number, len: number): void {
    const v = this.pool.get(now, 1, gain, -0.15);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, len * 0.45, 0.01, len * 0.6, 1);
    const n = v.tape(this.rig.tapes.white, t, end, 0.8);
    const bp = v.biquad('bandpass', 1900, 0.7);
    bp.frequency.linearRampToValueAtTime(3400, t + len * 0.45);
    bp.frequency.linearRampToValueAtTime(1500, t + len);
    n.connect(bp).connect(e).connect(v.out);
  }
  /** short stab of clenched teeth */
  stab(now: number, t: number, notes: readonly number[], count: number, gain: number, len: number, bright: number, detune: number): void {
    const v = this.pool.get(now, 4, gain, -0.18);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, 0.006, len * 0.6, 0.09, 0.5);
    const b1 = v.biquad('bandpass', 620, 1.1);
    b1.frequency.setValueAtTime(480, t);
    b1.frequency.linearRampToValueAtTime(900 * bright, t + 0.05);
    const b2 = v.biquad('bandpass', 1850 * bright, 1.8);
    const g2 = v.gain(0.6);
    for (let i = 0; i < count; i++) {
      const o = v.osc(this.rig.waves.choir, notes[i], t, end);
      o.detune.setValueAtTime(detune + (i - 1) * 4, t);
      o.connect(b1);
      o.connect(b2);
    }
    b1.connect(e);
    b2.connect(g2).connect(e).connect(v.out);
  }
  /** lips on a long note: what is left of the pad when nobody plays offbeats */
  hold(now: number, t: number, notes: readonly number[], count: number, gain: number, len: number, detune: number): void {
    const v = this.pool.get(now, 2, gain, 0.1);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, len * 0.35, len * 0.35, len * 0.4, 0.3);
    const lp = v.biquad('lowpass', 850, 1.2);
    for (let i = 0; i < count; i++) {
      const o = v.osc(this.rig.waves.choir, notes[i], t, end);
      o.detune.setValueAtTime(detune + (i % 2 ? 7 : -7), t);
      o.connect(lp);
    }
    lp.connect(e).connect(v.out);
  }
  /** Lounge vibraphone. The motor is slow because it is late. */
  vibe(now: number, t: number, hz: number, gain: number, len: number, detune = 0, glassy = 0, pan = 0): void {
    const v = this.pool.get(now, 4, gain, pan);
    if (!v) return;
    const trem = v.gain(0.86);
    const motor = v.osc('sine', 4.6, t, t + len * 1.72);
    const md = v.gain(0.14);
    motor.connect(md).connect(trem.gain);
    const parts = glassy ? [1, 3, 5.4] : [1, 4, 9.6];
    const amps = glassy ? [1, 0.42, 0.24] : [1, 0.26, 0.07];
    for (let i = 0; i < 3; i++) {
      const f = hz * parts[i];
      if (f > 15000) continue;
      const e = v.gain(0);
      const end = pluck(e.gain, t, 0.002, len / (1 + i * 1.6), amps[i] * 0.7);
      const o = v.osc('sine', f, t, end);
      o.detune.setValueAtTime(detune, t);
      o.connect(e).connect(trem);
    }
    trem.connect(v.out);
  }
  /** Somebody blowing over a bottle, minty. */
  flute(now: number, t: number, hz: number, gain: number, len: number, pan: number): void {
    const v = this.pool.get(now, 2, gain, pan);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, len * 0.4, len * 0.2, len * 0.5, 1);
    const n = v.tape(this.rig.tapes.white, t, end);
    const b = v.biquad('bandpass', hz, 26);
    const b2 = v.biquad('bandpass', hz * 2.01, 30);
    const g = v.gain(3.4);
    const g2 = v.gain(1.5);
    const air = v.biquad('highpass', 5200, 0.7);
    const ga = v.gain(0.07);
    n.connect(b).connect(g).connect(e);
    n.connect(b2).connect(g2).connect(e);
    n.connect(air).connect(ga).connect(e).connect(v.out);
  }
  /** Espresso cups, or a cow. */
  bell(now: number, t: number, gain: number, open: boolean): void {
    const v = this.pool.get(now, 2, gain, 0.25);
    if (!v) return;
    const f = this.key.tonic(540);
    const bp = v.biquad('bandpass', f * 2.2, 1.4);
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.001, open ? 0.2 : 0.07, 0.55);
    for (const r of [1, 1.482]) v.osc('square', f * r, t, end).connect(bp);
    bp.connect(e).connect(v.out);
  }
  /** Knife on a radiator. */
  steel(now: number, t: number, gain: number, hz: number, len = 0.5, pan = 0): void {
    const v = this.pool.get(now, 3, gain, pan);
    if (!v) return;
    const r = [1, 2.76, 5.4, 8.93];
    for (let i = 0; i < 4; i++) {
      const f = hz * r[i] * between(0.996, 1.004);
      if (f > 14000) continue;
      const e = v.gain(0);
      const end = pluck(e.gain, t, 0.0008, len / (1 + i * 0.7), [0.5, 0.45, 0.3, 0.2][i]);
      v.osc('sine', f, t, end).connect(e).connect(v.out);
    }
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.0006, 0.05, 0.4);
    const n = v.tape(this.rig.tapes.white, t, end);
    const hp = v.biquad('highpass', 5000, 1);
    n.connect(hp).connect(e).connect(v.out);
  }
  /** one bubble */
  blip(now: number, t: number, hz: number, gain: number, pan = 0): void {
    const v = this.pool.get(now, 1, gain, pan);
    if (!v) return;
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.004, 0.07, 1);
    const o = v.osc('sine', hz * 0.72, t, end);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.028);
    o.frequency.exponentialRampToValueAtTime(hz * 1.5, t + 0.07);
    o.connect(e).connect(v.out);
  }
  /** a balloon, a clean plate, a sour face */
  squeak(now: number, t: number, hz: number, gain: number, len = 0.09): void {
    const v = this.pool.get(now, 1, gain, rnd() - 0.5);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, 0.01, len, 0.04, 1);
    const o = v.osc('triangle', hz * 0.8, t, end);
    o.frequency.linearRampToValueAtTime(hz, t + len * 0.4);
    o.frequency.linearRampToValueAtTime(hz * between(0.9, 1.25), t + len);
    const l = v.osc('sine', 48, t, end);
    const d = v.gain(hz * 0.05);
    l.connect(d).connect(o.frequency);
    o.connect(e).connect(v.out);
  }
  /** air going in before a bite */
  inhale(now: number, t: number, len: number, gain: number, pan: number): void {
    const v = this.pool.get(now, 5, gain, pan);
    if (!v) return;
    const e = v.gain(0);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.25, t + len * 0.6);
    e.gain.linearRampToValueAtTime(1, t + len * 0.96);
    e.gain.setTargetAtTime(0, t + len * 0.96, 0.006);
    const n = v.tape(this.rig.tapes.white, t, t + len + 0.06);
    const b = v.biquad('bandpass', 900, 1.7);
    b.frequency.exponentialRampToValueAtTime(3600, t + len);
    n.connect(b).connect(e).connect(v.out);
  }
  /** loose lips: a drum roll with spit in it */
  razz(now: number, t: number, len: number, gain: number, f0 = 62, f1 = 88): void {
    const v = this.pool.get(now, 4, gain);
    if (!v) return;
    const e = v.gain(0);
    const end = swell(e.gain, t, len * 0.7, len * 0.25, 0.08, 1);
    const n = v.tape(this.rig.tapes.white, t, end);
    const flap = v.gain(0.5);
    const l = v.osc('sawtooth', f0 / 3, t, end);
    l.frequency.linearRampToValueAtTime(f1 / 3, t + len);
    const d = v.gain(0.5);
    l.connect(d).connect(flap.gain);
    const lp = v.biquad('bandpass', 700, 0.6);
    lp.frequency.linearRampToValueAtTime(1500, t + len);
    const o = v.osc(this.rig.waves.glottis, f0, t, end);
    o.frequency.linearRampToValueAtTime(f1, t + len);
    const g = v.gain(0.5);
    o.connect(g).connect(flap);
    n.connect(lp).connect(flap).connect(e).connect(v.out);
  }
}
