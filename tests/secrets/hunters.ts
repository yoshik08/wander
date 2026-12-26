/**
 * Goal-driven scripted players. A hunter only reads the sim and answers with SimInput (where the tongue should be, and flick).
 * What each id is about: docs/SPOILERS.md. Shared by the node test, the seed finder and the in-page replay.
 */
import { Bot } from '../bots.ts';
import { STEP, type Food, type SimInput, type Tooth } from '../../src/sim/types.ts';
import type { Sim, SimOptions } from '../../src/sim/sim.ts';
import { LEG_END, TIP_R, TOOTH_D, ringK } from '../../src/sim/ring.ts';
import { WORD_LIST } from '../../src/sim/content/words.ts';

interface Plan { x: number; y: number; act?: boolean; raw?: boolean; speed?: number }
type Policy = (s: Sim, k: Kit) => Plan | null;

export interface Hunt {
  host?: string;
  hour?: number;
  month?: number;
  /** earlier runs that must really be played first, in order (keys of HUNTS) */
  earlier?: string[];
  /** seconds of game time before giving up */
  max: number;
  bell?: boolean;
  make(seed: number): Policy;
  /** for earlier runs: what the run is for. Secrets are done when discovered. */
  goal?: (s: Sim) => boolean;
}

// ------------------------------------------------------------------ hands

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const at = (x: number, y: number): Plan => ({ x, y });
const free = (f: Food): boolean => f.alive && (f.state === 'free' || f.state === 'flying');
const cargo = (s: Sim): Food[] => s.carried.map((i) => s.foods[i]);
const empty = (t: Tooth): boolean => t.alive && t.food < 0 && t.stuck <= 0;
const edible = (f: Food): boolean => f.def.cls === 'food' || f.def.cls === 'odd' || f.def.cls === 'loud';
const soon = (s: Sim, i: number): number => s.secondsToSlam(i);

function danger(s: Sim): Plan | null {
  const g = s.tongue;
  const out = ringK(g.x, g.y, s.ring) > 1 && g.y < LEG_END;
  const through = out ? s.crossing() : -1;
  for (const t of s.teeth) {
    if (!t.alive || soon(s, t.i) > 0.22) continue;
    const v = (g.x - t.x) * t.nx + (g.y - t.y) * t.ny;
    const u = -(g.x - t.x) * t.ny + (g.y - t.y) * t.nx;
    if (t.i === through || (Math.abs(u) < t.w + 6 && Math.abs(v) < TOOTH_D + 14 + g.swell * 3)) return out ? at(0, -40) : at(g.x * 0.35, g.y < -60 ? -70 : g.y);
  }
  return null;
}

