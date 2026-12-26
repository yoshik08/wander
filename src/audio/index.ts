/** Wires the band, the mouth and the bus to the game. Never throws: a browser that cannot make noise just stays quiet. */
import type { AudioEngine, AudioStats, UiSound, View } from '../contracts.ts';
import type { Sim } from '../sim/sim.ts';
import type { SimEvent } from '../sim/types.ts';
import { Kit } from './band.ts';
import { Mouth } from './mouth.ts';
import { Music } from './music.ts';
import { between, Bus, ceilingCurve, makeRig, pluck, Pool, rnd, type Rig, type Voice } from './rig.ts';
import { Key } from './theory.ts';

const SFX_VOICES = 40;

/** Everything that exists only once there is a context. */
class Desk {
  readonly ctx: AudioContext;
  readonly rig: Rig;
  readonly bus: Bus;
  readonly pool: Pool;
  readonly key = new Key();
  readonly mouth: Mouth;
  readonly kit: Kit;
  readonly music: Music;
  private readonly last: Record<string, number> = {};

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.rig = makeRig(ctx);
    this.bus = new Bus(ctx);
    this.pool = new Pool(ctx, this.bus.sfx, SFX_VOICES, false);
    this.mouth = new Mouth(this.rig, this.pool, this.key);
    this.kit = new Kit(this.rig, this.pool, this.key);
    this.music = new Music(this.rig, this.bus.music, this.key, false);
  }

  /** true when this kind of sound has been quiet for `gap` seconds */
  private due(what: string, gap: number): boolean {
    const now = this.ctx.currentTime;
    if (now - (this.last[what] ?? -9) < gap) return false;
    this.last[what] = now;
    return true;
  }

  /** a swept sine: thumps, gulps, booms */
  private drop(t: number, f0: number, f1: number, len: number, gain: number, prio: number, pan = 0): Voice | null {
    const v = this.pool.get(this.ctx.currentTime, prio, gain, pan);
    if (!v) return null;
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.003, len, 1);
    const o = v.osc('sine', f0, t, end);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    o.connect(e).connect(v.out);
    return v;
  }
  /** filtered noise from one of the tapes */
  private burst(t: number, tape: AudioBuffer, f: number, q: number, len: number, gain: number, prio: number, rate = 1, pan = 0): void {
    const v = this.pool.get(this.ctx.currentTime, prio, gain, pan);
    if (!v) return;
    const e = v.gain(0);
    const end = pluck(e.gain, t, 0.002, len, 1);
    const n = v.tape(tape, t, end, rate, 0);
    n.connect(v.biquad('bandpass', f, q)).connect(e).connect(v.out);
  }
  private crunch(t: number, gain: number, rate: number, pan: number): void {
    this.burst(t, this.rig.tapes.crunch[(rnd() * 4) | 0], 2100, 0.6, 0.2, gain, 5, rate, pan);
  }
  /** pentatonic run on the vibraphone */
  private run(t: number, steps: readonly number[], gap: number, gain: number, len = 0.7): void {
    for (let i = 0; i < steps.length; i++) this.kit.vibe(this.ctx.currentTime, t + i * gap, this.key.penta(steps[i]), gain, len);
  }

  event(e: SimEvent, sim: Sim, view: View): void {
    const now = this.ctx.currentTime;
    const t = now + 0.004;
    const { kit, mouth, key, rig } = this;
    const pan = Math.max(-0.7, Math.min(0.7, e.x / 130));
    const beat = 60 / (sim.bpm || 120);
    switch (e.type) {
      case 'spawn': if (this.due('spawn', 0.07)) kit.blip(now, t, key.penta(8 + ((rnd() * 5) | 0)), 0.09, pan); break;
      case 'lick': mouth.smack(now, t, 0.32, pan); break;
      case 'drop': kit.pop(now, t, 0.18, -7, pan); break;
      case 'seat': kit.click(now, t, 0.3, between(0.9, 1.15), pan); kit.pop(now, t, 0.14, 7, pan); break;
      case 'toss': if (this.due('toss', 0.08)) mouth.whistle(now, t, 0.16, 12, 24, 0.09, 0.6); break;
      case 'spit': kit.razz(now, t, 0.11, 0.3, 120, 190); kit.tss(now, t + 0.08, 0.2, 0.1, 3800, pan); break;
      case 'return': kit.squeak(now, t, key.penta(12), 0.14); break;
      case 'slam': {
        // the jaw is the kick drum
        const s = Math.min(1, 0.55 + e.a / 24);
        this.music.slam(now, s);
        this.drop(t, 165, 44, 0.2, 0.7 * s, 9);
        this.burst(t, rig.tapes.white, 1900, 0.8, 0.035, 0.24 * s, 8);
        if (e.s === 'full') this.crunch(t, 0.22, between(0.75, 0.95), 0);
        else kit.click(now, t, 0.3 * s, 1.7);
        break;
      }
      case 'chew':
        if (this.due('chew', 0.03)) {
          this.crunch(t, 0.3, between(1, 1.3), pan);
          this.burst(t + 0.02, rig.tapes.squelch[(rnd() * 4) | 0], 700, 0.7, 0.16, 0.2, 3, 1, pan);
        }
        break;
      case 'crush': {
        this.crunch(t, 0.42, between(0.85, 1.15), pan);
        this.burst(t + 0.015, rig.tapes.squelch[(rnd() * 4) | 0], 800, 0.7, 0.2, 0.26, 4, 0.9, pan);
        // the note climbs with the mouthful, and tops out before it gets shrill
        const k = Math.max(0, Math.min(14, (e.b | 0) - 1));
        kit.vibe(now, t + k * 0.012, key.penta(5 + k), 0.3, 0.6, 0, 0, pan * 0.5);
        break;
      }
      case 'mouthful': if (e.a >= 3 && this.due('mm', 0.6)) mouth.mm(now, t + 0.12, 0.55); if (e.a >= 5) this.run(t + 0.1, [10, 12, 14], 0.05, 0.2); break;
      case 'streak': if (e.a % 4 === 0 && e.a > 0) mouth.hum(now, t, beat, 0.35); else if (e.a > 1) kit.click(now, t, 0.12, 1.6); break;
      case 'streakBreak': mouth.hrm(now, t, 0.5); break;
      case 'swallow': this.drop(t, 420, 90, 0.16, 0.45, 6); this.drop(t + 0.1, 130, 260, 0.08, 0.25, 5); break;
      case 'gag': mouth.gag(now, t, 0.95, e.a); break;
      case 'clear': mouth.cough(now, t, 0.8, 2); kit.pop(now, t + 0.25, 0.3, 12); break;
      case 'hurt':
        if (sim.mods && sim.hasFlavour('numb')) mouth.mumble(now, t, 0.75);
        else mouth.ow(now, t, 0.95);
        kit.slap(now, t, 0.25, pan);
        break;
      case 'heal': if (this.due('heal', 0.5)) mouth.oh(now, t, 0.4); break;
      case 'shave': kit.tss(now, t, 0.22, 0.12, 5200, pan); mouth.whistle(now, t, 0.12, 19, 26, 0.08, 0.5); break;
      case 'toothHit': kit.steel(now, t, 0.22, key.hz(26), 0.18, pan); this.crunch(t, 0.16, 1.7, pan); break;
      case 'toothLost': this.crunch(t, 0.45, 0.6, pan); kit.steel(now, t + 0.05, 0.25, key.hz(19), 0.6, pan); mouth.ow(now, t + 0.04, 0.9, 3); break;
      case 'boom':
        this.drop(t, 110, 30, 0.55, 0.8, 9);
        this.burst(t, rig.tapes.brown, 240, 0.4, 0.5, 0.6, 8);
        this.crunch(t, 0.3, 0.45, pan);
        break;
      case 'zap': {
        const v = this.pool.get(now, 5, 0.2, pan);
        if (!v) break;
        const g = v.gain(0);
        const end = pluck(g.gain, t, 0.002, 0.14, 1);
        const o = v.osc('sawtooth', 1700, t, end);
        o.frequency.exponentialRampToValueAtTime(160, t + 0.13);
        o.connect(g).connect(v.out);
        this.burst(t, rig.tapes.spit, 3600, 0.7, 0.18, 0.3, 4, 1.6, pan);
        break;
      }
      case 'breath': kit.brush(now, t, 0.2, beat); break;
      case 'flavour':
        for (let i = 0; i < 4; i++) kit.blip(now, t + i * 0.045, key.penta(9 + i * 2), 0.18, i & 1 ? 0.3 : -0.3);
        if (this.due('ah', 1.5)) mouth.ah(now, t + 0.15, 0.45);
        break;
      case 'flavourEnd': kit.blip(now, t, key.penta(5), 0.12); break;
      case 'recipe': this.run(t, [5, 7, 9, 12, 14], 0.075, 0.3, 1.1); mouth.hum(now, t + 0.4, beat * 0.7, 0.4); break;
      case 'crumb': if (this.due('crumb', 0.03)) kit.click(now, t, 0.2, key.penta(10 + Math.min(9, e.a | 0)) / 1180, pan); break;
      case 'golden': if (this.due('golden', 0.09)) this.run(t, [12, 15, 17], 0.045, 0.2); break;
      case 'bell': kit.steel(now, t, 0.35, key.hz(31), 1.4); kit.steel(now, t + 0.22, 0.3, key.hz(36), 1.6); break;
      case 'ring': kit.steel(now, t, 0.3, key.hz(e.b ? 36 : 24), 0.9, pan); break;
      case 'rush': kit.razz(now, t, beat * 2, 0.38); mouth.growl(now, t, beat * 2, 0.5); break;
      case 'burp': mouth.burp(now, t, Math.max(0.9, beat * 2.4), 0.95); break;
      case 'calm': mouth.ah(now, t + 0.1, 0.5); break;
      case 'habit': this.run(t, [7, 12], 0.09, 0.28); mouth.smack(now, t + 0.2, 0.25); break;
      case 'course': for (let i = 0; i < 4; i++) kit.pop(now, t + i * beat * 0.25, 0.22, [0, 3, 7, 12][i]); break;
      case 'propIn': kit.blip(now, t, key.penta(14), 0.1, pan); break;
      case 'discover': this.run(t, [10, 12, 14, 17, 19], 0.06, 0.24, 1.2); break;
      case 'death':
        this.pool.killAll(now, 0.02);
        this.music.collapse(now);
        this.drop(t, 190, 35, 0.7, 0.6, 10);
        if (e.s === 'choke') mouth.gag(now, t + 0.05, 1, 3);
        else mouth.ow(now, t + 0.03, 1);
        break;
      case 'odd': if (view.mode === 'play') this.odd(e, t, beat); break;
    }
  }

  /** content signals: "fx:name" and "face:name". Anything unknown is silent. */
  private odd(e: SimEvent, t: number, beat: number): void {
    if (e.s.startsWith('caption:') || !this.due(e.s, 0.35)) return;
    const now = this.ctx.currentTime;
    const { kit, mouth, key } = this;
    switch (e.s.slice(e.s.indexOf(':') + 1)) {
      case 'morph': kit.squeak(now, t, key.penta(11), 0.1); break;
      case 'sneeze': mouth.sneeze(now, t, 0.9); break;
      case 'kiss': mouth.kiss(now, t, 0.85); break;
      case 'hiccup': mouth.hiccup(now, t, 0.8); break;
      case 'yawn': mouth.yawn(now, t, 0.7); break;
      case 'sleep': mouth.snore(now, t, 0.7); break;
      case 'talk': mouth.talk(now, t, Math.max(1.2, e.a), 0.7); break;
      case 'shock': this.burst(t, this.rig.tapes.spit, 4200, 0.8, 0.3, 0.3, 5, 2); break;
      case 'stars': this.run(t, [17, 14, 19], 0.07, 0.16, 0.4); break;
      case 'sparkle': this.run(t, [15, 19], 0.05, 0.14, 0.5); break;
      case 'hearts': mouth.mm(now, t, 0.35); break;
      case 'confetti': for (let i = 0; i < 6; i++) kit.pop(now, t + i * 0.04, 0.16, [0, 7, 12, 3, 10, 15][i], rnd() - 0.5); break;
      case 'disco': case 'chord': this.run(t, [10, 12, 14, 17], 0.015, 0.2, 1.4); break;
      case 'dizzy': mouth.whistle(now, t, 0.6, 24, 7, 0.1, 0.3); break;
      case 'fire': this.burst(t, this.rig.tapes.brown, 700, 0.5, 0.45, 0.4, 5, 1.4); break;
      case 'foam': case 'bubble': for (let i = 0; i < 5; i++) kit.blip(now, t + i * 0.05, key.penta(8 + ((rnd() * 8) | 0)), 0.14, rnd() - 0.5); break;
      case 'freeze': case 'fridge': kit.steel(now, t, 0.2, key.hz(36), 0.8); break;
      case 'rain': for (let i = 0; i < 7; i++) kit.tss(now, t + i * 0.06, 0.1, 0.03, 6000, rnd() - 0.5); break;
      case 'slap': kit.slap(now, t, 0.55); break;
      case 'quack': kit.razz(now, t, 0.16, 0.45, 520, 300); break;
      case 'opera': mouth.ah(now, t, 0.8); mouth.hum(now, t + 0.35, Math.max(0.6, e.a), 0.7); this.run(t, [7, 10, 14, 19], Math.max(0.3, e.a / 4), 0.2, 0.8); break;
      case 'moon': mouth.whistle(now, t, 0.8, 7, 30, 0.12, 0.4); break;
      case 'fork': kit.steel(now, t, 0.3, key.hz(31), 0.5); kit.steel(now, t + 0.09, 0.3, key.hz(32), 0.5); break;
      case 'soot': mouth.cough(now, t, 0.7, 2); break;
      case 'sweat': kit.blip(now, t, key.penta(12), 0.15); break;
      case 'stare': mouth.hrm(now, t + beat * 0.5, 0.35); break;
    }
  }

  ui(kind: UiSound): void {
    const now = this.ctx.currentTime;
    const t = now + 0.004;
    const kit = this.kit;
    switch (kind) {
      case 'tap': kit.click(now, t, 0.35); break;
      case 'open': kit.pop(now, t, 0.3, 0); kit.pop(now, t + 0.06, 0.3, 7); break;
      case 'close': kit.pop(now, t, 0.3, 7); kit.pop(now, t + 0.06, 0.3, 0); break;
      case 'pick': this.run(t, [7, 10], 0.05, 0.28, 0.4); break;
      case 'deny': kit.razz(now, t, 0.14, 0.3, 90, 60); break;
      case 'unlock': this.run(t + 0.1, [7, 9, 12, 14], 0.08, 0.28, 1); break;
      case 'start': kit.slap(now, t, 0.4); this.mouth.smack(now, t + 0.07, 0.3); break;
    }
  }
}

