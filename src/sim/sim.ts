/**
 * MOUTHFEEL simulation. Pure: no DOM, no rendering, no clock, no Math.random.
 * Same seed + same inputs = same run. One step is 1/120 s.
 */
import { Rng } from './rng.ts';
import { FOODS, type FlavourId, type FoodDef } from './foods.ts';
import {
  buildRing, ringK, ringOf, RK, HOME_X, HOME_Y, LEG_END, LIPS_Y, REACH, RING_A, RING_B, RING_CY, RING_YC, ROOT_X, ROOT_Y,
  THROAT_X, THROAT_Y, TIP_R, TOOTH_D,
} from './ring.ts';
import {
  computeMods, COURSES, FIRST_COURSE, HABITS, hostById, newMods, type CourseDef, type HostDef, type Mods,
} from './rules.ts';
import { STEP, type Death, type EventType, type Food, type Phase, type Prop, type SimEvent, type SimInput, type Tooth } from './types.ts';
import { buildHooks, type HookName, type Oddity } from './oddity.ts';

export const MAX_FOOD = 160;
export const MAX_PROPS = 24;
export const MAX_EVENTS = 256;
export const TEETH = 16;
const FULL = 0xffff;
const LEFT = 0x00ff;
const RIGHT = 0xff00;
const FRONT = 0b0000_1111_1111_0000;
const BACK = FULL & ~FRONT;
const ODDS = 0x5555;
const GRACE = 0.045;
/** seconds after which loose food is used to garlic and has lost its fizz */
const STALE = 7;
/** he cannot get more than this into his mouth at once */
export const MAX_LOOSE = 24;
/** pieces of dinner that may still fly about during a rush; the rest turns into crumbs when the bell goes */
export const RUSH_LOOSE = 6;
const RS = new Float64Array(1);
const CLOSED = 0.1;

export interface Slam {
  on: boolean;
  beat: number;
  mask: number;
  group: number;
  bonus: number;
  kind: number; // 0 full 1 half 2 front/back 3 roll 4 odd/even 5 extra 6 nip
}

export interface ActiveFlavour {
  id: FlavourId;
  /** bars left */
  left: number;
  level: number;
}

export interface Tongue {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  /** direction it is pushing, radians */
  head: number;
  swell: number;
  inv: number;
  stun: number;
  /** remembers the recent peak speed so a sudden stop can become a throw */
  fast: number;
  fdx: number;
  fdy: number;
  /** seconds since that peak */
  fage: number;
  /** false right after picking something up, until the tongue has slowed down once: arriving fast must not throw */
  armed: boolean;
  home: number;
  /** a flick pressed just before the food arrived still counts */
  buf: number;
  outside: boolean;
  heat: number;
}

export interface SimOptions {
  seed: number;
  host?: string;
  habits?: string[];
  /** first run ever: gentler opening */
  tutorial?: boolean;
  /** ids the player has already discovered; content may use it, scoring never does */
  known?: ReadonlySet<string>;
  /** month 1-12, hour 0-23, passed in because the sim has no clock */
  month?: number;
  hour?: number;
  runs?: number;
  /** title screen: an idle mouth, nothing served, nothing bites */
  attract?: boolean;
  /** small facts content carried over from the previous run */
  carry?: Readonly<Record<string, string | number>>;
}

export interface RunStats {
  crushed: number;
  chews: number;
  bestMouthful: number;
  bestStreak: number;
  shaves: number;
  tosses: number;
  spits: number;
  crumbs: number;
  golden: number;
  gags: number;
  hurts: number;
  rings: number;
  flavours: number;
  recipes: number;
  swallowed: number;
}

export class Sim {
  readonly seed: number;
  readonly rng: Rng;
  readonly host: HostDef;
  readonly opts: SimOptions;

  steps = 0;
  time = 0;
  phase: Phase = 'course';
  death: Death | null = null;

  beat = 0;
  bpm: number;
  bar = 0;
  barBeats = 4;
  barInCourse = 0;
  course = 1;
  courseDef: CourseDef = FIRST_COURSE;
  private order: CourseDef[];
  loudPool: string[] = [];
  appetite = 0;
  quota = 10;
  phaseEnd = 0;

  score = 0;
  tips = 0;
  streak = 0;
  barChews = 0;
  group = -1;
  groupCount = 0;
  /** what the last finished food paid, before rounding */
  lastPts = 0;
  private groupSeq = 1;
  crumbRun = 0;
  private crumbAcc = 0;

  readonly tongue: Tongue = {
    x: HOME_X, y: HOME_Y, px: HOME_X, py: HOME_Y, vx: 0, vy: 0, head: -Math.PI / 2, swell: 0, inv: 0, stun: 0,
    fast: 0, fdx: 0, fdy: -1, fage: 0, armed: true, home: 0, buf: 0, outside: false, heat: 0,
  };
  readonly foods: Food[] = [];
  foodHi = 0;
  readonly teeth: Tooth[] = [];
  readonly props: Prop[] = [];
  readonly slams: Slam[] = [];
  readonly carried: number[] = [];
  /** ids of raw things stuck in the throat */
  readonly lumps: string[] = [];
  cleanSwallows = 0;
  /** seconds the throat keeps coughing things back up after a lump lodges */
  cough = 0;
  readonly active: ActiveFlavour[] = [];
  habits: string[];
  readonly mods: Mods = newMods();
  ring = 1;
  ringTo = 1;
  /** current gravity direction, for drawing */
  gx = 0;
  gy = 1;

  readonly stats: RunStats = {
    crushed: 0, chews: 0, bestMouthful: 0, bestStreak: 0, shaves: 0, tosses: 0, spits: 0, crumbs: 0, golden: 0, gags: 0,
    hurts: 0, rings: 0, flavours: 0, recipes: 0, swallowed: 0,
  };
  readonly eaten: Record<string, number> = {};
  /** facts content wants remembered for the next run */
  readonly carryOut: Record<string, string | number> = {};
  readonly events: SimEvent[] = [];
  eventCount = 0;

  /** scratch space for content plug-ins, keyed by their id */
  readonly odd: Record<string, any> = {};
  private readonly hooks: Record<HookName, Oddity[]>;

  private uid = 1;
  private pendT = 0;
  private pendMask = 0;
  private spawnAcc = 0.9;
  private lastSpawnBeat = -1;
  private loudGap = 0;
  private lipUsed = false;
  private readonly backQ: { id: string; beat: number }[] = [];
  private bellBars = -1;
  private goldenIn = 5;
  private repeatFood = '';
  private repeatLeft = 0;

  constructor(opts: SimOptions) {
    this.opts = opts;
    this.seed = opts.seed >>> 0;
    this.rng = new Rng(this.seed ^ 0x9e3779b9);
    for (let i = 0; i < 4; i++) this.rng.next();
    this.host = hostById(opts.host ?? 'dennis');
    this.habits = (opts.habits ?? []).slice();
    this.bpm = this.host.bpm;

    for (let i = 0; i < MAX_FOOD; i++) this.foods.push(blankFood());
    for (let i = 0; i < MAX_PROPS; i++) this.props.push(blankProp());
    for (let i = 0; i < MAX_EVENTS; i++) this.events.push({ type: 'bar', x: 0, y: 0, a: 0, b: 0, s: '' });
    for (let i = 0; i < 48; i++) this.slams.push({ on: false, beat: 0, mask: 0, group: 0, bonus: 1, kind: 0 });
    buildRing().forEach((b, i) => {
      this.teeth.push({
        i, bx: b.x, by: b.y, x: b.x, y: b.y, nx: b.nx, ny: b.ny, w: b.w, kind: b.kind, alive: !this.host.gone.includes(i),
        hp: this.host.toothHp, food: -1, gold: false, stuck: 0, next: Infinity, closed: 0, raise: 0,
      });
    });
    this.order = shuffled(this.rng, COURSES);
    this.recompute();
    if (this.habits.includes('gold')) this.gildTooth();
    this.setupCourse(1);
    if (opts.attract) {
      this.phase = 'calm';
      this.phaseEnd = Infinity;
    } else {
      this.planBar(0);
      this.planBar(4);
    }
    this.hooks = buildHooks(this);
    if (this.hooks.mods.length) this.recompute();
  }

  // ------------------------------------------------------------------ helpers

