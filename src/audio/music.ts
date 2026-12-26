/**
 * The band and its conductor. The conductor is the jaw: positions come from sim.beat and nothing else.
 * Every rendered frame the next sixteenths that fall inside a short look-ahead are placed on the audio clock, once each.
 */
import type { View } from '../contracts.ts';
import type { FlavourId } from '../sim/foods.ts';
import { FLAVOUR_IDS } from '../sim/rules.ts';
import type { Sim } from '../sim/sim.ts';
import { STEP } from '../sim/types.ts';
import { Gulper, Kazoo, Kit, Strings, Whistler } from './band.ts';
import { HOST_KEYS, Mouth } from './mouth.ts';
import { between, Pool, ramp, rnd, type Rig } from './rig.ts';
import {
  BELL_DOUBLE, CLAVE, CLICKS_16, CONGA, CONGA_BUSY, CHORDS_A, FORM, GUIRO, isRest, LEAD_A, SHAKER, SHAKER_FAST, STABS, type Chord,
} from './song.ts';
import type { Key } from './theory.ts';

const LOOK = 0.09;
const OPEN = 19000;
const MUSIC_VOICES = 36;

const BIT = {} as Record<FlavourId, number>;
FLAVOUR_IDS.forEach((id, i) => (BIT[id] = 1 << i));

type Part = 'none' | 'lounge' | 'groove' | 'pickup' | 'leadin' | 'rush' | 'calm';

export class Music {
  readonly pool: Pool;
  readonly kit: Kit;
  /** for measuring: called for every note of the tune, bass and slam cue that is placed */
  onNote: ((what: string, step: number, t: number, hz: number) => void) | null = null;

  private readonly rig: Rig;
  private readonly key: Key;
  private readonly lead: Kazoo;
  private readonly bone: Kazoo;
  private readonly whistler: Whistler;
  private readonly bass: Gulper;
  private readonly strings: Strings;
  private readonly crooner: Mouth;

  // shared colour
  private readonly pitch: ConstantSourceNode;
  private readonly drunk: GainNode;
  private readonly wobble: GainNode;
  private readonly clean: GainNode;
  private readonly dirty: GainNode;
  private readonly wah: BiquadFilterNode;
  private readonly wahDepth: GainNode;
  private readonly muffle: BiquadFilterNode;
  private readonly level: GainNode;
  private readonly duck: GainNode;
  private readonly echoSend: GainNode;
  private readonly echoBack: GainNode;

  // the clock: beat `anchorB` sounds at `anchorT`, and `speed` beats go by per second
  private anchorT = 0;
  private anchorB = 0;
  private speed = 2;
  private lag = 1;
  private lastWall = 0;
  private lastNow = 0;
  private avgFrame = 1 / 60;
  private next = 0;
  private idle = 0;
  private fresh = true;
  private halted = false;
  private mode: View['mode'] = 'title';

  // where in the song
  private part: Part = 'none';
  private origin = 0;
  private energy = 0;
  private flavours = 0;
  private course = 0;
  private rushOrigin = 0;
  private dropped = false;
  private readonly chord = new Float64Array(4);
  private chordNow: Chord | null = null;

