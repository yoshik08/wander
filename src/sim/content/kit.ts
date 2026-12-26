/** Shared tools for the content plug-ins. */
import { registerOddity, type HookName, type Oddity } from '../oddity.ts';
import { hashSeed, Rng } from '../rng.ts';
import type { Sim } from '../sim.ts';
import type { Food, Prop, Tooth } from '../types.ts';

/**
 * Food.data flags (never used on things with wings, which keep their flight timer there):
 *   1 halo: drawn with a halo above it
 *   2 nemesis: drawn as large as f.def.r says, which is far larger than its picture's usual size
 *   9 blown out by an effect: once it leaves the lips it does not come back
 */
export const HALO = 1;
export const NEMESIS = 2;
export const GONE = 9;

type Fn<K extends HookName> = NonNullable<Oddity[K]>;
/** The same hooks as Oddity, with this run's private state handed in first. */
export type Hooks<T> = { [K in HookName]?: (st: T, ...a: Parameters<Fn<K>>) => ReturnType<Fn<K>> };

/** Registers a plug-in whose state is made fresh for every run and which sleeps on the title screen. */
export function plug<T extends object>(id: string, fresh: (s: Sim, r: Rng) => T, hooks: Hooks<T>): void {
  const o: Oddity = {
    id,
    init(s) {
      // its own stream: what one plug-in rolls never moves another one, or the dinner itself
      s.odd[id] = s.opts.attract ? null : fresh(s, new Rng(s.seed ^ hashSeed(id)));
    },
  };
  for (const k of Object.keys(hooks) as HookName[]) {
    const h = hooks[k] as (st: T, s: Sim, a: unknown, b: unknown, c: unknown) => unknown;
    (o as any)[k] = (s: Sim, a: unknown, b: unknown, c: unknown): unknown => {
      const st = s.odd[id] as T | null;
      return st ? h(st, s, a, b, c) : undefined;
    };
  }
  registerOddity(o);
}

/** Tell the save, once per run. */
export function found(s: Sim, id: string): void {
  const f: Set<string> = (s.odd.found ??= new Set<string>());
  if (f.has(id)) return;
  f.add(id);
  s.discover(id);
}

// ------------------------------------------------------------------ signals to the presentation
export const face = (s: Sim, state: string, sec: number): void => s.emit('odd', 0, -120, sec, 0, 'face:' + state);
export const fx = (s: Sim, name: string, x = 0, y = -40, a = 1, b = 0): void => s.emit('odd', x, y, a, b, 'fx:' + name);
export const caption = (s: Sim, text: string): void => s.emit('odd', 0, -60, 1.3, 0, 'caption:' + text);
/** Pay something and let the number pop up where it happened. */
export function bonus(s: Sim, x: number, y: number, pts: number): void {
  s.addScore(pts);
  s.emit('golden', x, y, Math.round(pts));
}

// ------------------------------------------------------------------ small verbs
export const eating = (s: Sim): boolean => s.phase === 'course' || s.phase === 'rush';
/** the first beat of the current bar */
export const barStart = (s: Sim): number => Math.floor(s.beat / s.barBeats + 1e-6) * s.barBeats;
export const barSeconds = (s: Sim): number => (s.barBeats * 60) / s.bpm;

/** Take food off a tooth or off the tongue so that it can move by itself again. */
export function letGo(s: Sim, f: Food): void {
  if (f.tooth >= 0) {
    const t = s.teeth[f.tooth];
    if (t.food >= 0 && s.foods[t.food] === f) t.food = -1;
    f.tooth = -1;
  }
  const c = s.carried.indexOf(s.foods.indexOf(f));
  if (c >= 0) s.carried.splice(c, 1);
  f.state = 'free';
  f.t = 0;
  f.hold = 0;
}
/** Send it out of the lips for good. */
export function blast(s: Sim, f: Food): void {
  letGo(s, f);
  const tx = f.x * 0.25;
  const d = Math.hypot(tx - f.x, -330 - f.y) || 1;
  f.state = 'flying';
  f.vx = ((tx - f.x) / d) * 980;
  f.vy = ((-330 - f.y) / d) * 980;
  if (!f.def.wings) f.data = GONE;
}
export function rain(s: Sim, r: Rng, n: number): void {
  for (let i = 0; i < n; i++) s.spawnFood('crumb', r.range(-60, 60), -255 - r.range(0, 60), r.range(-90, 90), r.range(220, 420), 'enter');
}
/** An extra bite for whatever sits on this tooth. */
export function chewAgain(s: Sim, t: Tooth, pay: number): void {
  if (t.food < 0) return;
  const f = s.foods[t.food];
  if (f.def.fuse) return s.boom(f);
  f.hp -= s.mods.chew;
  s.barChews++;
  s.stats.chews++;
  if (f.hp <= 0) s.crush(f, t, pay);
  else {
    f.t = 0;
    s.emit('chew', t.x, t.y, f.hp, t.i, f.def.id);
  }
}
/** Everything loose and edible hops onto the nearest free tooth. */
export function seatAll(s: Sim): number {
  let n = 0;
  for (let i = 0; i < s.foodHi; i++) {
    const f = s.foods[i];
    if (!f.alive || f.state !== 'free' || f.def.cls === 'hazard' || f.def.cls === 'crumb' || f.def.cls === 'drop') continue;
    let best: Tooth | null = null;
    let bd = 1e9;
    for (const t of s.teeth) {
      if (!t.alive || t.food >= 0 || t.stuck > 0 || t.closed > 0) continue;
      const d = Math.hypot(t.x - f.x, t.y - f.y);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    if (!best) return n;
    s.seat(f, best);
    n++;
  }
  return n;
}
export function healAll(s: Sim): void {
  s.healTongue(9);
  s.tongue.heat = 0;
}
export function clearThroat(s: Sim): number {
  let n = 0;
  while (s.unlodge(true)) n++;
  return n;
}
export function flyTo(p: Prop, x: number, y: number, sec: number): void {
  p.vx = (x - p.x) / sec;
  p.vy = (y - p.y) / sec;
}

// ------------------------------------------------------------------ a jaw that holds still
/** Cancel every slam in (from, to]. */
export function dropSlams(s: Sim, from: number, to: number): void {
  for (const q of s.slams) if (q.on && q.beat > from && q.beat <= to + 0.001) q.on = false;
  s.refreshNext();
}
/** No bites until this beat. Slams planned later are swallowed too. */
export function hush(s: Sim, until: number): void {
  const st = s.odd.hush as { until: number };
  st.until = Math.max(st.until, until);
  dropSlams(s, s.beat, st.until);
}
/** Must be registered last: it has the final word on what other plug-ins planned. */
export function installHush(): void {
  plug('hush', () => ({ until: -1 }), {
    plan(st, s) {
      if (st.until > s.beat) dropSlams(s, s.beat, st.until);
    },
    burp(st) {
      st.until = -1;
    },
  });
}