class Kit {
  private phase = 0;
  private since = 0;
  /** where to stand so that what is on the tip touches this tooth */
  spot(t: Tooth, f: Food, short = 0): Plan {
    const d = TIP_R + f.def.r - 10 + short;
    return at(t.x - t.nx * d, t.y - t.ny * d);
  }
  tooth(s: Sim, ok: (t: Tooth) => boolean = () => true, lead = 0.35): Tooth | null {
    let best: Tooth | null = null;
    let bd = 1e9;
    for (const t of s.teeth) {
      if (!empty(t) || !ok(t) || soon(s, t.i) < lead) continue;
      const d = Math.hypot(t.x - s.tongue.x, t.y - s.tongue.y);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }
  fetch(s: Sim, want: (f: Food) => boolean): Plan | null {
    let best: Food | null = null;
    let bd = 1e9;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!free(f) || !want(f) || Math.abs(f.x) > 115 || f.y < -175 || f.y > 150) continue;
      const d = Math.hypot(f.x - s.tongue.x, f.y - s.tongue.y);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    return best ? at(clamp(best.x + best.vx * 0.1, -100, 100), clamp(best.y + best.vy * 0.1 + 6, -165, 140)) : null;
  }
  /** get one of these and put it on a tooth */
  load(s: Sim, want: (f: Food) => boolean, ok?: (t: Tooth) => boolean): Plan | null {
    const f = cargo(s).find(want);
    if (!f) return s.carried.length < s.mods.carry ? this.fetch(s, want) : null;
    const t = this.tooth(s, ok);
    return t ? this.spot(t, f) : at(0, 0);
  }
  swallow(s: Sim): Plan {
    const g = s.tongue;
    return g.y < 60 || Math.abs(g.x) > 30 ? at(0, 90) : at(0, 150);
  }
  /** wind up low, then up and let go: out through the lips */
  flick(s: Sim): Plan {
    const g = s.tongue;
    if (s.time - this.since > 0.5) this.phase = 0;
    if (this.phase === 0) {
      if (g.y > 5 && Math.abs(g.x) < 30) {
        this.phase = 1;
        this.since = s.time;
      }
      return at(g.x * 0.2, 35);
    }
    if (s.time - this.since < 0.085) return { x: 0, y: -130, speed: 1500 };
    this.phase = 0;
    return { x: 0, y: -130, act: true, speed: 1500 };
  }
  /** out of the lips to a thing, only while the front teeth are far from shutting */
  outside(s: Sim, x: number, y: number): Plan {
    let near = 9;
    for (const t of s.teeth) if (t.alive && Math.abs(t.x) < 70 && t.y < -120) near = Math.min(near, soon(s, t.i));
    return near > 0.4 ? { x, y, raw: true, speed: 900 } : at(0, -100);
  }
  /** knock a drop down when down is up */
  herd(s: Sim, want: (f: Food) => boolean): Plan | null {
    if (!s.mods.gravUp) return null;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!free(f) || f.def.cls !== 'drop' || !want(f) || f.y > 110) continue;
      const g = s.tongue;
      return g.y < f.y - 25 && Math.abs(g.x - f.x) < 14 ? at(f.x * 0.5, f.y + 90) : at(f.x, clamp(f.y - 50, -170, 140));
    }
    return null;
  }
}

// ------------------------------------------------------------------ goals

const HARD = ['banger', 'walnut', 'gobstopper', 'stone'];
const breakTeeth: Policy = (s, k) => k.load(s, (f) => HARD.includes(f.def.id));
const id = (...ids: string[]) => (f: Food): boolean => ids.includes(f.def.id);
const loadOnly = (...ids: string[]): Policy => (s, k) => k.load(s, id(...ids));

/** eat for the flavours of these foods and keep other flavours off the plate */
function taste(ids: string[]): Policy {
  return (s, k) => {
    const want = (f: Food): boolean => (f.def.cls === 'loud' && ids.includes(f.def.id)) || (f.def.cls === 'drop' && ids.some((x) => FLAVOUR_OF[x] === f.flavour));
    return k.herd(s, want) ?? k.load(s, (f) => f.def.cls === 'loud' && ids.includes(f.def.id));
  };
}
const FLAVOUR_OF: Record<string, string> = {
  chilli: 'hot', lemon: 'sour', lolly: 'cold', sherbet: 'fizz', honey: 'sweet', coffee: 'bitter', bluecheese: 'funk', mintleaf: 'mint', baba: 'booze', garlic: 'garlic',
  foil: 'metal', clove: 'numb', gumball: 'gum',
};
const recipe = (...ids: string[]): Hunt => ({ max: 420, bell: false, make: () => taste(ids) });

/** hold back until everything for the plate is there, then put it all down at once */
function pairing(...ids: string[]): Hunt {
  return {
    max: 600,
    make: () => (s, k) => {
      const down = new Set<string>();
      for (const t of s.teeth) if (t.food >= 0) down.add(s.foods[t.food].def.id);
      const held = cargo(s);
      const need = ids.filter((x) => !down.has(x));
      const there = (x: string): boolean => s.foods.some((f) => f.alive && f.def.id === x && f.state !== 'seated');
      if (!need.length || !need.every(there)) return null;
      const next = need.find((x) => !held.some((f) => f.def.id === x));
      if (next && s.carried.length < s.mods.carry) return k.fetch(s, id(next));
      return k.load(s, id(...need));
    },
  };
}