  constructor(rig: Rig, dest: AudioNode, key: Key, offline: boolean) {
    this.rig = rig;
    this.key = key;
    const c = rig.ctx;
    const node = (v: number): GainNode => {
      const g = c.createGain();
      g.gain.value = v;
      return g;
    };
    const band = node(1);
    const sway = node(1);
    this.pitch = c.createConstantSource();
    this.pitch.offset.value = 0;
    this.pitch.connect(sway);
    this.pitch.start();
    this.drunk = node(0);
    this.wobble = node(0);
    for (const [g, f] of [[this.drunk, 0.37], [this.wobble, 3.1]] as const) {
      const l = c.createOscillator();
      l.frequency.value = f;
      l.connect(g).connect(sway);
      l.start();
    }
    // clean and driven side by side
    this.clean = node(1);
    this.dirty = node(0);
    const pre = node(1.6);
    const hard = c.createWaveShaper();
    hard.curve = rig.hard;
    this.wah = c.createBiquadFilter();
    this.wah.type = 'peaking';
    this.wah.frequency.value = 1000;
    this.wah.Q.value = 2.4;
    this.wah.gain.value = 0;
    this.wahDepth = node(0);
    const wl = c.createOscillator();
    wl.frequency.value = 2.05;
    wl.connect(this.wahDepth).connect(this.wah.frequency);
    wl.start();
    band.connect(this.clean).connect(this.wah);
    band.connect(pre).connect(hard).connect(this.dirty).connect(this.wah);
    this.muffle = c.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = OPEN;
    this.muffle.Q.value = 0.8;
    this.wah.connect(this.muffle);
    this.level = node(0);
    this.duck = node(1);
    this.muffle.connect(this.level).connect(this.duck).connect(dest);
    // tails
    const delay = c.createDelay(1);
    delay.delayTime.value = 0.36;
    this.echoSend = node(0);
    this.echoBack = node(1);
    const fb = node(0.42);
    const damp = c.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2600;
    this.muffle.connect(this.echoSend).connect(delay).connect(damp).connect(this.echoBack).connect(this.level);
    damp.connect(fb).connect(delay);

    this.pool = new Pool(c, this.muffle, MUSIC_VOICES, offline);
    this.kit = new Kit(rig, this.pool, key);
    this.crooner = new Mouth(rig, this.pool, key);
    this.lead = new Kazoo(rig, band, sway, 1.06, 5);
    this.bone = new Kazoo(rig, band, sway, 0.8, 3);
    this.whistler = new Whistler(rig, band, sway);
    this.strings = new Strings(rig, band, sway);
    this.bass = new Gulper(rig, band, sway);
  }

  // ------------------------------------------------------------------ states

  /** A new mouth: silence now, first note in a few milliseconds. */
  reset(sim: Sim, now: number): void {
    this.hushAll(now, 0.004);
    const at = now + 0.02;
    ramp(this.level.gain, 0, now, 0.004);
    this.level.gain.setTargetAtTime(1, at, 0.002);
    // out of earshot, so these may jump
    for (const [p, v] of [[this.pitch.offset, 0], [this.muffle.frequency, OPEN], [this.duck.gain, 1]] as const) {
      p.cancelScheduledValues(now);
      p.setValueAtTime(v, at);
    }
    ramp(this.echoBack.gain, 0, now, 0.004);
    this.echoBack.gain.setTargetAtTime(1, now + 0.7, 0.05);
    this.next = 0;
    this.idle = 0;
    this.fresh = true;
    this.halted = false;
    this.part = 'none';
    this.origin = 0;
    this.rushOrigin = 0;
    this.energy = 0;
    this.dropped = false;
    this.chordNow = null;
    this.course = 0;
    this.key.lift = 0;
    this.flavours = -1;
    this.crooner.host('dennis');
    this.colour(sim, now);
  }
  /** The needle comes off the record. */
  collapse(now: number): void {
    this.halted = true;
    this.lead.stop(now + 0.25, 0.08);
    this.bone.stop(now + 0.2, 0.08);
    this.whistler.stop(now + 0.2, 0.08);
    this.bass.stop(now + 0.35, 0.1);
    this.strings.stop(now + 0.3, 0.1);
    ramp(this.pitch.offset, -3100, now, 0.2);
    ramp(this.muffle.frequency, 160, now + 0.05, 0.13);
    ramp(this.level.gain, 0, now + 0.12, 0.16);
    ramp(this.echoBack.gain, 0, now, 0.1);
  }
  private hushAll(now: number, tau: number): void {
    this.lead.stop(now, tau);
    this.bone.stop(now, tau);
    this.whistler.stop(now, tau);
    this.bass.stop(now, tau);
    this.strings.stop(now, tau);
    this.pool.killAll(now, tau);
  }
  /** The slam is the kick drum: the band makes room for it. */
  slam(now: number, strength: number): void {
    const g = this.duck.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(1 - 0.62 * strength, now, 0.005);
    g.setTargetAtTime(1, now + 0.07, 0.075);
  }
  /** Stop time: everybody listens to him. */
  hold(now: number): void {
    this.hushAll(now + 0.01, 0.03);
  }

