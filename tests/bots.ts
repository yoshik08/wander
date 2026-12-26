/** Players with hands: they see late, aim badly and move at a finite speed. Used for balance and for driving real input in e2e. */
import { Rng } from '../src/sim/rng.ts';
import type { Sim } from '../src/sim/sim.ts';
import type { SimInput } from '../src/sim/types.ts';
import { HOME_X, HOME_Y, TIP_R, TOOTH_D, RING_A, ringK } from '../src/sim/ring.ts';

export type BotName = 'random' | 'novice' | 'cautious' | 'greedy' | 'skilled';

interface Brain {
  react: number; // seconds between decisions
  noise: number; // aim error, world units
  speed: number; // hand speed, units/s
  margin: number; // seconds before a slam at which it wants to be gone
  slip: number; // chance per decision to ignore danger entirely
  carry: number; // how many foods it likes to hold
  bell: boolean;
  golden: boolean;
  refuse: boolean; // spits flavours out
  hazard: number; // chance to notice a hazard for what it is
  stuff: number; // 0..1 how late it keeps loading teeth
  timing: number; // error in feeling the beat, seconds
}
const BRAINS: Record<Exclude<BotName, 'random'>, Brain> = {
  novice: { react: 0.4, noise: 21, speed: 460, margin: 0.14, slip: 0.85, carry: 1, bell: false, golden: false, refuse: false, hazard: 0.4, stuff: 0.5, timing: 0.32 },
  cautious: { react: 0.2, noise: 9, speed: 760, margin: 0.36, slip: 0.1, carry: 1, bell: false, golden: false, refuse: true, hazard: 0.85, stuff: 0, timing: 0.13 },
  greedy: { react: 0.2, noise: 9, speed: 760, margin: -0.02, slip: 0.16, carry: 4, bell: true, golden: true, refuse: false, hazard: 0.85, stuff: 1, timing: 0.13 },
  skilled: { react: 0.1, noise: 5, speed: 1300, margin: 0.16, slip: 0.045, carry: 2, bell: true, golden: true, refuse: false, hazard: 0.97, stuff: 0.6, timing: 0.06 },
};

export class Bot {
  readonly name: BotName;
  readonly input: SimInput = { tx: HOME_X, ty: HOME_Y, act: false };
  private readonly b: Brain | null;
  private readonly r: Rng;
  private wait = 0;
  private gx = HOME_X;
  private gy = HOME_Y;
  private hx = HOME_X;
  private hy = HOME_Y;
  private wantAct = false;
  private flick = 0;
  private skip = new Set<number>();
  private late = 0;

  constructor(name: BotName, seed: number, tweak: Partial<Brain> = {}) {
    this.name = name;
    this.r = new Rng(seed ^ 0x51ab1e);
    this.b = name === 'random' ? null : { ...BRAINS[name], ...tweak };
  }

  think(s: Sim, dt: number): SimInput {
    const i = this.input;
    i.act = false;
    const r = this.r;
    this.wait -= dt;
    if (!this.b) {
      if (this.wait <= 0) {
        this.wait = r.range(0.15, 0.7);
        this.gx = r.range(-150, 150);
        this.gy = r.range(-230, 140);
        i.act = r.chance(0.12);
      }
      this.move(1000, dt);
      i.tx = this.hx;
      i.ty = this.hy;
      return i;
    }
    if (this.wait <= 0) {
      this.wait = this.b.react * r.range(0.7, 1.35);
      this.decide(s, this.b);
      this.gx += r.range(-1, 1) * this.b.noise;
      this.gy += r.range(-1, 1) * this.b.noise;
    }
    // moving cargo at full tilt and stopping dead would throw it, and these players know that
    let speed = s.carried.length ? Math.min(this.b.speed, 780) : this.b.speed;
    if (this.flick > 0) {
      this.flick -= dt;
      speed = 1500;
      if (this.flick <= 0) {
        i.act = this.wantAct;
        this.wantAct = false;
        this.wait = 0.1;
      }
    }
    this.move(speed, dt);
    i.tx = this.hx;
    i.ty = this.hy;
    return i;
  }
  private move(speed: number, dt: number): void {
    const dx = this.gx - this.hx;
    const dy = this.gy - this.hy;
    const d = Math.hypot(dx, dy);
    const m = speed * dt;
    if (d <= m) {
      this.hx = this.gx;
      this.hy = this.gy;
    } else {
      this.hx += (dx / d) * m;
      this.hy += (dy / d) * m;
    }
  }
  private go(x: number, y: number): void {
    this.gx = x;
    this.gy = y;
  }