const secret = (make: Policy, more: Partial<Hunt> = {}): Hunt => ({ max: 400, make: () => make, ...more });
const idle: Policy = () => ({ x: -68, y: -172, raw: true });

function choke(food?: string): Policy {
  const want = (f: Food): boolean => (food ? f.def.id === food : f.def.cls === 'food');
  return (s, k) => {
    if (cargo(s).some(want)) return k.swallow(s);
    return k.fetch(s, want) ?? at(0, 20);
  };
}

export const HUNTS: Record<string, Hunt> = {
  // earlier runs
  die: { max: 120, make: () => idle, goal: (s) => s.phase === 'dead' },
  'choke:grape': { max: 200, make: () => choke('grape'), goal: (s) => s.death?.cause === 'choke' && s.death.by === 'grape' },
  stone: {
    max: 500,
    make: () => (s, k) => {
      if (cargo(s).some((f) => f.def.id === 'stone')) return k.swallow(s);
      return k.fetch(s, id('stone')) ?? k.load(s, id('olive', 'cherry'));
    },
    goal: (s) => Number(s.carryOut.orchard) > 0,
  },
  teeth: { max: 600, make: () => breakTeeth, goal: (s) => s.teeth.filter((t) => !t.alive).length >= 6 },

  S01: secret((s, k) => k.load(s, (f) => f.data === 1 && !f.def.wings), { earlier: ['choke:grape'] }),
  S02: {
    max: 60,
    make: () => {
      let away = false;
      return (s) => {
        const d = Math.hypot(s.tongue.x, s.tongue.y - 132);
        if (d < 18) away = true;
        else if (d > 48) away = false;
        return away ? at(0, 66) : at(0, 132);
      };
    },
  },
  S03: secret(() => null, { max: 600 }),
  S04: secret((s, k) => {
    // once it has started, the cure is to do nothing
    if (s.odd.S04?.on) return at(70, 60);
    const held = cargo(s).filter((f) => f.def.cls === 'food').length;
    let coming = 0;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (f.alive && (f.def.cls === 'drop' || (f.def.cls === 'crumb' && s.phase === 'course')) && f.y > 85 && Math.abs(f.x) < 60) coming++;
    }
    if (held && held + coming >= 3 - s.lumps.length && coming) return k.swallow(s);
    if (held < Math.min(2, 2 - s.lumps.length)) return k.fetch(s, (f) => f.def.cls === 'food') ?? k.load(s, (f) => f.def.cls === 'loud');
    // wait just above the throat for something that goes down by itself
    return k.load(s, (f) => f.def.cls === 'loud') ?? (held ? at(70, 60) : null);
  }, { max: 600 }),
  S05: secret((s, k) => {
    if (cargo(s).some((f) => f.def.id === 'tooth')) return k.flick(s);
    return k.fetch(s, id('tooth')) ?? breakTeeth(s, k);
  }, { max: 700 }),
  S06: secret((s, k) => {
    const p = s.props.find((q) => q.alive && q.kind === 'orchardcherry');
    return p && !s.carried.length ? at(p.x, p.y) : null;
  }, { earlier: ['stone'] }),
  S07: secret((s, k) => {
    const p = s.findProp('mirror');
    return p && p.y > -250 ? k.outside(s, p.x, p.y) : breakTeeth(s, k);
  }, { max: 700 }),
  S08: secret((s, k) => {
    if (cargo(s).some((f) => f.def.cls === 'food')) return k.flick(s);
    return k.fetch(s, (f) => f.def.cls === 'food');
  }),
  S09: secret((s, k) => {
    const f = cargo(s).find((q) => q.def.id === 'banger');
    if (!f) return k.fetch(s, id('banger'));
    return f.fuseAt - s.beat > 2 ? at(0, 35) : k.flick(s);
  }, { max: 600 }),
  S10: secret((s, k) => k.load(s, id('wasp', 'queen')), { max: 700 }),
  S11: secret(() => at(0, 40), { max: 60 }),
  S12: secret(() => at(0, 78), { max: 20 }),
  S13: secret((s) => {
    if (s.phase !== 'calm') return null;
    return { x: Math.floor(s.beat + 0.2) % 2 ? 62 : -62, y: 68, raw: true, speed: 1600 };
  }),
  S14: secret((s, k) => {
    const p = s.findProp('wisdom');
    if (!p) return null;
    const ok = (f: Food): boolean => f.def.cls !== 'hazard' && f.def.cls !== 'crumb' && f.def.cls !== 'drop';
    if (cargo(s).some(ok)) return at(p.x, p.y);
    return k.fetch(s, ok);
  }, { max: 700 }),
  S15: secret(loadOnly('cookie'), { max: 700 }),
  S16: secret((s, k) => {
    const gap = s.teeth.find((t) => !t.alive);
    const pearl = cargo(s).find((f) => f.def.id === 'pearl');
    if (pearl) return gap ? k.spot(gap, pearl, -6) : at(0, 0);
    return (gap && k.fetch(s, id('pearl'))) || k.load(s, id('oyster', ...(gap ? [] : HARD)));
  }, { max: 700 }),
  S17: {
    max: 120,
    make: () => {
      let up = true;
      return (s, k) => {
        if (s.tongue.y < -252) up = false;
        else if (s.tongue.y > -170) up = true;
        return up ? k.outside(s, 0, -268) : at(0, -110);
      };
    },
  },
  S18: secret(loadOnly('pizza'), { hour: 2 }),
  S19: secret(loadOnly('sprout'), { month: 12, max: 600 }),
  S20: {
    max: 700,
    earlier: ['die', 'die', 'die', 'die', 'die'],
    make: () => (s, k) => {
      if (s.courseDef.id !== 'soup') return null;
      const letter = (f: Food): string => (f.def.id.startsWith('letter:') ? f.def.id.slice(7) : '');
      const around = s.foods.filter((f) => f.alive).map(letter);
      const words = WORD_LIST.filter((w) => w.split('').every((c) => around.filter((x) => x === c).length >= w.split(c).length - 1));
      for (const w of words) {
        // a row of teeth, front first, that is free or already says the right thing
        for (const i of [6, 7, 5, 8, 4, 9, 3, 10, 2, 11]) {
          const row = w.split('').map((_c, n) => s.teeth[i + n]);
          if (!row.every((t, n) => t?.alive && (t.food < 0 || letter(s.foods[t.food]) === w[n]))) continue;
          const n = row.findIndex((t) => t.food < 0);
          if (n < 0) return at(0, 0);
          return k.load(s, (f) => letter(f) === w[n], (t) => t === row[n]) ?? at(0, 0);
        }
      }
      return null;
    },
  },
  S21: secret((s) => (s.phase === 'calm' ? { x: 0, y: 112, raw: true } : null), { max: 900 }),
  S22: secret((s, k) => {
    const gap = s.teeth.find((t) => !t.alive);
    if (!gap) return breakTeeth(s, k);
    const f = cargo(s).find((q) => q.def.cls === 'food');
    return f ? k.spot(gap, f, -6) : k.fetch(s, (q) => q.def.cls === 'food');
  }, { max: 700 }),
  S23: secret((s, k) => k.load(s, (f) => edible(f) && f.def.id !== 'kebab'), { max: 700 }),
  S24: secret((s) => {
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (f.alive && f.def.id === 'wasp' && Math.hypot(f.x - s.tongue.x, f.y - s.tongue.y) < 75) return at(f.x > 0 ? -60 : 60, f.y > -20 ? -90 : 60);
    }
    return null;
  }, { max: 700 }),
  S25: secret((s, k) => (s.phase === 'calm' && s.hasFlavour('mint') ? { x: 0, y: -250, raw: true } : taste(['mintleaf'])(s, k)), { max: 700 }),
  S26: secret((s) => {
    if (s.phase !== 'course' && s.phase !== 'rush') return null;
    const g = s.tongue;
    let t: Tooth | null = null;
    let bd = 1e9;
    for (const q of s.teeth) {
      const d = Math.hypot(q.x - g.x, q.y - g.y);
      if (q.alive && soon(s, q.i) < 0.6 && soon(s, q.i) > 0.05 && d < bd) {
        bd = d;
        t = q;
      }
    }
    if (!t) return null;
    const d = soon(s, t.i) > 0.11 ? 22 : 75;
    return { x: t.x - t.nx * d, y: t.y - t.ny * d, raw: true, speed: 1600 };
  }),
  S27: secret((s) => {
    const p = s.findProp('wafer');
    return p ? { x: p.x, y: p.y, raw: true } : null;
  }, { max: 1500 }),
  S28: secret(breakTeeth, { earlier: ['teeth'], host: 'nan', max: 900 }),
  S29: secret((s, k) => k.load(s, (f) => f.data === 2), { earlier: ['choke:grape', 'choke:grape', 'choke:grape'] }),
  S30: secret((s, k) => {
    const seen: Set<string> = s.odd.S30?.seen ?? new Set();
    return taste(Object.keys(FLAVOUR_OF).filter((x) => !seen.has(FLAVOUR_OF[x])))(s, k);
  }, { max: 900, bell: false }),
  S31: {
    max: 400,
    make: (seed) => {
      const lead = 0.04 + (seed % 6) * 0.025;
      let dash = -9;
      return (s) => {
        const p = s.findProp('bell');
        if (!p) return null;
        let next = 9;
        for (const t of s.teeth) if (t.alive) next = Math.min(next, soon(s, t.i));
        if (next < lead && next > lead - 0.03) dash = s.time;
        return s.time - dash < 0.3 ? { x: p.x, y: p.y, raw: true, speed: 1800 } : { x: 0, y: -140, raw: next > 0.3 };
      };
    },
  },
  S32: secret((s, k) => {
    const cherry = (t: Tooth | undefined): boolean => !!t && t.food >= 0 && s.foods[t.food].def.id === 'cherry';
    const any = s.teeth.some(cherry);
    return k.load(s, id('cherry'), any ? (t) => cherry(s.teeth[t.i - 1]) || cherry(s.teeth[t.i + 1]) : (t) => t.i > 1 && t.i < 14);
  }, { max: 700 }),
  S35: {
    max: 200,
    make: () => (s) => {
      if (s.phase !== 'calm') return null;
      // round the inside of the arch, there and back
      const n = Math.floor(s.time * 14) % 30;
      const t = s.teeth[n < 16 ? n : 30 - n];
      return { x: t.x - t.nx * 30, y: t.y - t.ny * 30, raw: true, speed: 1700 };
    },
  },
  S36: secret((s, k) => {
    if (!cargo(s).some((f) => f.def.id === 'cherry')) return k.fetch(s, id('cherry'));
    return { x: Math.floor(s.time * 7) % 2 ? 32 : -32, y: 45, speed: 800 };
  }, { max: 700 }),
  S37: secret((s, k) => {
    const bell = s.findProp('bell');
    if (!bell) return null;
    if (cargo(s).some((f) => f.def.cls === 'hazard')) return k.outside(s, bell.x, bell.y);
    return k.fetch(s, (f) => f.def.cls === 'hazard') ?? at(0, 40);
  }, { max: 700, bell: false }),
  S38: {
    max: 600,
    make: () => {
      let uid = 0;
      let wound = false;
      return (s, k) => {
        const g = s.tongue;
        const held = cargo(s).find((f) => f.def.cls === 'food' || f.def.cls === 'loud');
        if (held) {
          uid = held.uid;
          // a short toss from low down, then go after it before it finds the lips
          if (g.y > 120 && Math.abs(g.x) < 30) wound = true;
          if (!wound) return { x: 0, y: 140, speed: 700 };
          const go = g.y < 105;
          if (go) wound = false;
          return { x: 0, y: 40, raw: true, act: go, speed: 900 };
        }
        const f = s.foods.find((q) => q.alive && q.uid === uid && free(q));
        if (f) return { x: clamp(f.x, -90, 90), y: Math.max(-130, f.y + f.vy * 0.05), raw: true, speed: 1700 };
        return k.fetch(s, (q) => q.def.cls === 'food' || q.def.cls === 'loud');
      };
    },
  },
  S39: secret((s) => {
    const p = s.findProp('duck');
    return p ? { x: p.x, y: p.y, raw: true, speed: 1200 } : null;
  }),
  S40: secret((s) => {
    const p = s.findProp('fork');
    if (!p) return null;
    return s.time < (p.data || 0) ? at(0, 40) : { x: p.x, y: p.y, raw: true, speed: 1300 };
  }),
  S41: secret((s, k) => (s.odd.S41?.on ? k.load(s, edible) : null)),
  S42: secret((s, k) => (s.odd.S42?.on ? k.load(s, edible) : null)),

  R01: recipe('sherbet', 'mintleaf'),
  R02: recipe('chilli', 'lolly'),
  R03: recipe('chilli', 'clove'),
  R04: recipe('lemon', 'honey'),
  R05: recipe('baba', 'coffee'),
  R06: recipe('bluecheese', 'baba'),
  R07: recipe('gumball', 'sherbet'),
  R08: recipe('garlic', 'mintleaf'),
  R09: recipe('foil', 'lolly'),
  R10: recipe('foil', 'chilli'),
  R11: recipe('honey', 'coffee'),
  R12: recipe('lemon', 'sherbet'),
  R13: recipe('garlic', 'chilli'),
  R14: recipe('bluecheese', 'garlic'),

  P01: pairing('sausage', 'egg', 'tomato'),
  P02: pairing('prawn', 'steak'),
  P03: pairing('sausage', 'potato'),
  P04: pairing('cherry', 'cake'),
  P05: pairing('cheese', 'biscuit'),
  P06: pairing('steak', 'carrot', 'broccoli'),
  P07: pairing('milk', 'biscuit'),
  P08: pairing('cheese', 'toast'),
};