  private has(id: FlavourId): boolean {
    return (this.flavours & BIT[id]) !== 0;
  }
  /** What has been swallowed changes the desk, the scale and the players. */
  private colour(sim: Sim, now: number): void {
    let bits = 0;
    for (const f of sim.active) bits |= BIT[f.id];
    if (bits === this.flavours) return;
    this.flavours = bits;
    this.key.flavour(this.has('hot'), this.has('sour'));
    this.chordNow = null;
    const tau = 0.09;
    const drive = (this.has('hot') ? 0.55 : 0) + (this.has('garlic') ? 0.3 : 0);
    ramp(this.dirty.gain, Math.min(0.7, drive) * 0.62, now, tau);
    ramp(this.clean.gain, 1 - Math.min(0.7, drive), now, tau);
    ramp(this.wah.gain, this.has('funk') ? 13 : 0, now, tau);
    ramp(this.wahDepth.gain, this.has('funk') ? 620 : 0, now, tau);
    ramp(this.wobble.gain, this.has('funk') ? 24 : 0, now, tau);
    ramp(this.drunk.gain, this.has('booze') ? 62 : 0, now, 0.3);
    ramp(this.echoSend.gain, this.has('cold') ? 0.42 : this.has('mint') ? 0.24 : 0.05, now, tau);
    if (!this.has('sweet')) this.strings.stop(now, 0.08);
    this.tone(now, 0.08);
  }
  private tone(now: number, tau: number): void {
    const paused = this.mode === 'pause';
    ramp(this.muffle.frequency, paused ? 420 : this.has('numb') ? 480 : OPEN, now, tau);
    ramp(this.level.gain, paused ? 0.5 : 1, now, tau);
  }

  // ------------------------------------------------------------------ the clock

  frame(sim: Sim, view: View, now: number, wall: number): void {
    const raw = this.lastWall ? wall - this.lastWall : 1 / 60;
    this.lastWall = wall;
    const dt = Math.max(0, Math.min(0.1, now - this.lastNow));
    this.lastNow = now;
    if (raw > 0.001 && raw < 0.25) {
      // the game drops time when frames are very slow, so measure how fast its clock really runs
      const r = Math.min(1, view.dt / raw);
      this.lag += (Math.max(0.2, r) - this.lag) * 0.15;
      this.avgFrame += (raw - this.avgFrame) * 0.1;
    }
    if (view.mode !== this.mode) {
      const was = this.mode;
      this.mode = view.mode;
      if (!this.halted && (was === 'pause' || view.mode === 'pause')) this.tone(now, 0.06);
      if (was === 'pause') this.idle = 0;
    }
    if (this.halted || view.mode === 'dead') return;
    this.colour(sim, now);

    const paused = view.mode === 'pause';
    let b = sim.beat;
    let speed = sim.bpm / 60;
    if (paused) {
      // the jaw stands still, the band noodles on behind closed lips
      this.idle += Math.min(raw, 0.1) * speed;
      b += this.idle;
    } else {
      b += view.alpha * STEP * speed;
      speed *= view.timeScale * this.lag;
      if (speed < 0.06) return; // hit-stop: hold the breath
    }

    if (this.fresh) {
      this.fresh = false;
      this.anchorT = now + 0.024;
      this.next = Math.max(0, Math.ceil(b * 4 - 0.3));
    } else {
      const late = this.anchorT + (b - this.anchorB) / this.speed - now;
      if (Math.abs(late) > 0.25) {
        this.anchorT = now;
        this.next = Math.ceil(b * 4 - 0.05);
      } else this.anchorT = now + late * Math.exp(-dt / 0.085);
    }
    this.anchorB = b;
    this.speed = speed;
    // the bite is heard on average half a frame after it is due, so the band leans back by the same amount
    const lean = Math.min(0.012, this.avgFrame * 0.5);
    const horizon = now + Math.min(0.32, Math.max(LOOK, this.avgFrame * 2.4));
    for (let guard = 0; guard < 24; guard++) {
      const t = this.anchorT + (this.next / 4 - b) / speed + lean;
      if (t >= horizon) break;
      const s = this.next++;
      if (t < now - 0.045) continue; // too late to be music
      this.step(s, Math.max(t, now + 0.002), 0.25 / speed, sim, now, paused);
    }
  }