  private decide(s: Sim, b: Brain): void {
    if (this.flick > 0) return;
    const g = s.tongue;
    const careless = this.r.chance(b.slip);
    this.late = (this.r.next() + this.r.next() - 1) * b.timing * 1.6;

    if (s.phase === 'calm' || s.phase === 'burp') {
      const m = s.findProp('mint');
      if (m && s.phase === 'calm') this.go(m.x, m.y);
      else this.go(HOME_X, HOME_Y - 40);
      return;
    }
    // get out of the way first
    const k = ringK(g.x, g.y, s.ring);
    if (!careless) {
      for (const t of s.teeth) {
        if (!t.alive) continue;
        const v = (g.x - t.x) * t.nx + (g.y - t.y) * t.ny;
        const u = -(g.x - t.x) * t.ny + (g.y - t.y) * t.nx;
        const danger = k > 1 ? true : Math.abs(u) < t.w + 8 && v > -(TOOTH_D + 13 + g.swell * 3);
        if (danger && s.secondsToSlam(t.i) + this.late < b.margin + b.react * 0.6) {
          this.go(g.x * 0.35, g.y < -60 ? -70 : g.y);
          if (k > 1) this.go(0, -40);
          return;
        }
      }
    }
    const full = this.slamIn(s);
    // unwanted cargo
    for (const i of s.carried) {
      const f = s.foods[i];
      const bad = f.def.cls === 'hazard';
      if (bad && this.r.chance(Math.max(b.hazard, 0.5))) {
        if (g.y < -15 && Math.abs(g.x) > 45) this.go(g.x * 0.2, 25);
        else {
          this.go(g.x * 0.5, -70); // up and away, but short of the bell
          this.flick = 0.09;
          this.wantAct = true;
        }
        return;
      }
    }
    // a flavour he would rather not have: get under it and swat it out of the lips
    if (b.refuse && !s.carried.length && this.quiet(s)) {
      for (let i = 0; i < s.foodHi; i++) {
        const f = s.foods[i];
        if (!f.alive || f.def.cls !== 'drop' || f.state === 'flying' || f.flavour === 'mint' || f.y > 130) continue;
        if (Math.hypot(g.x - f.x, g.y - (f.y + 34)) > 16) this.go(f.x, f.y + 34);
        else {
          this.go(f.x * 0.4, Math.max(-175, f.y - 150));
          this.flick = 0.14;
          this.wantAct = false;
        }
        return;
      }
    }
    // the outside world
    if (b.bell || b.golden) {
      const p = (b.bell && s.findProp('bell')) || (b.golden && s.findProp('golden')) || null;
      if (p && !s.carried.length && full > 0.75 + (b.stuff ? 0 : 0.3)) {
        const kk = 1.0;
        this.go(p.x * kk, p.y * kk);
        return;
      }
    }
    if (s.phase === 'rush') {
      let bx = 0;
      let by = -30;
      let bd = 1e9;
      for (let i = 0; i < s.foodHi; i++) {
        const f = s.foods[i];
        if (!f.alive || f.def.cls !== 'crumb' || f.y < -120) continue;
        const d = Math.hypot(f.x - g.x, f.y - g.y);
        if (d < bd) {
          bd = d;
          bx = f.x;
          by = f.y + 8;
        }
      }
      if (!s.carried.length) {
        const lim = 78;
        this.go(Math.max(-lim, Math.min(lim, bx)), Math.max(-110, by));
        return;
      }
    }
    // load a tooth
    const enough = s.carried.length >= Math.min(b.carry, s.mods.carry);
    const best = s.carried.length ? this.tooth(s, b) : -1;
    const next = this.food(s, b);
    if (best >= 0 && (enough || next < 0 || full < 0.9)) {
      const t = s.teeth[best];
      const f = s.foods[s.carried[0]];
      const back = TIP_R + f.def.r - 10;
      this.go(t.x - t.nx * back, t.y - t.ny * back);
      return;
    }
    if (next >= 0) {
      const f = s.foods[next];
      const lead = 0.12;
      this.go(Math.max(-100, Math.min(100, f.x + f.vx * lead)), Math.max(-150, Math.min(140, f.y + f.vy * lead + 10)));
      if (s.mods.repel) this.go(Math.max(-90, Math.min(90, f.x - Math.sign(f.x || 1) * 40)), f.y + 12);
      return;
    }
    this.go(HOME_X, 20);
  }
  /** nothing raw is close to the throat */
  private quiet(s: Sim): boolean {
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (f.alive && f.state === 'free' && !f.def.safe && f.y > -60) return false;
    }
    return true;
  }
  private slamIn(s: Sim): number {
    let m = 9;
    for (const t of s.teeth) if (t.alive) m = Math.min(m, s.secondsToSlam(t.i));
    return m;
  }
  private tooth(s: Sim, b: Brain): number {
    const g = s.tongue;
    let best = -1;
    let bd = 1e9;
    for (const t of s.teeth) {
      if (!t.alive || t.food >= 0 || t.stuck > 0) continue;
      const d = Math.hypot(t.x - g.x, t.y - g.y);
      const travel = d / b.speed + 0.08;
      const left = s.secondsToSlam(t.i) + this.late;
      if (left < travel + b.margin * (1 - b.stuff * 0.4)) continue;
      const cost = d + (t.gold ? -80 : 0) + (left > 5 ? 50 : 0);
      if (cost < bd) {
        bd = cost;
        best = t.i;
      }
    }
    return best;
  }
  private food(s: Sim, b: Brain): number {
    const g = s.tongue;
    let best = -1;
    let bs = -1e9;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || (f.state !== 'free' && f.state !== 'flying') || f.def.cls === 'crumb') continue;
      if (this.skip.has(f.uid)) continue;
      if (f.def.cls === 'drop') continue;
      if (f.def.id === 'wasp' && this.r.chance(b.hazard)) continue;
      if (Math.abs(f.x) > RING_A) continue;
      const d = Math.hypot(f.x - g.x, f.y - g.y);
      const urgent = (f.y + 200) * (f.vy > 0 ? 1 : 0.4) + (f.y > 60 ? 120 : 0);
      const worth = f.def.pts * 0.8 * (b.stuff + 0.2);
      const score = urgent - d * 0.9 + worth + (f.def.cls === 'hazard' ? 40 : 0);
      if (score > bs) {
        bs = score;
        best = i;
      }
    }
    return best;
  }
}