export function createAudio(): AudioEngine {
  let desk: Desk | null = null;
  let dead = false;
  let seen: Sim | null = null;
  let master = 0.8;
  let music = 0.8;
  let sfx = 0.8;
  let muted = false;
  let peak = 0;
  let rms = 0;
  let finite = true;
  const wave = new Float32Array(32768);
  const curve = ceilingCurve();

  const quietly = (f: () => void): void => {
    try {
      f();
    } catch {
      // a sound that cannot be made is not worth a crash
    }
  };
  const volume = (): void => {
    if (desk) desk.bus.volume(master, music, sfx, muted, desk.ctx.currentTime);
  };
  const wake = (): void => {
    const c = desk?.ctx;
    if (!c) return;
    const s = c.state as string;
    if (s === 'suspended' || s === 'interrupted') quietly(() => void c.resume().catch(() => {}));
  };
  const unlock = (): void => {
    if (dead) return;
    quietly(() => {
      if (!desk || desk.ctx.state === 'closed') {
        const AC: typeof AudioContext | undefined = (globalThis as any).AudioContext ?? (globalThis as any).webkitAudioContext;
        if (!AC) {
          dead = true;
          return;
        }
        const first = !desk;
        desk = new Desk(new AC({ latencyHint: 'interactive' }));
        volume();
        if (seen) {
          desk.mouth.host(seen.host.id);
          desk.music.reset(seen, desk.ctx.currentTime);
        }
        if (first && typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', wake);
          for (const k of ['pointerdown', 'pointerup', 'keydown', 'touchend']) window.addEventListener(k, wake, { capture: true, passive: true });
        }
      }
      wake();
    });
  };
  /** reads the last two thirds of a second in front of the clipper */
  const poll = (d: Desk): void => {
    d.bus.meter.getFloatTimeDomainData(wave);
    let sum = 0;
    for (let i = 0; i < wave.length; i++) {
      const x = wave[i];
      const a = x < 0 ? -x : x;
      if (a > peak) peak = a;
      sum += x * x;
    }
    if (!Number.isFinite(sum)) finite = false;
    rms = Math.sqrt(sum / wave.length);
  };
  const running = (): Desk | null => (desk && desk.ctx.state === 'running' ? desk : null);

  return {
    unlock,
    event(e, sim, view) {
      const d = running();
      if (d) quietly(() => d.event(e, sim, view));
    },
    frame(sim, view) {
      const d = running();
      if (!d) return;
      quietly(() => {
        d.pool.sweep(d.ctx.currentTime);
        d.music.pool.sweep(d.ctx.currentTime);
        d.music.frame(sim, view, d.ctx.currentTime, performance.now() / 1000);
        poll(d);
      });
    },
    reset(sim) {
      seen = sim;
      const d = desk;
      if (!d) return;
      quietly(() => {
        d.pool.killAll(d.ctx.currentTime, 0.004);
        d.mouth.host(sim.host.id);
        d.music.reset(sim, d.ctx.currentTime);
      });
    },
    ui(kind) {
      const d = running();
      if (d) quietly(() => d.ui(kind));
    },
    setVolume(m, mu, s) {
      master = m;
      music = mu;
      sfx = s;
      quietly(volume);
    },
    setMuted(m) {
      muted = m;
      quietly(volume);
    },
    stats(): AudioStats {
      // the clipper is symmetric and only rises, so the loudest sample out is the loudest one in, bent
      const peakOut = Math.abs(curve[Math.round(((Math.min(1, peak) + 1) / 2) * (curve.length - 1))]);
      return {
        state: desk ? desk.ctx.state : 'none',
        peakPreClip: peak,
        peakOut: peak ? peakOut : 0,
        rms,
        finite,
        voices: desk ? desk.pool.count() + desk.music.pool.count() : 0,
        voicesMax: desk ? desk.pool.cap + desk.music.pool.cap : 0,
      };
    },
    resetPeak() {
      peak = 0;
      finite = true;
    },
  };
}