  // ------------------------------------------------------------------ the arrangement

  private where(s: number, sim: Sim, paused: boolean): Part {
    if (this.mode === 'title' || this.mode === 'menu') return 'lounge';
    const b = s / 4;
    switch (sim.phase) {
      case 'course': return s < this.origin ? 'pickup' : 'groove';
      case 'rush':
        if (paused) return 'groove';
        if (b >= sim.phaseEnd - 0.01) return 'none';
        return b < sim.phaseEnd - 16.01 ? 'leadin' : 'rush';
      case 'calm': return 'calm';
      default: return 'none';
    }
  }

  private step(s: number, t: number, d: number, sim: Sim, now: number, paused: boolean): void {
    const was = this.part;
    // a course that starts mid-bar waits for the downbeat
    if (sim.phase === 'course' && was !== 'groove' && was !== 'pickup' && s > 0 && this.mode === 'play' && !paused) this.origin = Math.ceil(s / 16) * 16;
    const part = this.where(s, sim, paused);
    if (part !== was) {
      this.part = part;
      this.chordNow = null;
      if (part === 'rush') this.rushOrigin = Math.round((sim.phaseEnd - 16) * 4);
      if (part === 'calm' || part === 'lounge') this.origin = Math.ceil(s / 4) * 4;
      this.key.lift = part === 'rush' ? 2 : 0;
      if (part === 'rush' || part === 'calm' || part === 'none') this.strings.stop(t, 0.05);
    }
    if (sim.course !== this.course) {
      this.course = sim.course;
      this.key.course(sim.course, HOST_KEYS[sim.host.id] ?? 0);
      this.chordNow = null;
    }
    // a hair of swing on the in-between sixteenths
    const k = s & 15;
    const at = t + (k & 1 ? d * 0.14 : 0);
    if (!paused && (part === 'groove' || part === 'pickup' || part === 'rush' || part === 'leadin')) this.approach(s, t, d, sim, now);
    switch (part) {
      case 'lounge': return this.lounge(s, at, d, now);
      case 'groove': return this.groove(s, at, d, sim, now);
      case 'pickup': return this.pickup(s, at, now);
      case 'leadin': return this.leadin(s, at, sim, now);
      case 'rush': return this.rush(s, at, d, now);
      case 'calm': return this.calm(s, at, d, now);
    }
  }

  /** Close voicing between A3 and G sharp 4, worked out once per chord. */
  private voicing(c: Chord): Float64Array {
    if (c !== this.chordNow) {
      this.chordNow = c;
      const semis = c.pcs.map((p) => (p < 7 ? p + 12 : p)).sort((x, y) => x - y);
      for (let i = 0; i < 4; i++) this.chord[i] = this.key.hz(semis[i]);
    }
    return this.chord;
  }
  /** bends that a stab can carry with it */
  private slant(t: number): number {
    let c = 0;
    if (this.has('booze')) c += Math.sin(t * 2.1) * 34;
    if (this.has('funk')) c += Math.sin(t * 19) * 16;
    return c;
  }

  /** The next slam is announced: three ticks climbing to the tonic and a breath in. You can play by ear. */
  private approach(s: number, t: number, d: number, sim: Sim, now: number): void {
    const b = s / 4;
    let best = 9;
    let mask = 0xffff;
    for (const x of sim.slams) {
      if (!x.on || x.kind === 3) continue;
      const lead = x.beat - b;
      if (lead > 0.05 && lead < best) {
        best = lead;
        mask = x.mask;
      }
    }
    if (best > 1.05) return;
    // half a mouth: the warning comes from that side
    let pan = 0;
    let n = 0;
    for (const o of sim.teeth) {
      if (!(mask & (1 << o.i))) continue;
      pan += o.x;
      n++;
    }
    pan = n ? Math.max(-0.7, Math.min(0.7, pan / n / 110)) : 0;
    const q = Math.round(best * 4);
    if (q === 4 || q === 2 || q === 1) {
      const semi = q === 4 ? 19 : q === 2 ? 22 : 24;
      this.kit.click(now, t, 0.1 + (4 - q) * 0.022, this.key.hz(semi) / 1180, pan);
      this.onNote?.('tick', s, t, this.key.hz(semi));
    } else if (q === 3) this.kit.inhale(now, t, d * 3, 0.11, pan);
  }

