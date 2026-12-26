/** The rare turns: each is rolled per run, lasts a few seconds and changes how you play. S39 to S42. */
import type { Rng } from '../rng.ts';
import type { Sim } from '../sim.ts';
import type { Food, Prop } from '../types.ts';
import { bonus, caption, face, flyTo, found, fx, hush, plug, type Hooks } from './kit.ts';

const RATE = 0.12;

interface Show { r: Rng; course: number; until: number; on: boolean; done: boolean }
interface Act<T> {
  sec: number;
  open(st: T, s: Sim): void;
  tick?(st: T, s: Sim, dt: number): void;
  close?(st: T, s: Sim): void;
}

function end<T extends Show>(st: T, s: Sim, a: Act<T>): void {
  if (!st.on) return;
  st.on = false;
  s.odd.stage = 0;
  a.close?.(st, s);
}

function show<T extends Show>(id: string, more: () => Omit<T, keyof Show>, a: Act<T>, hooks: Hooks<T> = {}): void {
  plug<T>(id, (_s, r) => ({ r, course: r.chance(RATE) ? 3 + r.int(2) : 0, until: 0, on: false, done: false, ...more() }) as T, {
    ...hooks,
    bar(st, s) {
      if (st.done || !st.course || s.phase !== 'course' || s.course < st.course || s.barInCourse < 1) return;
      // one turn at a time, and never on top of the bell
      if (s.time < (s.odd.stage ?? 0) || s.findProp('bell')) return;
      st.done = st.on = true;
      st.until = s.time + a.sec;
      s.odd.stage = st.until;
      a.open(st, s);
    },
    step(st, s, dt) {
      if (!st.on) return;
      if (s.time >= st.until || (s.phase !== 'course' && s.phase !== 'rush')) end(st, s, a);
      else a.tick?.(st, s, dt);
    },
    burp(st, s) {
      end(st, s, a);
    },
  });
}

const drop = (s: Sim, p: Prop | null): null => {
  if (p && p.alive) s.removeProp(p);
  return null;
};

// ---------------------------------------------------------------- S39
type Duck = Show & { p: Prop | null; a: number };
const duckAct: Act<Duck> = {
  sec: 8,
  open(st, s) {
    st.a = -Math.PI / 2;
    st.p = s.addProp('duck', 0, -131, 14, Infinity);
    caption(s, 'GARGLE!');
    face(s, 'dizzy', 2);
    fx(s, 'bubble', 0, 0, 7);
  },
  tick(st, s, dt) {
    st.a += dt * 2.3;
    if (st.p) {
      st.p.x = Math.cos(st.a) * 86;
      st.p.y = -45 + Math.sin(st.a) * 86;
    }
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.state !== 'free' || f.def.cls === 'crumb') continue;
      const dx = f.x;
      const dy = f.y + 40;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const in_ = (68 - d) * 2.5;
      const k = Math.min(1, dt * 5);
      f.vx += ((-dy / d) * 170 + (dx / d) * in_ - f.vx) * k;
      f.vy += ((dx / d) * 170 + (dy / d) * in_ - f.vy) * k;
    }
  },
  close(st, s) {
    st.p = drop(s, st.p);
  },
};
show<Duck>('S39', () => ({ p: null, a: 0 }), duckAct, {
  prop(st, s, p) {
    if (p.kind !== 'duck') return false;
    bonus(s, p.x, p.y, 300 * s.mult);
    fx(s, 'quack', p.x, p.y, 0.4);
    caption(s, 'QUACK');
    found(s, 'S39');
    end(st, s, duckAct);
    return true;
  },
});