  emit(type: EventType, x = 0, y = 0, a = 0, b = 0, s = ''): void {
    if (this.eventCount >= MAX_EVENTS) return;
    const e = this.events[this.eventCount++];
    e.type = type;
    e.x = x;
    e.y = y;
    e.a = a;
    e.b = b;
    e.s = s;
  }
  discover(id: string): void {
    this.emit('discover', this.tongue.x, this.tongue.y, 0, 0, id);
  }
  /** visible multiplier */
  get mult(): number {
    return 1 + this.tips * 2 + Math.floor(Math.min(this.streak, 24) / 6);
  }
  hasFlavour(id: FlavourId): ActiveFlavour | undefined {
    for (const f of this.active) if (f.id === id) return f;
    return undefined;
  }
  recompute(): void {
    computeMods(this.mods, this.host, this.habits, this.active);
    this.ringTo = this.mods.ring;
    for (const o of this.hooks?.mods ?? []) o.mods!(this, this.mods);
    this.ringTo = this.mods.ring;
    if (this.mods.frontGone) for (const i of [7, 8]) this.loseTooth(i, false);
  }
  addScore(n: number): void {
    this.score += Math.round(n);
  }
  freeCount(): number {
    let n = 0;
    for (let i = 0; i < this.foodHi; i++) {
      const f = this.foods[i];
      if (f.alive && f.def.cls !== 'crumb') n++;
    }
    return n;
  }
  /** dinner that is neither on a tooth nor on the tongue */
  looseCount(): number {
    let n = 0;
    for (let i = 0; i < this.foodHi; i++) {
      const f = this.foods[i];
      if (f.alive && f.def.cls !== 'crumb' && f.state !== 'seated' && f.state !== 'carried') n++;
    }
    return n;
  }
  secondsToSlam(i: number): number {
    return ((this.teeth[i].next - this.beat) * 60) / this.bpm;
  }

  // ------------------------------------------------------------------ spawning

  spawnFood(id: string, x: number, y: number, vx: number, vy: number, state: 'enter' | 'free' | 'flying' = 'free', flavour: FlavourId | '' = ''): Food | null {
    const def = FOODS[id];
    if (!def) return null;
    let i = 0;
    while (i < MAX_FOOD && this.foods[i].alive) i++;
    if (i >= MAX_FOOD) return null;
    if (i >= this.foodHi) this.foodHi = i + 1;
    const f = this.foods[i];
    f.alive = true;
    f.uid = this.uid++;
    f.def = def;
    f.flavour = flavour || def.flavour || '';
    f.x = f.px = x;
    f.y = f.py = y;
    f.vx = vx;
    f.vy = vy;
    f.a = f.pa = this.rng.range(-0.6, 0.6);
    f.va = this.rng.range(-1.6, 1.6);
    f.hp = def.hp;
    f.state = state;
    f.t = 0;
    f.tooth = -1;
    f.hold = 0;
    f.tossed = false;
    f.returned = false;
    f.fuseAt = def.fuse ? this.beat + def.fuse : 0;
    f.data = 0;
    this.emit('spawn', x, y, i, 0, id);
    return f;
  }
  /** Serve something through the lips. */
  serve(id: string, x = this.rng.range(-62, 62)): Food | null {
    return this.spawnFood(id, x, LIPS_Y - 66, -x * 0.5 + this.rng.range(-20, 20), 250, 'enter');
  }
  addProp(kind: string, x: number, y: number, r: number, bars: number, s = '', data = 0): Prop | null {
    for (const p of this.props) {
      if (p.alive) continue;
      p.alive = true;
      p.uid = this.uid++;
      p.kind = kind;
      p.x = p.px = x;
      p.y = p.py = y;
      p.vx = p.vy = 0;
      p.r = r;
      p.bars = bars;
      p.data = data;
      p.s = s;
      p.t = 0;
      this.emit('propIn', x, y, p.uid, 0, kind);
      return p;
    }
    return null;
  }
  removeProp(p: Prop): void {
    p.alive = false;
    this.emit('propOut', p.x, p.y, p.uid, 0, p.kind);
  }
  findProp(kind: string): Prop | undefined {
    for (const p of this.props) if (p.alive && p.kind === kind) return p;
    return undefined;
  }
  kill(f: Food): void {
    if (f.tooth >= 0 && this.teeth[f.tooth].food >= 0 && this.foods[this.teeth[f.tooth].food] === f) this.teeth[f.tooth].food = -1;
    const c = this.carried.indexOf(this.foods.indexOf(f));
    if (c >= 0) this.carried.splice(c, 1);
    f.alive = false;
    f.tooth = -1;
    while (this.foodHi > 0 && !this.foods[this.foodHi - 1].alive) this.foodHi--;
  }
  /** Turn one piece of food into another in place. */
  morph(f: Food, id: string): void {
    const def = FOODS[id];
    if (!def) return;
    f.def = def;
    f.flavour = def.flavour ?? '';
    f.hp = def.hp;
    f.hold = 0;
    f.fuseAt = def.fuse ? this.beat + def.fuse : 0;
  }

  private setupCourse(n: number): void {
    this.course = n;
    this.appetite = 0;
    this.barInCourse = 0;
    this.bellBars = -1;
    this.quota = Math.min(9 + n * 3, 30);
    if (n === 1) this.courseDef = FIRST_COURSE;
    else {
      const k = n - 2;
      const c = this.order[k % this.order.length];
      if (k < this.order.length) this.courseDef = c;
      else {
        const d = this.order[(k * 5 + 2) % this.order.length];
        this.courseDef = {
          id: 'seconds', name: 'SECONDS OF ' + c.name.replace('THE ', ''), food: [...c.food, ...d.food], loud: [...c.loud, ...d.loud], hazard: [...c.hazard, ...d.hazard],
        };
      }
    }
    this.loudPool = shuffled(this.rng, this.courseDef.loud).slice(0, 3);
    this.loudGap = n === 1 ? 6 : 3;
    this.emit('course', 0, 0, n, 0, this.courseDef.name);
  }

  // ------------------------------------------------------------------ jaw