  private groove(s: number, t: number, d: number, sim: Sim, now: number): void {
    const pos = s - this.origin;
    const k = pos & 15;
    const p = pos & 127;
    const bar = p >> 4;
    const sec = FORM[(pos >> 7) & 3];
    if (k === 0) {
      const want = Math.min(4, sim.streak / 3 + (sim.course - 1) * 0.6);
      this.energy += (want - this.energy) * (want > this.energy ? 0.7 : 0.4);
      this.dropped = this.has('gum') && !this.slamWithin(sim, s / 4 + 0.1, s / 4 + 4.1);
    }
    const e = this.energy;
    const kit = this.kit;
    const cold = this.has('cold');
    const gum = this.has('gum');
    const chord = sec.chords[bar * 2 + (k >> 3)];
    const notes = this.voicing(chord);
    const missing = this.dropped && k >= 10; // the beat gets stuck to the roof of the mouth

    // ---- drums
    if (!missing) {
      const hum = t + rnd() * 0.004;
      const cl = CLAVE[bar & 1][k];
      if (cl) kit.click(now, hum, 0.5 * (cl / 9), 1, 0.12);
      if (!cold) {
        const g = GUIRO[k];
        if (g && e >= 0.5) kit.scrape(now, hum, 0.052 * g, g > 6 ? d * 1.7 : d * 0.55, g > 6 ? 1 : 1.35);
        const c = (e >= 3 ? CONGA_BUSY : CONGA)[k];
        if (c && e >= 1) kit.pop(now, hum, 0.075 * c, c > 4 ? 0 : -5, -0.2);
        const sh = this.has('hot') ? SHAKER_FAST[k] : e >= 1.8 ? SHAKER[k] : 0;
        if (sh) kit.tss(now, hum, 0.024 * sh, this.has('hot') ? 0.03 : 0.045, 7000, 0.3);
      } else if (k === 8) kit.slap(now, hum, 0.2);
      if (bar === 7 && k >= 8 && e >= 1.5 && k & 1) kit.pop(now, hum, 0.26 + k * 0.012, [0, 3, 5, 7][(k >> 1) & 3], 0.25);
      if (bar === 7 && k === 12 && e >= 3) kit.razz(now, t, d * 3.6, 0.3);
    }
    if (gum && this.dropped && k === 8) kit.squeak(now, t, this.key.hz(12), 0.12, d * 5);

    // ---- bass
    const second = sec.chords[bar * 2 + 1];
    const nextBar = sec.chords[((bar + 1) & 7) * 2];
    const fifth = (r: number): number => (r + 7 <= -5 ? r + 7 : r - 5);
    const scoop = gum ? -9 : -5;
    const glide = this.has('sweet') ? 0.05 : 0.012;
    if (!missing) {
      if (p === 0 || (k === 0 && e < 0.5)) this.gulp(s, t, chord.root, d * 4, 0.85, glide, scoop);
      if (k === 6) this.gulp(s, t, second !== chord ? second.root : fifth(chord.root), d * 4.5, 0.8, glide, scoop);
      if (k === 12) this.gulp(s, t, nextBar.root, d * (cold ? 9 : 6), 0.95, glide, scoop);
      if (k === 10 && e >= 2) this.gulp(s, t, chord.root + 12, d * 1.4, 0.5, glide, scoop);
      if (this.has('hot') && (k === 2 || k === 4)) this.gulp(s, t, k === 2 ? chord.root : chord.root + 1, d * 1.5, 0.6, 0.008, -2);
      if (this.has('bitter') && (k === 3 || k === 8)) this.gulp(s, t, chord.root + (k === 3 ? 12 : 7), d * 1.3, 0.55, 0.008, -3);
      if (this.has('funk') && (k === 3 || k === 9 || k === 15)) this.gulp(s, t, chord.root + 12, d * 0.9, 0.6, 0.006, 5);
    }

    // ---- chords
    const row = STABS[Math.min(4, Math.floor(e))][k];
    if (row && !missing) {
      if (cold) kit.hold(now, t, notes, 3, 0.36, d * 5, this.slant(t));
      else kit.stab(now, t, notes, e >= 2 ? 4 : 3, 0.036 * row, d * (row > 7 ? 1.3 : 0.8), this.has('sour') ? 1.35 : 1, this.slant(t));
    }
    if (this.has('sweet') && (k === 0 || (k === 8 && second !== chord))) this.strings.chord(t, notes[0], notes[1], notes[2] * 2, 0.045);
    if (this.has('mint') && k === 0) {
      kit.flute(now, t, notes[1] * 2, 0.5, d * 14, -0.4);
      kit.flute(now, t + d * 2, notes[2] * 2, 0.4, d * 13, 0.4);
    }

    // ---- the tune
    const semi = sec.lead.semi[p];
    if (!isRest(semi) && !(this.dropped && k >= 11)) {
      const len = sec.lead.len[p] * d;
      const hz = this.key.hz(semi - (this.has('garlic') && !sec.whistle ? 12 : 0));
      let v = sec.lead.vowel[p];
      if (this.has('sour')) v = v === 'w' ? 'i' : 'e';
      const slide = this.has('sweet') ? 0.055 : this.has('booze') ? 0.05 : 0.006;
      const sc = gum ? -5 : this.has('booze') ? -2 : v === 'w' && len > 0.4 ? -1 : 0;
      const g = (cold ? 0.7 : 1) * (0.84 + Math.min(1, e * 0.25) * 0.16);
      if (sec.whistle) this.whistler.note(t, hz * 2, len, 0.16 * g, slide);
      else this.lead.note(t, hz, len, 0.5 * g, v, slide, sc);
      this.onNote?.(sec.whistle ? 'whistle' : 'lead', s, t, sec.whistle ? hz * 2 : hz);
      if (cold) kit.vibe(now, t, hz * 2, 0.17, 1.7, 0, 1, 0.3);
      else if (sec.whistle) kit.vibe(now, t, hz, 0.12, 0.9, this.slant(t), 0, 0.3);
      if (e >= 3 && !sec.whistle && isRest(sec.reply.semi[p])) {
        // a third below, from the scale
        this.bone.note(t, this.key.hz(third(semi) - (this.has('garlic') ? 12 : 0)), len, 0.2, v, slide);
      }
    }
    const r = sec.reply.semi[p];
    if (!isRest(r) && (e >= 0.4 || sec.whistle)) {
      const late = this.has('booze') ? rnd() * 0.055 : 0;
      this.bone.note(t + late, this.key.hz(r), sec.reply.len[p] * d + late, 0.42, sec.reply.vowel[p], this.has('booze') ? 0.09 : 0.012, this.has('booze') ? -4 : -1);
      this.onNote?.('reply', s, t, this.key.hz(r));
    }

    // ---- guests
    if (this.has('fizz') && !missing) kit.blip(now, t, notes[k & 3] * (1 << (k >> 2)), 0.1 - (k >> 2) * 0.012, (k & 1 ? 0.5 : -0.5) * 0.8);
    if (this.has('sour') && (k === 3 || k === 11) && rnd() < 0.6) kit.squeak(now, t, this.key.penta(16 + ((rnd() * 4) | 0)), 0.05);
    if (this.has('bitter')) {
      const c = BELL_DOUBLE[k];
      if (c) kit.bell(now, t, 0.02 * c, k === 0);
      const q = CLICKS_16[k];
      if (q) kit.click(now, t, 0.022 * q, 1.5, -0.35);
    }
    if (this.has('metal')) {
      if (k === 4 || k === 12) kit.steel(now, t, 0.17, this.key.hz(k === 4 ? 24 : 31), 0.7, 0.4);
      if (k === 7 || (k === 14 && rnd() < 0.5)) kit.steel(now, t, 0.07, this.key.penta(15 + ((rnd() * 4) | 0)), 0.2, -0.4);
    }
    if (this.has('garlic') && k === 8 && bar & 1) this.crooner.growl(now, t, d * 7, 0.42);
    if (this.has('booze') && k === 15 && bar % 4 === 3) this.crooner.hiccup(now, t, 0.2);
  }
  private slamWithin(sim: Sim, from: number, to: number): boolean {
    for (const x of sim.slams) if (x.on && x.beat >= from && x.beat <= to) return true;
    return false;
  }
  private gulp(s: number, t: number, root: number, dur: number, gain: number, glide: number, scoop: number): void {
    const hz = this.key.hz(root);
    this.bass.note(t, hz, dur, gain, glide, scoop);
    this.onNote?.('bass', s, t, hz);
  }