// ---------------------------------------------------------------- S40
type Fork = Show & { p: Prop | null; slaps: number; wait: number };
const forkAct: Act<Fork> = {
  sec: 8,
  open(st, s) {
    st.p = s.addProp('fork', st.r.range(-40, 40), -250, 18, Infinity);
    st.wait = s.time + 0.8;
    st.slaps = 0;
    caption(s, 'NOT YOURS!');
    face(s, 'shock', 1.2);
    fx(s, 'fork', 0, -200, 0.5);
  },
  tick(st, s) {
    const p = st.p;
    if (!p) return;
    if (s.time < st.wait) {
      // where it was slapped to is where it sulks
      if (p.y < -170) p.vx = p.vy = 0;
      return;
    }
    let best: Food | null = null;
    let bd = 1e9;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || (f.state !== 'free' && f.state !== 'seated') || f.def.cls === 'crumb' || f.def.cls === 'drop' || f.def.cls === 'hazard') continue;
      const d = (f.x - p.x) * (f.x - p.x) + (f.y - p.y) * (f.y - p.y);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    const tx = best ? best.x : Math.sin(s.time * 3) * 60;
    const ty = best ? best.y : -100;
    const d = Math.sqrt((tx - p.x) * (tx - p.x) + (ty - p.y) * (ty - p.y)) || 1;
    if (best && d < 14) {
      s.kill(best);
      st.wait = s.time + 0.9;
      flyTo(p, p.x * 0.4, -220, 0.6);
      caption(s, 'YOINK');
    } else {
      p.vx = ((tx - p.x) / d) * 125;
      p.vy = ((ty - p.y) / d) * 125;
    }
  },
  close(st, s) {
    st.p = drop(s, st.p);
  },
};
show<Fork>('S40', () => ({ p: null, slaps: 0, wait: 0 }), forkAct, {
  prop(st, s, p) {
    if (p.kind !== 'fork') return false;
    if (s.time < (p.data || 0)) return true;
    p.data = s.time + 0.8;
    fx(s, 'slap', p.x, p.y, 0.3);
    bonus(s, p.x, p.y, 60 * s.mult);
    st.wait = s.time + 0.9;
    flyTo(p, st.r.range(-55, 55), -195, 0.45);
    if (++st.slaps < 3) return true;
    caption(s, 'AND STAY OUT');
    bonus(s, 0, -120, 400 * s.mult);
    found(s, 'S40');
    end(st, s, forkAct);
    return true;
  },
});

// ---------------------------------------------------------------- S41
type Aria = Show & { group: number };
const ariaAct: Act<Aria> = {
  sec: 8,
  open(st, s) {
    const top = Math.ceil(s.beat) + 8;
    hush(s, top - 0.5);
    for (const q of s.slams) if (q.on && q.beat <= top + 1) q.on = false;
    st.group = 900000 + s.bar;
    s.addSlam(top, 0xffff, st.group, 0);
    s.refreshNext();
    st.until = s.time + ((top - s.beat) * 60) / s.bpm + 1.5;
    s.odd.stage = st.until;
    caption(s, 'LOAD UP. ARIA.');
    face(s, 'talk', ((top - s.beat) * 60) / s.bpm);
    fx(s, 'opera', 0, -100, (top - s.beat) * 0.45);
  },
};
show<Aria>('S41', () => ({ group: -1 }), ariaAct, {
  slam(st, s, q, loaded) {
    if (!st.on || q.group !== st.group) return;
    let alive = 0;
    for (const t of s.teeth) if (t.alive) alive++;
    caption(s, 'BRAVO');
    fx(s, 'confetti', 0, -150, 1.5);
    if (loaded >= Math.max(1, Math.min(3, alive))) {
      bonus(s, 0, -60, 200 * loaded * s.mult);
      found(s, 'S41');
    }
    end(st, s, ariaAct);
  },
});

// ---------------------------------------------------------------- S42
type Moon = Show & { p: Prop | null; n: number };
const moonAct: Act<Moon> = {
  sec: 8,
  open(st, s) {
    st.n = 0;
    s.odd.moon = true;
    s.recompute();
    st.p = s.addProp('balloon', 0, 150, 0, Infinity);
    if (st.p) flyTo(st.p, 0, -150, 7);
    caption(s, 'HELIUM!');
    face(s, 'shock', 1.2);
    fx(s, 'moon', 0, 0, 0.6);
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (f.alive && f.state === 'free') f.vy -= 180;
    }
  },
  tick(st, s, dt) {
    if (st.p) st.p.x = Math.sin(s.time * 2) * 20;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (f.alive && f.state === 'free' && !f.def.wings) f.vx += Math.sin(s.time * 2.5 + f.uid) * 60 * dt;
    }
  },
  close(st, s) {
    s.odd.moon = false;
    s.recompute();
    st.p = drop(s, st.p);
  },
};
show<Moon>('S42', () => ({ p: null, n: 0 }), moonAct, {
  mods(_st, s, m) {
    if (s.odd.moon) m.grav *= 0.08;
  },
  crush(st, s) {
    if (!st.on || ++st.n !== 3) return;
    bonus(s, 0, -80, 600 * s.mult);
    fx(s, 'stars', 0, -60, 1);
    caption(s, 'ONE SMALL BITE');
    found(s, 'S42');
  },
  prop(_st, _s, p) {
    return p.kind === 'balloon';
  },
});