// ------------------------------------------------------------------ playing

export function optionsFor(h: Hunt, seed: number): SimOptions {
  return { seed, host: h.host ?? 'dennis', hour: h.hour ?? 12, month: h.month ?? 6 };
}
/** The seed of the n-th run that has to come first. */
export const earlierSeed = (seed: number, n: number): number => (Math.imul(seed, 31) + n + 1) >>> 0;

/** A player for one run of this hunt: call once per sim step. */
export function driver(name: string, seed: number): (s: Sim) => SimInput {
  const h = HUNTS[name];
  const policy = h.make(seed);
  const bot = new Bot('skilled', seed, { react: 0.05, noise: 0, slip: 0, hazard: 1, timing: 0, ...(h.bell === false ? { bell: false } : {}) });
  const kit = new Kit();
  const hand = bot as unknown as { hx: number; hy: number; skip: Set<number> };
  let dead = false;
  return (s) => {
    dead ||= !!h.goal && h.goal(s);
    // an earlier run that has done its job only has to end
    if (dead) return { tx: -68, ty: -172, act: false };
    // a plate that is being collected is not to be touched by habit
    if (name[0] === 'R' || name === 'S24' || name === 'S25' || name === 'S30') {
      for (let i = 0; i < s.foodHi; i++) {
        const f = s.foods[i];
        if (f.alive && (f.def.cls === 'loud' || (name === 'S24' && f.def.id === 'wasp'))) hand.skip.add(f.uid);
      }
    }
    const own = bot.think(s, STEP);
    const plan = policy(s, kit);
    if (!plan) return own;
    const g = (!plan.raw && danger(s)) || plan;
    const speed = g.speed ?? (s.carried.length ? 780 : 1300);
    const x = s.tongue.x;
    const y = s.tongue.y;
    // lead the tongue by a little rather than jumping: a full-speed stop would throw the cargo
    const d = Math.hypot(g.x - x, g.y - y);
    const reach = speed / 14;
    const k = d > reach ? reach / d : 1;
    hand.hx = x + (g.x - x) * k;
    hand.hy = y + (g.y - y) * k;
    return { tx: hand.hx, ty: hand.hy, act: !!g.act };
  };
}