  /** Lips and tongues find the downbeat. */
  private pickup(s: number, t: number, now: number): void {
    const left = this.origin - s;
    if (left <= 8) this.kit.pop(now, t, 0.2 + (8 - left) * 0.03, [0, 0, 3, 3, 5, 5, 7, 10][8 - left] ?? 0, 0.15);
    if ((left & 3) === 0) this.kit.click(now, t, 0.4, 1, 0);
  }
  /** Between the bell and the rush: hands on cheeks, faster and faster. */
  private leadin(s: number, t: number, sim: Sim, now: number): void {
    const left = Math.max(0, (sim.phaseEnd - 16) * 4 - s);
    const g = 0.5 - Math.min(16, left) * 0.02;
    if (left < 9 || s % 2 === 0) this.kit.slap(now, t, g, s & 1 ? 0.3 : -0.3);
    if (s % 2 === 0) this.gulp(s, t, -5, 0.12, 0.7, 0.01, -4);
    if (left < 9) this.kit.tss(now, t, 0.1, 0.05, 6000);
  }

  /** The same tune at twice the speed, a tone higher, with everybody shouting it. */
  private rush(s: number, t: number, d: number, now: number): void {
    const pos = s - this.rushOrigin;
    const k = pos & 15;
    const kit = this.kit;
    const p = (pos * 2) & 127;
    const chord = CHORDS_A[p >> 3];
    const notes = this.voicing(chord);
    for (let h = 0; h < 2; h++) {
      const semi = LEAD_A.semi[p + h];
      if (isRest(semi)) continue;
      const at = t + h * d * 0.5;
      const len = Math.max(0.07, LEAD_A.len[p + h] * d * 0.5);
      const v = LEAD_A.vowel[p + h];
      const hz = this.key.hz(semi);
      const slide = this.has('sweet') ? 0.03 : 0.004;
      this.lead.note(at, hz, len, 0.56, v, slide, this.has('gum') ? -4 : 0);
      this.bone.note(at, hz / 2, len, 0.46, v, slide, this.has('booze') ? -3 : 0);
      this.onNote?.('lead', s + h * 0.5, at, hz);
      if (this.has('cold')) kit.vibe(now, at, hz * 2, 0.12, 0.9, 0, 1, 0.3);
    }
    if ((k & 1) === 0) this.gulp(s, t, chord.root + ((k >> 1) & 1 ? 12 : 0), d * 1.7, 0.85, 0.008, -4);
    if (k & 1 || k % 4 === 2) kit.stab(now, t, notes, 4, k % 4 === 2 ? 0.26 : 0.15, d * 0.7, 1.2, this.slant(t));
    if (k % 8 === 4) kit.slap(now, t, 0.55, 0.1);
    const q = CLICKS_16[k];
    if (q) kit.click(now, t, 0.034 * q, k & 1 ? 1.35 : 1, -0.25);
    const c = BELL_DOUBLE[k];
    if (c) kit.bell(now, t, 0.021 * c, k === 0);
    kit.tss(now, t, 0.02 * SHAKER_FAST[k], 0.03, 7400, 0.3);
    if (CONGA_BUSY[k]) kit.pop(now, t, 0.06 * CONGA_BUSY[k], CONGA_BUSY[k] > 4 ? 0 : 7, -0.3);
    if (this.has('fizz')) kit.blip(now, t, notes[k & 3] * (1 << (k >> 2)), 0.08, k & 1 ? 0.4 : -0.4);
    if (this.has('metal') && (k === 0 || k === 6 || k === 12)) kit.steel(now, t, 0.15, this.key.hz(24 + (k ? 7 : 0)), 0.4, 0.4);
    if (this.has('garlic') && k === 0) this.crooner.growl(now, t, d * 12, 0.4);
    if (this.has('sour') && k % 4 === 3) kit.squeak(now, t, this.key.penta(17 + ((k >> 2) & 3)), 0.045);
    if (this.has('sweet') && (p & 15) === 0) this.strings.chord(t, notes[0], notes[1], notes[2] * 2, 0.04);
    if (this.has('mint') && k === 0) kit.flute(now, t, notes[2] * 2, 0.5, d * 14, 0);
  }