  addSlam(beat: number, mask: number, group: number, kind: number, bonus = 1): void {
    if (!mask) return;
    for (let k = 0; k < this.slams.length; k++) {
      const s = this.slams[k];
      if (s.on) continue;
      s.on = true;
      s.beat = beat;
      s.mask = mask;
      s.group = group;
      s.kind = kind;
      s.bonus = bonus;
      return;
    }
  }
  /** Plan the slams of the bar that starts at beat b. Always done one bar early so every slam is telegraphed. */
  private planBar(b: number): void {
    const n = this.course;
    const r = this.rng;
    const end = b + this.barBeats;
    if (this.phase === 'rush') {
      const flip = Math.round(b / 4) % 2 === 0;
      const g = this.groupSeq++;
      // one bar the bite travels round the mouth, the next the whole jaw comes down. Both in one bar would shut a tooth three times in a second
      if (flip) for (let i = 0; i < TEETH; i++) this.addSlam(b + 0.5 + ((Math.round(b / 8) % 2 ? i : TEETH - 1 - i) / TEETH) * 2.75, 1 << i, g, 3);
      else this.addSlam(end, FULL, g, 0);
      this.refreshNext();
      return;
    }
    if (this.phase === 'calm' || this.phase === 'burp') return;
    let bonus = 1;
    if (this.mods.gum) {
      if (Math.round(b / 4) % 2 === 0) {
        this.refreshNext();
        return;
      }
      bonus = 3;
    }
    const roll = r.next();
    const g = this.groupSeq++;
    const fancy = n <= 1 ? 0 : Math.min(0.2 + n * 0.1, 0.65);
    if (this.barInCourse < 1 || roll > fancy) {
      this.addSlam(end, FULL, g, 0, bonus);
      if (this.mods.double || (n > 1 && r.chance(Math.min(0.75, (n - 1) * 0.15)))) this.addSlam(b + 2, FULL, this.groupSeq++, 5, bonus);
    } else {
      const kinds = n < 3 ? 1 : n < 4 ? 2 : 4;
      const k = r.int(kinds);
      const swap = r.chance(0.5);
      if (k === 0) {
        this.addSlam(b + 2, swap ? LEFT : RIGHT, g, 1, bonus);
        this.addSlam(end, swap ? RIGHT : LEFT, this.groupSeq++, 1, bonus);
      } else if (k === 1) {
        this.addSlam(b + 2, swap ? FRONT : BACK, g, 2, bonus);
        this.addSlam(end, swap ? BACK : FRONT, this.groupSeq++, 2, bonus);
      } else if (k === 2) {
        for (let i = 0; i < TEETH; i++) this.addSlam(b + 2 + ((swap ? i : TEETH - 1 - i) / (TEETH - 1)) * 2, 1 << i, g, 3, bonus);
      } else {
        this.addSlam(b + 2, swap ? ODDS : ODDS << 1, g, 4, bonus);
        this.addSlam(end, swap ? ODDS << 1 : ODDS, this.groupSeq++, 4, bonus);
      }
    }
    for (const o of this.hooks?.plan ?? []) o.plan!(this, b);
    this.refreshNext();
  }
  /** From the third course on he nips at wherever the tongue is hanging about. One beat and a quarter of warning, like any other slam. */
  private nip(): void {
    const g = this.tongue;
    if (this.mods.gum || ringK(g.x, g.y, this.ring) < 0.5 || !this.rng.chance(Math.min(0.55, 0.12 + this.course * 0.05))) return;
    const i = this.nearestTooth(g.x, g.y);
    let mask = 0;
    for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < TEETH) mask |= 1 << k;
    const at = Math.round(this.beat) + 1.25;
    for (const s of this.slams) if (s.on && s.mask & mask && Math.abs(s.beat - at) < 0.7) return;
    this.addSlam(at, mask, this.groupSeq++, 6);
    this.refreshNext();
  }
  clearSlams(from = -1): void {
    for (const s of this.slams) if (s.on && s.beat > from) s.on = false;
    this.refreshNext();
  }
  refreshNext(): void {
    // plain counting loops here and in doSlam: iterators would be garbage, sixteen teeth at a time
    for (let i = 0; i < this.teeth.length; i++) {
      const t = this.teeth[i];
      let best = Infinity;
      for (let k = 0; k < this.slams.length; k++) {
        const s = this.slams[k];
        if (s.on && s.mask & (1 << t.i) && s.beat < best) best = s.beat;
      }
      t.next = best;
    }
  }

  private doSlam(s: Slam): void {
    s.on = false;
    if (s.group !== this.group) {
      this.group = s.group;
      this.groupCount = this.mods.mouthful;
    }
    let count = 0;
    let loaded = 0;
    for (let i = 0; i < this.teeth.length; i++) {
      const t = this.teeth[i];
      if (!(s.mask & (1 << t.i)) || !t.alive) continue;
      count++;
      t.closed = CLOSED;
      if (t.stuck > 0) continue;
      if (t.food >= 0) {
        loaded++;
        this.chew(t, s.bonus);
      }
    }
    this.emit('slam', 0, 0, count, s.kind, loaded ? 'full' : 'empty');
    if (this.mods.breath && s.kind !== 3) {
      this.emit('breath', 0, THROAT_Y);
      for (let i = 0; i < this.foodHi; i++) {
        const f = this.foods[i];
        if (f.alive && f.state === 'free') f.vy -= 170;
      }
    }
    for (const o of this.hooks.slam) o.slam!(this, s, loaded);
    // the bite is only confirmed if the tongue is still there after the grace window
    if (this.tongue.inv <= 0 && this.inBite(s.mask) >= 0) {
      this.pendT = GRACE;
      this.pendMask = s.mask;
    } else if (this.wasClose(s.mask)) this.shave();
    this.refreshNext();
  }
  private lastBandT = 9;
  private lastBandTooth = -1;
  private wasClose(mask: number): boolean {
    return this.lastBandT < 0.13 && this.lastBandTooth >= 0 && (mask & (1 << this.lastBandTooth)) !== 0 && this.tongue.inv <= 0;
  }
  private shave(): void {
    this.lastBandT = 9;
    this.stats.shaves++;
    const pts = 25 * this.mult * this.mods.shave;
    this.addScore(pts);
    this.emit('shave', this.tongue.x, this.tongue.y, pts);
    for (const o of this.hooks.shave) o.shave!(this);
  }
  /** Which tooth of the mask would bite the tongue right now, or -1. */
  inBite(mask: number): number {
    const g = this.tongue;
    const hit = 12 + g.swell * 3;
    let through = -1;
    if (ringK(g.x, g.y, this.ring) > 1 && g.y < LEG_END) through = this.crossing();
    for (let i = 0; i < this.teeth.length; i++) {
      const t = this.teeth[i];
      if (!t.alive || !(mask & (1 << t.i))) continue;
      if (t.i === through) return t.i;
      const dx = g.x - t.x;
      const dy = g.y - t.y;
      const v = dx * t.nx + dy * t.ny;
      const u = -dx * t.ny + dy * t.nx;
      if (Math.abs(u) < t.w * this.ring + 2 && Math.abs(v) < TOOTH_D - 3 + hit) return t.i;
    }
    return -1;
  }
  /** The tooth the body of the tongue lies across when the tip is outside. */
  crossing(): number {
    const g = this.tongue;
    let x = g.x;
    let y = g.y;
    for (let k = 0; k < 24; k++) {
      const f = 1 - k / 24;
      x = ROOT_X + (g.x - ROOT_X) * f;
      y = ROOT_Y + (g.y - ROOT_Y) * f;
      if (ringK(x, y, this.ring) <= 1) break;
    }
    return this.nearestTooth(x, y);
  }
  nearestTooth(x: number, y: number): number {
    let best = -1;
    let bd = 1e9;
    for (const t of this.teeth) {
      const d = (x - t.x) * (x - t.x) + (y - t.y) * (y - t.y);
      if (d < bd) {
        bd = d;
        best = t.i;
      }
    }
    return best;
  }

  private chew(t: Tooth, bonus: number): void {
    const f = this.foods[t.food];
    this.barChews++;
    this.stats.chews++;
    f.hp -= this.mods.chew;
    if (f.def.hard && !this.mods.hardTeeth && !t.gold) this.damageTooth(t, f.def.hard);
    if (f.def.cls === 'hazard' && f.def.fuse) {
      this.boom(f);
      return;
    }
    if (f.hp <= 0) this.crush(f, t, bonus);
    else {
      f.t = 0;
      this.emit('chew', t.x, t.y, f.hp, t.i, f.def.id);
    }
    if (this.mods.chain) this.zap(t, bonus);
  }
  private zapping = false;
  private zap(from: Tooth, bonus: number): void {
    if (this.zapping) return;
    this.zapping = true;
    let n = 0;
    for (const dir of [-1, 1]) {
      for (let i = from.i + dir; i >= 0 && i < TEETH; i += dir) {
        const t = this.teeth[i];
        if (!t.alive || t.food < 0) break;
        this.emit('zap', t.x, t.y, from.x, from.y);
        this.chew(t, bonus);
        n++;
      }
    }
    if (n) this.addScore(10 * n * this.mult);
    this.zapping = false;
  }

  /** Food is finished: score it, drop what it was carrying. */
  crush(f: Food, t: Tooth, bonus = 1): void {
    const d = f.def;
    this.groupCount++;
    const k = this.groupCount;
    let pts = d.pts * k * this.mult * this.mods.score * bonus;
    if (f.tossed) pts *= this.mods.toss;
    if (t.gold) pts *= 5;
    if (f.returned) pts *= 0.5;
    this.addScore(pts);
    this.lastPts = pts;
    this.appetite++;
    this.stats.crushed++;
    this.eaten[d.id] = (this.eaten[d.id] ?? 0) + 1;
    if (k > this.stats.bestMouthful) this.stats.bestMouthful = k;
    if (d.heal) this.healTongue(d.heal);
    if (d.cool) this.tongue.heat = Math.max(0, this.tongue.heat - 0.6 * d.cool);
    if (d.plunger) this.unlodge(true);
    if (d.glue) t.stuck = d.glue;
    if (d.cls === 'food') this.cleanSwallow();
    this.emit('crush', t.x, t.y, Math.round(pts), k, d.id);
    if (k >= 2) this.emit('mouthful', t.x, t.y, k);
    const uid = f.uid;
    const flavour = f.flavour;
    for (const o of this.hooks.crush) o.crush!(this, f, t, k);
    if (!f.alive || f.uid !== uid) return;
    this.kill(f);
    const ix = t.x - t.nx * 24;
    const iy = t.y - t.ny * 24;
    if (d.leaves) this.spawnFood(d.leaves, ix, iy, -t.nx * 60, -t.ny * 60 - 20);
    if (flavour && d.cls !== 'drop') this.spawnFood('drop', ix, iy, -t.nx * 80, -t.ny * 80 - 30, 'free', flavour);
  }

  damageTooth(t: Tooth, n: number): void {
    if (!t.alive) return;
    t.hp -= n;
    this.emit('toothHit', t.x, t.y, t.hp, t.i);
    if (t.hp <= 0) this.loseTooth(t.i, true);
  }
  loseTooth(i: number, drop: boolean): void {
    const t = this.teeth[i];
    if (!t.alive) return;
    t.alive = false;
    if (t.food >= 0) {
      const f = this.foods[t.food];
      f.state = 'free';
      f.tooth = -1;
      t.food = -1;
    }
    if (drop) {
      this.emit('toothLost', t.x, t.y, i);
      this.spawnFood('tooth', t.x - t.nx * 26, t.y - t.ny * 26, -t.nx * 90, -t.ny * 90 - 40);
      for (const o of this.hooks?.toothLost ?? []) o.toothLost!(this, t);
    }
  }
  restoreTooth(i: number): void {
    const t = this.teeth[i];
    t.alive = true;
    t.hp = this.host.toothHp;
  }
  gildTooth(): void {
    const c = [0, 1, 2, 13, 14, 15].filter((i) => this.teeth[i].alive && !this.teeth[i].gold);
    if (c.length) this.teeth[this.rng.pick(c)].gold = true;
  }

  boom(f: Food): void {
    const { x, y } = f;
    this.kill(f);
    this.emit('boom', x, y, 1);
    for (const t of this.teeth) if (t.alive && Math.sqrt((t.x - x) * (t.x - x) + (t.y - y) * (t.y - y)) < 72) this.damageTooth(t, 2);
    for (let i = 0; i < this.foodHi; i++) {
      const o = this.foods[i];
      if (!o.alive || o.state !== 'free') continue;
      const dx = o.x - x;
      const dy = o.y - y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < 170) {
        const p = (1 - d / 170) * 420;
        o.vx += (dx / d) * p;
        o.vy += (dy / d) * p;
      }
    }
    if (Math.sqrt((this.tongue.x - x) * (this.tongue.x - x) + (this.tongue.y - y) * (this.tongue.y - y)) < 74) this.hurt('blast', 'banger');
    for (const o of this.hooks.boom) o.boom!(this, x, y);
  }

  // ------------------------------------------------------------------ health

  hurt(cause: Death['cause'], by: string): void {
    const g = this.tongue;
    if (g.inv > 0 || this.phase === 'dead') return;
    if (this.mods.numb && cause !== 'burn') {
      g.inv = 0.5;
      this.emit('hurt', g.x, g.y, g.swell, 1, cause);
      return;
    }
    g.swell++;
    g.inv = 1.25;
    g.stun = 0.16;
    this.stats.hurts++;
    this.streak = 0;
    this.dropAll();
    this.emit('hurt', g.x, g.y, g.swell, 0, cause);
    for (const o of this.hooks.hurt) o.hurt!(this, cause, by);
    if (g.swell >= 3) {
      if (this.habits.includes('lip') && !this.lipUsed) {
        this.lipUsed = true;
        g.swell = 2;
        g.inv = 2;
        this.emit('heal', g.x, g.y, 2, 1);
        return;
      }
      this.die(cause, by);
    }
  }
  healTongue(n: number): void {
    const g = this.tongue;
    if (g.swell <= 0) return;
    g.swell = Math.max(0, g.swell - n);
    this.emit('heal', g.x, g.y, g.swell);
  }
  private lodge(id: string): void {
    this.lumps.push(id);
    this.cleanSwallows = 0;
    this.stats.gags++;
    this.streak = Math.floor(this.streak / 2);
    this.emit('gag', THROAT_X, THROAT_Y, this.lumps.length, this.mods.lumps, id);
    for (const o of this.hooks.gag) o.gag!(this, id);
    this.cough = 0.9;
    if (this.lumps.length >= this.mods.lumps) this.die('choke', id);
  }
  /** Push one lump down. Bones only yield to something bready. */
  unlodge(strong: boolean): boolean {
    for (let i = 0; i < this.lumps.length; i++) {
      if (this.lumps[i] === 'bone' && !strong) continue;
      const id = this.lumps.splice(i, 1)[0];
      this.emit('clear', THROAT_X, THROAT_Y, this.lumps.length, 0, id);
      return true;
    }
    return false;
  }
  private cleanSwallow(): void {
    if (!this.lumps.length) return;
    if (++this.cleanSwallows >= 3) {
      this.cleanSwallows = 0;
      this.unlodge(false);
    }
  }
  die(cause: Death['cause'], by: string): void {
    if (this.phase === 'dead') return;
    for (const o of this.hooks.dying) if (o.dying!(this, cause, by)) return;
    this.phase = 'dead';
    this.death = { cause, by };
    this.emit('death', this.tongue.x, this.tongue.y, 0, 0, cause);
  }

  // ------------------------------------------------------------------ flavours

  addFlavour(id: FlavourId): void {
    this.stats.flavours++;
    const len = Math.round(9 * this.mods.flavourLen);
    const have = this.hasFlavour(id);
    if (have) {
      have.left = len;
      have.level = Math.min(3, have.level + 1);
    } else {
      if (this.active.length >= 2) {
        const old = this.active.shift()!;
        this.emit('flavourEnd', 0, 0, 0, 0, old.id);
      }
      this.active.push({ id, left: len, level: 1 });
    }
    if (id === 'cold') this.tongue.heat = 0;
    this.recompute();
    this.emit('flavour', THROAT_X, THROAT_Y, have ? have.level : 1, 0, id);
    for (const o of this.hooks.flavour) o.flavour!(this, id);
  }
  endFlavour(id: FlavourId): void {
    const i = this.active.findIndex((f) => f.id === id);
    if (i < 0) return;
    this.active.splice(i, 1);
    this.recompute();
    this.emit('flavourEnd', 0, 0, 0, 0, id);
  }

  // ------------------------------------------------------------------ the tongue lets go

  private dropAll(): void {
    while (this.carried.length) {
      const f = this.foods[this.carried.pop()!];
      f.state = 'free';
      f.t = 0;
      f.vx = this.tongue.vx * 0.1;
      f.vy = this.tongue.vy * 0.1 - 20;
    }
  }
  private toss(dx: number, dy: number, speed: number): void {
    let n = 0;
    while (this.carried.length) {
      const f = this.foods[this.carried.pop()!];
      const spread = (n - 0.5) * 0.16 * (n ? 1 : 0);
      const c = Math.cos(spread);
      const s = Math.sin(spread);
      f.state = 'flying';
      f.t = 0;
      f.hold = 0;
      f.vx = (dx * c - dy * s) * speed;
      f.vy = (dx * s + dy * c) * speed;
      f.va = this.rng.range(-14, 14);
      f.tossed = true;
      n++;
    }
    if (n) {
      this.stats.tosses++;
      this.emit('toss', this.tongue.x, this.tongue.y, n, speed);
    }
  }

  // ------------------------------------------------------------------ step

  step(input: SimInput): void {
    this.eventCount = 0;
    if (this.phase === 'dead') return;
    const dt = STEP;
    this.steps++;
    this.time += dt;
    const beat0 = this.beat;
    this.beat += (dt * this.bpm) / 60;
    if (Math.abs(this.ring - this.ringTo) > 0.0005) {
      this.ring += (this.ringTo - this.ring) * Math.min(1, dt * 6);
      this.placeTeeth();
    }
    for (const t of this.teeth) {
      if (t.closed > 0) t.closed -= dt;
      const lead = t.next - this.beat;
      t.raise = lead < 1.1 ? Math.min(1, Math.max(0, 1 - lead / 1.1)) : 0;
    }

    this.moveTongue(input, dt);
    for (const s of this.slams) if (s.on && this.beat >= s.beat) this.doSlam(s);
    if (this.over()) return;
    if (this.pendT > 0) {
      this.pendT -= dt;
      const hit = this.inBite(this.pendMask);
      if (hit < 0) {
        this.pendT = 0;
        this.shave();
      } else if (this.pendT <= 0) this.hurt('bite', String(hit));
      if (this.over()) return;
    }

    // eighth notes
    if (Math.floor(this.beat * 2) !== Math.floor(beat0 * 2)) this.half(Math.floor(this.beat * 2));
    if (Math.floor(this.beat / this.barBeats) !== Math.floor(beat0 / this.barBeats)) this.startBar();
    if (this.over()) return;

    this.moveFood(dt);
    if (this.over()) return;
    this.moveProps(dt);
    if (this.over()) return;
    this.flow();
    for (const o of this.hooks.step) o.step!(this, dt);
  }
  /** Any call may have ended the run, so ask instead of trusting narrowing. */
  private over(): boolean {
    return this.phase === 'dead';
  }

  private placeTeeth(): void {
    for (const t of this.teeth) {
      t.x = t.bx * this.ring;
      t.y = (t.by - RING_CY) * this.ring + RING_CY;
    }
  }

  private moveTongue(input: SimInput, dt: number): void {
    const g = this.tongue;
    const m = this.mods;
    g.px = g.x;
    g.py = g.y;
    if (g.inv > 0) g.inv -= dt;
    if (this.cough > 0) this.cough -= dt;
    if (g.buf > 0) g.buf -= dt;
    let tx = Math.max(REACH.x0, Math.min(REACH.x1, input.tx));
    let ty = Math.max(REACH.y0, Math.min(REACH.y1, input.ty));
    if (input.act) {
      const sp = Math.sqrt(g.vx * g.vx + g.vy * g.vy);
      let dx: number;
      let dy: number;
      if (g.fast > 200) {
        dx = g.fdx;
        dy = g.fdy;
      } else if (sp > 90) {
        dx = g.vx / sp;
        dy = g.vy / sp;
      } else {
        dx = Math.cos(g.head);
        dy = Math.sin(g.head);
      }
      if (!this.carried.length) g.buf = 0.1;
      g.fdx = dx;
      g.fdy = dy;
      this.toss(dx, dy, 760);
      g.fast = 0;
      g.home = 0.14;
      for (const o of this.hooks.act) o.act!(this, dx, dy);
    }
    if (g.stun > 0) {
      g.stun -= dt;
      tx = HOME_X;
      ty = HOME_Y;
    } else if (g.home > 0) {
      g.home -= dt;
      tx = g.x + (HOME_X - g.x) * 0.5;
      ty = g.y + (HOME_Y - g.y) * 0.5;
    }
    const w = 36 * m.speed * (1 - Math.min(0.3, this.carried.length * 0.045)) * (1 - g.swell * 0.06);
    const ax = w * w * (tx - g.x) - 2 * m.damp * w * g.vx;
    const ay = w * w * (ty - g.y) - 2 * m.damp * w * g.vy;
    g.vx += ax * dt;
    g.vy += ay * dt;
    let sp = Math.sqrt(g.vx * g.vx + g.vy * g.vy);
    const top = 1700 * m.speed;
    if (sp > top) {
      g.vx *= top / sp;
      g.vy *= top / sp;
      sp = top;
    }
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    // teeth that are shut are a wall
    for (const t of this.teeth) {
      if (t.closed <= 0 || !t.alive) continue;
      const dx = g.x - t.x;
      const dy = g.y - t.y;
      const v = dx * t.nx + dy * t.ny;
      const u = -dx * t.ny + dy * t.nx;
      const lim = TOOTH_D + 6;
      if (Math.abs(u) < t.w * this.ring && Math.abs(v) < lim) {
        const push = v < 0 ? -lim - v : lim - v;
        g.x += t.nx * push;
        g.y += t.ny * push;
      }
    }
    const lead = Math.sqrt((tx - g.x) * (tx - g.x) + (ty - g.y) * (ty - g.y));
    if (lead > 7 || sp > 60) {
      const ha = lead > 7 ? Math.atan2(ty - g.y, tx - g.x) : Math.atan2(g.vy, g.vx);
      g.head += angleDiff(ha, g.head) * Math.min(1, dt * 22);
    }
    // a throw is a fast swipe that suddenly stops: hold on to the peak for a moment, the tongue itself needs time to brake
    if (!g.armed && sp < 340) {
      g.armed = true;
      g.fast = sp;
    }
    if (sp >= g.fast) {
      g.fast = sp;
      g.fage = 0;
      if (sp > 1) {
        g.fdx = g.vx / sp;
        g.fdy = g.vy / sp;
      }
    } else {
      g.fage += dt;
      if (g.armed && g.fast > 820 && sp < g.fast * 0.42 && this.carried.length) {
        this.toss(g.fdx, g.fdy, Math.min(900, Math.max(520, g.fast * 0.7)));
        g.fast = 0;
      }
      if (g.fage > 0.09) g.fast *= Math.exp(-dt / 0.05);
    }
    // where is it, relative to danger
    const k = ringK(g.x, g.y, this.ring);
    const out = k > 1 && g.y < LEG_END;
    if (out !== g.outside) g.outside = out;
    this.lastBandT += dt;
    const inb = this.inBite(FULL);
    if (inb >= 0) {
      this.lastBandT = 0;
      this.lastBandTooth = inb;
    }
    if (m.heat > 0) {
      if (g.heat >= 1) {
        g.heat = 0.45;
        this.hurt('burn', 'chilli');
      }
    } else if (g.heat > 0) g.heat = Math.max(0, g.heat - dt * 0.12);
  }

  private moveFood(dt: number): void {
    const g = this.tongue;
    const m = this.mods;
    const g0 = (96 + Math.min(this.course, 10) * 11) * m.grav * (this.phase === 'rush' ? 1.25 : 1);
    let gx = 0;
    let gy = m.gravUp ? -0.75 : 1;
    if (m.lean) {
      const a = Math.max(-1.15, Math.min(1.15, (g.x / 110) * 1.1));
      gx = Math.sin(a) * 1.1;
      gy *= Math.cos(a);
    }
    this.gx = gx;
    this.gy = gy;
    const drag = Math.exp(-2.05 * dt);

    // carried food rides on the leading side of the tip
    const n = this.carried.length;
    for (let c = 0; c < n; c++) {
      const f = this.foods[this.carried[c]];
      f.px = f.x;
      f.py = f.y;
      f.pa = f.a;
      const a = g.head + (c - (n - 1) / 2) * Math.min(0.95, 5.2 / Math.max(n, 1));
      const d = TIP_R + f.def.r - 11;
      const wx = g.x + Math.cos(a) * d;
      const wy = g.y + Math.sin(a) * d;
      f.x += (wx - f.x) * Math.min(1, dt * 42);
      f.y += (wy - f.y) * Math.min(1, dt * 42);
      f.vx = g.vx;
      f.vy = g.vy;
      f.a += angleDiff(a, f.a) * Math.min(1, dt * 9);
    }

    const hi = this.foodHi;
    for (let i = 0; i < hi; i++) {
      const f = this.foods[i];
      if (!f.alive) continue;
      f.t += dt;
      if (f.fuseAt && this.beat >= f.fuseAt) {
        this.boom(f);
        if (this.over()) return;
        continue;
      }
      if (f.state === 'carried') {
        this.carriedStep(f, i, dt);
        if (this.over()) return;
        continue;
      }
      f.px = f.x;
      f.py = f.y;
      f.pa = f.a;
      if (f.state === 'seated') {
        const t = this.teeth[f.tooth];
        f.x += (t.x - f.x) * Math.min(1, dt * 40);
        f.y += (t.y - f.y) * Math.min(1, dt * 40);
        continue;
      }
      if (f.state === 'enter') {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.a += f.va * dt;
        if (f.y > LIPS_Y * this.ring + 42) {
          f.state = 'free';
          f.t = 0;
          f.vy *= f.def.cls === 'crumb' ? 0.9 : 0.42;
        }
        if (f.def.cls !== 'crumb') continue;
      }
      if (f.state === 'free') {
        if (this.cough > 0 && f.y > 40 && f.def.cls !== 'drop') f.vy -= 900 * dt * Math.min(1, (f.y - 40) / 60);
        const wt = f.def.weight ?? 1;
        if (f.def.wings) this.fly(f, dt);
        else {
          f.vx += gx * g0 * dt;
          // crumbs always come down: falling up they would pile up behind the front teeth as one big shimmering heap
          // and so does anything that has gone stale: however long a flavour lasts, dinner reaches the throat in the end
          f.vy += (f.def.cls === 'crumb' || (gy < 0 && f.t > STALE) ? Math.abs(gy) : gy) * g0 * wt * dt;
        }
        f.vx *= drag;
        f.vy *= drag;
        if (m.repel && f.def.cls !== 'crumb' && f.t < STALE) {
          const dx = f.x - g.x;
          const dy = f.y - g.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < 84) {
            const p = (1 - d / 84) * 2900 * dt;
            f.vx += (dx / d) * p;
            f.vy += (dy / d) * p;
          }
        }
      } else if (f.state === 'flying') {
        f.vx *= Math.exp(-0.9 * dt);
        f.vy *= Math.exp(-0.9 * dt);
        if (f.t > 0.7 || Math.sqrt(f.vx * f.vx + f.vy * f.vy) < 200) {
          f.state = 'free';
          f.t = 0;
        }
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a += f.va * dt;
      f.va *= Math.exp(-0.7 * dt);

      if (this.touchTongue(f, i)) continue;
      if (f.alive && this.touchWalls(f)) continue;
      if (this.over()) return;
    }
    this.separate();
  }

  private carriedStep(f: Food, i: number, dt: number): void {
    const lim = f.def.holdLimit;
    if (lim) {
      f.hold += dt;
      if (f.hold > lim) {
        const cause = f.def.outside ?? 'prick';
        this.release(f, i);
        f.hold = 0;
        f.vy = -140;
        this.hurt(cause, f.def.id);
        return;
      }
    }
    // cargo only goes down if you deliberately push it into the throat
    if (f.y > THROAT_Y - 26 && Math.abs(f.x) < 46 && this.tongue.y > 134 && f.t > 0.3) {
      this.release(f, i);
      this.swallow(f);
      return;
    }
    this.trySeat(f, false);
  }
  private release(f: Food, i: number): void {
    const c = this.carried.indexOf(i);
    if (c >= 0) this.carried.splice(c, 1);
    f.state = 'free';
    f.t = 0;
  }

  /** True when the food was consumed or picked up. */
  private touchTongue(f: Food, i: number): boolean {
    const g = this.tongue;
    const dx = f.x - g.x;
    const dy = f.y - g.y;
    const crumb = f.def.cls === 'crumb';
    const rr = TIP_R + g.swell * 2 + f.def.r + (crumb ? 9 : -1);
    if (dx * dx + dy * dy > rr * rr) return false;
    if (crumb) {
      this.crumbRun++;
      this.stats.crumbs++;
      this.addScore(f.def.pts * this.mult * this.mods.score * (1 + Math.min(this.crumbRun, 40) * 0.05));
      this.emit('crumb', f.x, f.y, this.crumbRun, 0, f.def.id);
      for (const o of this.hooks.crumb) o.crumb!(this, f);
      this.kill(f);
      return true;
    }
    if (f.state === 'enter' || g.stun > 0 || (g.home > 0 && g.buf <= 0)) return false;
    if (f.def.cls === 'drop') {
      // flavour drops do not stick: you knock them about
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const sp = Math.sqrt(g.vx * g.vx + g.vy * g.vy);
      const kick = Math.max(70, Math.min(820, sp * 0.85));
      f.vx = sp > 120 ? (g.vx / sp) * kick : (dx / d) * kick;
      f.vy = sp > 120 ? (g.vy / sp) * kick : (dy / d) * kick;
      if (kick > 380) {
        if (f.state !== 'flying') this.emit('toss', f.x, f.y, 1, kick);
        f.state = 'flying';
        f.t = 0;
      }
      return false;
    }
    if (this.mods.repel && f.t < STALE) return false;
    if (f.state === 'flying' && f.t < 0.18) return false;
    if (f.state === 'free' && f.t < 0.12) return false;
    if (this.carried.length >= this.mods.carry) return false;
    f.state = 'carried';
    f.t = 0;
    f.hold = 0;
    this.carried.push(i);
    g.armed = false;
    this.emit('lick', f.x, f.y, this.carried.length, i, f.def.id);
    for (const o of this.hooks.lick) o.lick!(this, f);
    if (g.buf > 0) {
      g.buf = 0;
      this.toss(g.fdx, g.fdy, 760);
    }
    return true;
  }

  private fly(f: Food, dt: number): void {
    const g = this.tongue;
    f.data -= dt;
    if (f.data <= 0) {
      f.data = this.rng.range(0.25, 0.7);
      const home = this.rng.chance(0.4);
      const tx = home ? g.x : this.rng.range(-105, 105);
      const ty = home ? g.y : this.rng.range(-150, 90);
      const d = Math.sqrt((tx - f.x) * (tx - f.x) + (ty - f.y) * (ty - f.y)) || 1;
      f.vx += ((tx - f.x) / d) * 150;
      f.vy += ((ty - f.y) / d) * 150;
    }
    f.vy += Math.sin(this.time * 9 + f.uid) * 90 * dt;
    if (f.y > 105) f.vy -= 700 * dt;
  }

  private touchWalls(f: Food): boolean {
    const y0 = LIPS_Y * this.ring - 10;
    RS[0] = this.ring;
    ringOf(f, RS);
    const k = RK[0];
    if (f.state === 'flying') {
      // thrown hard at the lips: it leaves
      if (f.y < LEG_END && k > 0.8 && f.vy < -330 && Math.abs(f.x) < 74 * this.ring && f.y < -110) {
        if (f.y < y0 - 40) {
          this.spit(f);
          return true;
        }
        return false;
      }
    }
    if (f.y > THROAT_Y - 20 && Math.abs(f.x) < 60) {
      if (this.cough > 0 && !f.def.safe) {
        f.y = THROAT_Y - 21;
        f.vy = -190;
        return false;
      }
      this.swallow(f);
      return true;
    }
    if (f.y > LEG_END - 8) {
      const q = Math.min(1, (f.y - (LEG_END - 8)) / 62);
      const lim = (RING_A * this.ring - TOOTH_D) * (1 - q) + 30 * q;
      if (Math.abs(f.x) > lim) {
        f.x = Math.sign(f.x) * lim;
        f.vx *= -0.3;
      }
      return false;
    }
    if (f.def.cls === 'crumb') {
      if (k > 0.96) this.pushIn(f, k, 0.96, 0.6);
      return false;
    }
    if (k > 0.84 && f.state !== 'enter') {
      if (f.def.cls !== 'drop' && this.trySeat(f, f.state === 'flying')) return true;
      const edge = 1 - (TOOTH_D + f.def.r * 0.75) / (RING_A * this.ring);
      if (k > edge) this.pushIn(f, k, edge, 0.35);
    }
    return false;
  }
  private pushIn(f: Food, k: number, to: number, bounce: number): void {
    const t = this.teeth[this.nearestTooth(f.x, f.y)];
    const over = (k - to) * RING_A * this.ring;
    f.x -= t.nx * over;
    f.y -= t.ny * over;
    const v = f.vx * t.nx + f.vy * t.ny;
    if (v > 0) {
      // what only leans on the wall stays put: a heap that keeps hopping shimmers
      const b = v < 60 ? 0 : bounce;
      f.vx -= t.nx * v * (1 + b);
      f.vy -= t.ny * v * (1 + b);
      if (v < 60) {
        f.vx *= 0.9;
        f.vy *= 0.9;
        f.va *= 0.8;
      }
    }
    if (f.state === 'flying') {
      f.state = 'free';
      f.t = 0;
    }
  }

  private trySeat(f: Food, thrown: boolean): boolean {
    const reach = thrown ? 34 : TOOTH_D - 2;
    let best: Tooth | null = null;
    let bd = 1e9;
    for (const t of this.teeth) {
      if (!t.alive || t.food >= 0 || t.closed > 0 || t.stuck > 0) continue;
      const dx = f.x - t.x;
      const dy = f.y - t.y;
      const v = dx * t.nx + dy * t.ny;
      const u = -dx * t.ny + dy * t.nx;
      const au = Math.abs(u) - t.w * this.ring;
      if (Math.abs(v) > reach || au > (thrown ? 26 : 5)) continue;
      const d = Math.abs(v) + Math.max(0, au) * 2 + Math.abs(u) * 0.2;
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    if (best) {
      this.seat(f, best);
      return true;
    }
    if (this.hooks.gap.length) {
      const t = this.teeth[this.nearestTooth(f.x, f.y)];
      if (!t.alive) {
        const v = (f.x - t.x) * t.nx + (f.y - t.y) * t.ny;
        if (v > -14) for (const o of this.hooks.gap) if (o.gap!(this, f, t)) return true;
      }
    }
    return false;
  }
  seat(f: Food, t: Tooth): void {
    const i = this.foods.indexOf(f);
    if (f.state === 'carried') {
      const c = this.carried.indexOf(i);
      if (c >= 0) this.carried.splice(c, 1);
    }
    f.state = 'seated';
    f.t = 0;
    f.hold = 0;
    f.tooth = t.i;
    f.vx = f.vy = 0;
    t.food = i;
    this.emit('seat', t.x, t.y, t.i, f.tossed ? 1 : 0, f.def.id);
    for (const o of this.hooks.seat) o.seat!(this, f, t);
  }

  private spit(f: Food): void {
    this.stats.spits++;
    const d = f.def;
    let pts = 0;
    if (d.cls === 'hazard') {
      pts = 15 * this.mult * this.mods.spit;
      this.addScore(pts);
    }
    this.emit('spit', f.x, f.y, Math.round(pts), 0, d.id);
    let gone = false;
    for (const o of this.hooks.spit) if (o.spit!(this, f)) gone = true;
    // perfectly good food comes straight back. He saw that.
    if (d.cls === 'food' && !gone && this.backQ.length < 8) this.backQ.push({ id: d.id, beat: this.beat + this.rng.range(3, 6) });
    if (f.alive) this.kill(f);
  }

  private swallow(f: Food): void {
    const d = f.def;
    const uid = f.uid;
    for (const o of this.hooks.swallow) {
      if (o.swallow!(this, f)) return;
      if (!f.alive || f.uid !== uid) return;
    }
    this.stats.swallowed++;
    if (d.cls === 'drop') {
      const fl = f.flavour;
      this.kill(f);
      this.emit('swallow', THROAT_X, THROAT_Y, 1, 0, fl);
      if (fl) this.addFlavour(fl);
      return;
    }
    this.kill(f);
    if (d.safe) {
      if (d.cls === 'crumb') this.crumbRun = 0;
      this.emit('swallow', THROAT_X, THROAT_Y, 0, 0, d.id);
      return;
    }
    if (d.inside) {
      // it does its damage on the way down instead of getting stuck
      this.emit('gag', THROAT_X, THROAT_Y, this.lumps.length, this.mods.lumps, d.id);
      if (d.fuse) this.emit('boom', THROAT_X, THROAT_Y, 2);
      this.hurt(d.inside, d.id);
      return;
    }
    this.lodge(d.id);
  }

  private separate(): void {
    const hi = this.foodHi;
    for (let i = 0; i < hi; i++) {
      const a = this.foods[i];
      if (!a.alive || a.state !== 'free' || a.def.cls === 'crumb') continue;
      for (let j = i + 1; j < hi; j++) {
        const b = this.foods[j];
        if (!b.alive || b.state !== 'free' || b.def.cls === 'crumb') continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const rr = (a.def.r + b.def.r) * 0.9;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 0.01) continue;
        const d = Math.sqrt(d2);
        // a heap comes to rest: only real overlap pushes, and rubbing takes the spin and the speed out
        const deep = rr - d - 1.5;
        if (deep <= 0) continue;
        const p = deep * 0.12;
        a.va *= 0.9;
        b.va *= 0.9;
        // they drag each other along, so a heap stops trembling but still falls as fast as its parts
        const sx = (b.vx - a.vx) * 0.05;
        const sy = (b.vy - a.vy) * 0.05;
        a.vx += sx;
        a.vy += sy;
        b.vx -= sx;
        b.vy -= sy;
        a.x -= (dx / d) * p;
        a.y -= (dy / d) * p;
        b.x += (dx / d) * p;
        b.y += (dy / d) * p;
        // and pieces that touch stop pushing each other to and fro
        const nx = dx / d;
        const ny = dy / d;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const q = rel * 0.5;
          a.vx += nx * q;
          a.vy += ny * q;
          b.vx -= nx * q;
          b.vy -= ny * q;
        }
        a.va *= 0.94;
        b.va *= 0.94;
      }
    }
  }

  private moveProps(dt: number): void {
    const g = this.tongue;
    for (const p of this.props) {
      if (!p.alive) continue;
      p.px = p.x;
      p.py = p.y;
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const rr = p.r + TIP_R;
      if (dx * dx + dy * dy < rr * rr && g.stun <= 0 && p.t > 0.15) this.lickProp(p);
      if (this.phase === 'dead') return;
    }
  }
  private lickProp(p: Prop): void {
    switch (p.kind) {
      case 'bell':
        this.stats.rings++;
        this.tips++;
        this.addScore(120 * this.course * this.mult);
        this.emit('ring', p.x, p.y, this.tips, 1);
        for (const o of this.hooks.ring) o.ring!(this, true);
        this.removeProp(p);
        this.startRush();
        return;
      case 'golden':
        this.stats.golden++;
        this.addScore(160 * this.mult * this.mods.score);
        this.emit('golden', p.x, p.y, Math.round(160 * this.mult * this.mods.score));
        for (const o of this.hooks.golden) o.golden!(this, p);
        this.removeProp(p);
        return;
      case 'mint':
        this.takeHabit(p.s);
        for (const q of this.props) if (q.alive && q.kind === 'mint') this.removeProp(q);
        this.phaseEnd = Math.min(this.phaseEnd, Math.floor(this.beat) + 2);
        return;
      default:
        for (const o of this.hooks.prop) if (o.prop!(this, p)) return;
    }
  }
  takeHabit(id: string): void {
    if (this.habits.includes(id)) return;
    this.habits.push(id);
    if (id === 'gold') this.gildTooth();
    this.recompute();
    this.emit('habit', this.tongue.x, this.tongue.y, this.habits.length, 0, id);
  }

  // ------------------------------------------------------------------ the meal

  private half(h: number): void {
    // h counts eighth notes
    while (this.backQ.length && this.backQ[0].beat <= this.beat) {
      const b = this.backQ.shift()!;
      const f = this.serve(b.id);
      if (f) {
        f.returned = true;
        this.emit('return', f.x, f.y, 0, 0, b.id);
      }
    }
    if (this.phase === 'rush') {
      // Steady rain over the whole width, however fast the music is. Crumbs per second is a flash limit, not a taste: every gold crumb that
      // crosses the dark mouth is a flicker for what lies behind it, and 34 a second lit up every spot 2.7 times a second on their own.
      this.crumbAcc += Math.min(9 + this.course * 0.4, 12) * (30 / this.bpm);
      while (this.crumbAcc >= 1) {
        this.crumbAcc--;
        const x = this.rng.range(-96, 96);
        const f = this.spawnFood('crumb', x, LIPS_Y - 60 + Math.abs(x) * 0.4, x * 0.12, this.rng.range(210, 330), 'enter');
        if (f) f.va = this.rng.range(-6, 6);
      }
    }
    if (this.phase !== 'course' && this.phase !== 'rush') return;
    if (this.phase === 'course' && this.course >= 3 && h % 2 === 0 && this.barInCourse > 1) this.nip();
    // a course swells as it goes on
    const n = this.course;
    const grow = Math.min(1, this.barInCourse / 14);
    let perBar = (1.22 + Math.min(n - 1 + this.tips * 0.6, 12) * 0.12 + grow * (0.35 + n * 0.04)) * this.mods.spawn;
    if (this.bar < 2) perBar = (this.opts.runs ?? 9) < 3 ? 1 : 1.7;
    if (this.phase === 'rush') perBar = 0;
    if (this.freeCount() < 2) perBar *= 1.45;
    this.spawnAcc += perBar / 8;
    if (this.spawnAcc >= 1 && this.beat - this.lastSpawnBeat > 0.4) {
      this.spawnAcc -= 1;
      this.lastSpawnBeat = this.beat;
      this.serveNext();
    }
  }
  private serveNext(): void {
    const r = this.rng;
    const c = this.courseDef;
    const n = this.course;
    if (this.freeCount() >= MAX_LOOSE) return;
    for (const o of this.hooks.serve) if (o.serve!(this)) return;
    let loudOut = false;
    let hazards = 0;
    for (let i = 0; i < this.foodHi; i++) {
      const f = this.foods[i];
      if (!f.alive) continue;
      if (f.def.cls === 'loud' || f.def.cls === 'drop') loudOut = true;
      if (f.def.cls === 'hazard') hazards++;
    }
    if (this.phase === 'course') {
      if (this.loudGap <= 0 && !loudOut && r.chance(0.4)) {
        this.loudGap = Math.max(3, 7 - Math.floor(n / 2));
        this.serve(r.pick(this.loudPool));
        return;
      }
      if (c.hazard.length && this.barInCourse > 1 && hazards < 1 + Math.floor(n / 3) && r.chance(0.11 + n * 0.018)) {
        this.serve(r.pick(c.hazard));
        return;
      }
    }
    if (this.tongue.swell > 0 && r.chance(0.06)) {
      this.serve('milk');
      return;
    }
    if (this.lumps.length && r.chance(0.15)) {
      this.serve('toast');
      return;
    }
    // little runs of the same thing read better than noise
    if (this.repeatLeft > 0 && c.food.includes(this.repeatFood)) this.repeatLeft--;
    else {
      this.repeatFood = r.pick(c.food);
      this.repeatLeft = r.int(3);
      // somebody always brings something of their own
      if (n > 1 && r.chance(0.13)) {
        this.serve(r.pick(r.pick(COURSES).food));
        return;
      }
    }
    this.serve(this.repeatFood);
  }

  private startBar(): void {
    this.bar++;
    this.barInCourse++;
    const b = Math.round(this.beat / this.barBeats) * this.barBeats;
    if (this.phase === 'course' || this.phase === 'rush') {
      if (this.barChews > 0) {
        this.streak++;
        if (this.streak > this.stats.bestStreak) this.stats.bestStreak = this.streak;
        this.emit('streak', 0, 0, this.streak, this.mult);
      } else if (this.streak > 0 && this.bar > 1 && !this.mods.gum) {
        this.emit('streakBreak', 0, 0, this.streak);
        this.streak = Math.floor(this.streak / 2);
      }
    }
    this.barChews = 0;
    this.loudGap--;
    for (const t of this.teeth) if (t.stuck > 0) t.stuck--;
    if (this.phase === 'course') {
      this.tongue.heat = Math.min(1.2, this.tongue.heat + this.mods.heat);
      let changed = false;
      for (let i = this.active.length - 1; i >= 0; i--) {
        const f = this.active[i];
        if (--f.left <= 0) {
          this.active.splice(i, 1);
          this.emit('flavourEnd', 0, 0, 0, 0, f.id);
          changed = true;
        }
      }
      if (changed) this.recompute();
    }
    if (this.mods.funk) this.shuffleFood();
    for (const p of this.props) {
      if (!p.alive) continue;
      p.bars--;
      if (p.bars <= 0) this.removeProp(p);
    }
    // golden crumbs land where they should not be licked
    if (this.phase === 'course' && --this.goldenIn <= 0) {
      this.goldenIn = Math.max(2, Math.round(this.rng.range(5, 9) / this.mods.crumbs));
      const s = this.rng.sign();
      const spot = this.rng.int(3);
      const x = spot === 0 ? s * 66 : spot === 1 ? s * 164 : s * 160;
      const y = spot === 0 ? -250 : spot === 1 ? -70 : 34;
      this.addProp('golden', x, y, 13, 4);
    }
    // the bell
    if (this.phase === 'course' && this.bellBars < 0 && this.appetite >= this.quota) {
      this.bellBars = 7;
      this.addProp('bell', 0, -250, 17, Infinity);
      this.emit('bell', 0, -250);
    } else if (this.phase === 'course' && this.bellBars > 0 && --this.bellBars === 0) {
      const p = this.findProp('bell');
      if (p) {
        this.emit('ring', p.x, p.y, this.tips, 0);
        this.removeProp(p);
        for (const o of this.hooks.ring) o.ring!(this, false);
      }
      this.startRush();
    }
    // the rush plays its own rhythm and must not flicker: at most 168, however late it is
    const want = Math.min(this.phase === 'rush' ? 168 : 204, (this.host.bpm + (this.course - 1) * 6 + this.tips * 3.5 + Math.min(this.bar, 90) * 0.32) * this.mods.tempo);
    this.bpm += (want - this.bpm) * 0.5;
    this.emit('bar', 0, 0, this.bar, this.bpm);
    for (const o of this.hooks.bar) o.bar!(this);
    this.planBar(b + this.barBeats);
  }

  private shuffleFood(): void {
    for (let i = 0; i < this.foodHi; i++) {
      const f = this.foods[i];
      if (!f.alive || f.def.cls !== 'food' || !this.rng.chance(0.65)) continue;
      const c = this.rng.pick(COURSES).food;
      this.morph(f, this.rng.pick(c));
      this.emit('odd', f.x, f.y, 0, 0, 'morph');
    }
  }

  startRush(): void {
    if (this.phase !== 'course') return;
    this.phase = 'rush';
    this.crumbRun = 0;
    const b = (Math.floor(this.beat / this.barBeats) + 1) * this.barBeats;
    this.phaseEnd = b + 16;
    this.clearSlams(b);
    this.planBar(b);
    this.emit('rush', 0, 0, this.course);
    // leftovers burst into crumbs: a rush opens with a payout, and the arena is clear enough to read
    let loose = this.looseCount();
    for (let i = this.foodHi - 1; i >= 0 && loose > RUSH_LOOSE; i--) {
      const f = this.foods[i];
      if (!f.alive || (f.state !== 'free' && f.state !== 'flying') || (f.def.cls !== 'food' && f.def.cls !== 'loud') || f.data !== 0) continue;
      const { x, y } = f;
      this.kill(f);
      loose--;
      for (const side of [-1, 1]) this.spawnFood('crumb', x + side * 6, y, side * 90, -140);
      this.emit('odd', x, y, 0, 0, 'morph');
    }
  }
  private flow(): void {
    if (this.phase === 'rush' && this.beat >= this.phaseEnd) {
      this.phase = 'burp';
      this.phaseEnd = this.beat + 2.5;
      this.clearSlams();
      this.dropAll();
      for (const f of this.foods) {
        if (!f.alive) continue;
        if (f.state === 'seated') this.teeth[f.tooth].food = -1;
        f.tooth = -1;
        f.state = 'enter';
        f.def = f.def.cls === 'crumb' ? f.def : f.def;
        f.vx = f.x * 3 + this.rng.range(-60, 60);
        f.vy = this.rng.range(-900, -520);
      }
      this.unlodge(true);
      this.healTongue(1);
      this.tongue.heat = 0;
      this.emit('burp', THROAT_X, THROAT_Y, this.course);
      for (const o of this.hooks.burp) o.burp!(this);
    } else if (this.phase === 'burp' && this.beat >= this.phaseEnd) {
      for (const f of this.foods) if (f.alive) this.kill(f);
      this.carried.length = 0;
      this.phase = 'calm';
      this.phaseEnd = Math.ceil(this.beat) + 11;
      const pool = HABITS.filter((h) => !this.habits.includes(h.id));
      if (pool.length >= 2) {
        const a = this.rng.int(pool.length);
        let b2 = this.rng.int(pool.length - 1);
        if (b2 >= a) b2++;
        this.addProp('mint', -58, -62, 24, 6, pool[a].id);
        this.addProp('mint', 58, -62, 24, 6, pool[b2].id);
      }
      this.emit('calm', 0, 0, this.course);
      for (const o of this.hooks.calm) o.calm!(this);
    } else if (this.phase === 'calm' && this.beat >= this.phaseEnd) {
      for (const p of this.props) if (p.alive && p.kind === 'mint') this.removeProp(p);
      this.phase = 'course';
      this.setupCourse(this.course + 1);
      const b = (Math.floor(this.beat / this.barBeats) + 1) * this.barBeats;
      this.clearSlams();
      this.addSlam(b, FULL, this.groupSeq++, 0);
      this.planBar(b);
    }
  }
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function shuffled<T>(r: Rng, a: readonly T[]): T[] {
  const o = a.slice();
  for (let i = o.length - 1; i > 0; i--) {
    const j = r.int(i + 1);
    const t = o[i];
    o[i] = o[j];
    o[j] = t;
  }
  return o;
}
function blankFood(): Food {
  return {
    alive: false, uid: 0, def: FOODS.toast, flavour: '', x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, a: 0, pa: 0, va: 0, hp: 1,
    state: 'free', t: 0, tooth: -1, hold: 0, tossed: false, returned: false, fuseAt: 0, data: 0,
  };
}
function blankProp(): Prop {
  return { alive: false, uid: 0, kind: '', x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: 10, bars: 0, data: 0, s: '', t: 0 };
}
export type { FoodDef };
