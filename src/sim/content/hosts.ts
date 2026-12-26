/** What is odd about each mouth. */
import { registerOddity } from '../oddity.ts';
import { RING_CY } from '../ring.ts';
import type { Sim } from '../sim.ts';
import type { Tooth } from '../types.ts';
import { dropSlams, face, fx, hush, plug } from './kit.ts';

const FULL = 0xffff;
const is = (s: Sim, id: string): boolean => s.host.id === id;

/** The best bonus planned for the bar after b, before we throw that plan away. */
function planned(s: Sim, b: number): number {
  let bonus = 1;
  for (const q of s.slams) if (q.on && q.beat > b + 0.001 && q.bonus > bonus) bonus = q.bonus;
  return bonus;
}
/** far away from the numbers the sim hands out */
const newGroup = (b: number, k: number): number => 100000 + Math.round(b) * 4 + k;

/** One wave through all teeth, `per` teeth at a time, arriving at the last one on beat `to`. */
function wave(s: Sim, from: number, to: number, per: number, back: boolean, g: number, bonus: number): void {
  const n = 16 / per;
  const m = (1 << per) - 1;
  for (let k = 0; k < n; k++) s.addSlam(from + ((k + 1) / n) * (to - from), m << ((back ? n - 1 - k : k) * per), g, 3, bonus);
}
function chewAsHost(s: Sim, b: number): void {
  const bonus = planned(s, b);
  const twice = s.mods.double > 0;
  dropSlams(s, b, Infinity);
  if (is(s, 'horse')) {
    const back = Math.round(b / 4) % 2 === 1;
    if (twice) {
      wave(s, b + 0.5, b + 2, 2, back, newGroup(b, 0), bonus);
      wave(s, b + 2.5, b + 4, 2, !back, newGroup(b, 1), bonus);
    } else wave(s, b + 1.5, b + 4, 1, back, newGroup(b, 0), bonus);
  } else if (is(s, 'snail')) {
    if (twice) {
      wave(s, b, b + 2, 2, false, newGroup(b, 0), bonus);
      wave(s, b + 2, b + 4, 2, false, newGroup(b, 1), bonus);
    } else wave(s, b, b + 4, 1, false, newGroup(b, 0), bonus);
  } else {
    // a peck, and another peck
    s.addSlam(b + 2, FULL, newGroup(b, 0), 5, bonus);
    s.addSlam(b + 4, FULL, newGroup(b, 1), 0, bonus);
    if (twice) s.addSlam(b + 3, FULL, newGroup(b, 2), 5, bonus);
  }
  s.refreshNext();
}
const ownRhythm = (s: Sim): boolean => is(s, 'horse') || is(s, 'snail') || is(s, 'hen');

registerOddity({
  id: 'host',
  init(s) {
    if (is(s, 'dentist')) for (const t of s.teeth) t.gold = true;
    if (s.opts.attract || !ownRhythm(s)) return;
    // the first two bars were planned before anybody asked the animal
    dropSlams(s, 0, Infinity);
    chewAsHost(s, 0);
    chewAsHost(s, 4);
  },
  plan(s, b) {
    if (ownRhythm(s)) chewAsHost(s, b);
  },
});

// Craig grows them back
plug('shark', (s) => ({ on: is(s, 'shark'), at: new Array<number>(16).fill(0) }), {
  toothLost(st, s, t) {
    if (st.on) st.at[t.i] = s.bar + 2;
  },
  bar(st, s) {
    if (!st.on) return;
    for (const t of s.teeth) {
      if (t.alive || !st.at[t.i] || s.bar < st.at[t.i]) continue;
      st.at[t.i] = 0;
      if (s.mods.frontGone && (t.i === 7 || t.i === 8)) continue;
      s.restoreTooth(t.i);
      fx(s, 'sparkle', t.x, t.y, 0.5);
    }
  },
});

// The Count: canines are for paying, garlic is for other people
plug('count', (s) => ({ on: is(s, 'count') }), {
  mods(st, s, m) {
    if (st.on && s.hasFlavour('garlic')) {
      m.heat += 0.13;
      m.score *= 1.5;
    }
  },
  flavour(st, s, id) {
    if (!st.on || id !== 'garlic') return;
    face(s, 'shock', 1.2);
    fx(s, 'fire', 0, 120, 0.8);
  },
  crush(st, s, f, t) {
    if (!st.on || t.kind !== 1 || f.def.cls === 'hazard') return;
    s.addScore(3 * s.lastPts);
    fx(s, 'sparkle', t.x, t.y, 0.4);
  },
});

// Nan: a hurt sends the dentures into the air for a bar
function settle(s: Sim, t: Tooth, dx: number, dy: number): void {
  t.x = t.bx * s.ring + dx;
  t.y = (t.by - RING_CY) * s.ring + RING_CY + dy;
}
plug('nan', (s) => ({ on: is(s, 'nan'), from: 0, until: -1 }), {
  hurt(st, s) {
    if (!st.on || s.beat < st.until) return;
    st.from = s.beat;
    st.until = s.beat + 4;
    hush(s, st.until);
    for (const t of s.teeth) {
      if (t.food < 0) continue;
      const f = s.foods[t.food];
      t.food = -1;
      f.tooth = -1;
      f.state = 'free';
      f.t = 0;
      f.vx = -t.nx * 120;
      f.vy = -t.ny * 120 - 90;
    }
    face(s, 'shock', 1.6);
  },
  burp(st, s) {
    if (st.until > 0) for (const t of s.teeth) settle(s, t, 0, 0);
    st.until = -1;
  },
  step(st, s) {
    if (st.until < 0) return;
    const left = st.until - s.beat;
    if (left <= 0) {
      st.until = -1;
      for (const t of s.teeth) settle(s, t, 0, 0);
      return;
    }
    const k = left / 4;
    const hop = Math.abs(Math.sin((s.beat - st.from) * Math.PI)) * 16 * k;
    for (const t of s.teeth) settle(s, t, Math.sin(s.beat * 25 + t.i) * 2.2 * k, -hop);
  },
});