  /** After the burp: one vibraphone, one brush, one happy man. */
  private calm(s: number, t: number, d: number, now: number): void {
    const pos = s - this.origin;
    if (pos < 0) return;
    const p = pos & 127;
    const chord = CHORDS_A[p >> 3];
    const notes = this.voicing(chord);
    const semi = LEAD_A.semi[p];
    if (!isRest(semi)) {
      const hz = this.key.hz(semi);
      this.kit.vibe(now, t + rnd() * 0.012, hz, 0.42, Math.max(0.9, LEAD_A.len[p] * d * 2), 0, 0, -0.1);
      this.onNote?.('vibe', s, t, hz);
    }
    if (p % 16 === 0) {
      this.kit.hold(now, t, notes, 3, 0.4, d * 12, 0);
      for (let i = 0; i < 3; i++) this.kit.vibe(now, t + 0.02 + i * 0.035, notes[i], 0.13, 2.2, 0, 0, 0.2);
    }
    if (pos % 8 === 4) this.kit.brush(now, t, 0.2, d * 3);
    if (p % 16 === 12) this.kit.click(now, t, 0.16, 0.8, 0.2);
  }

  /** The restaurant is shut but nobody has told the band. The tune at half speed. */
  private lounge(s: number, t: number, d: number, now: number): void {
    const pos = s - this.origin;
    if (pos < 0) return;
    const p = (pos >> 1) & 127;
    const sec = FORM[((pos >> 8) & 1) * 2];
    const chord = sec.chords[p >> 3];
    const notes = this.voicing(chord);
    const k = pos & 15;
    if ((pos & 1) === 0) {
      const semi = sec.lead.semi[p];
      if (!isRest(semi)) {
        const hz = this.key.hz(semi);
        const lazy = between(0.004, 0.03);
        this.kit.vibe(now, t + lazy, hz, 0.4, Math.max(1.1, sec.lead.len[p] * d * 3), 0, 0, 0.12);
        this.onNote?.('vibe', s, t, hz);
      }
      const r = sec.reply.semi[p];
      if (!isRest(r)) this.bone.note(t + 0.02, this.key.hz(r), sec.reply.len[p] * d * 2, 0.16, 'm', 0.03, -1);
    }
    if (k === 0) {
      this.gulp(s, t, chord.root, d * 6, 0.62, 0.02, -4);
      this.kit.hold(now, t, notes, 3, 0.42, d * 13, 0);
    }
    if (k === 10) this.gulp(s, t, chord.root + 7 <= -5 ? chord.root + 7 : chord.root - 5, d * 3, 0.42, 0.02, -4);
    if (k === 4 || k === 12) this.kit.brush(now, t, k === 4 ? 0.17 : 0.23, d * 3.4);
    if (k === 12) this.kit.click(now, t, 0.17, 0.85, 0.2);
    if (k === 14 && (pos >> 4) & 1) this.kit.click(now, t, 0.1, 1, -0.2);
  }
}

/** The note a third below, in the minor scale the tune lives in. */
function third(n: number): number {
  const pc = ((n % 12) + 12) % 12;
  return n - (pc === 0 || pc === 5 || pc === 10 || pc === 3 ? (pc === 5 ? 3 : pc === 3 ? 3 : pc === 0 ? 4 : 3) : 4);
}
