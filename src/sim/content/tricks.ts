/** Things he can be made to do on purpose. S35 to S38. */
import { TIP_R, TOOTH_D } from '../ring.ts';
import type { Rng } from '../rng.ts';
import { bonus, caption, face, flyTo, found, fx, HALO, plug } from './kit.ts';

const TOUCH = TIP_R + TOOTH_D + 8;

// ---------------------------------------------------------------- S35
plug('S35', () => ({ at: new Float64Array(16).fill(-99), course: 0, shine: 0 }), {
  step(st, s) {
    if (st.course === s.course) return;
    const g = s.tongue;
    let alive = 0;
    let n = 0;
    for (let i = 0; i < s.teeth.length; i++) {
      const t = s.teeth[i];
      if (!t.alive) continue;
      alive++;
      const dx = g.x - t.x;
      const dy = g.y - t.y;
      if (dx * dx + dy * dy < TOUCH * TOUCH) st.at[t.i] = s.time;
      if (s.time - st.at[t.i] < 6) n++;
    }
    if (alive < 2 || n < alive) return;
    st.course = s.course;
    st.at.fill(-99);
    st.shine = s.bar + 3;
    for (const t of s.teeth) {
      if (!t.alive) continue;
      t.stuck = 0;
      if (!(t.i & 1) || alive < 6) fx(s, 'sparkle', t.x, t.y, 0.8);
    }
    bonus(s, 0, -90, 120 * s.mult);
    caption(s, 'SPOTLESS');
    found(s, 'S35');
  },
  crush(st, s, _f, t) {
    if (s.bar < st.shine) bonus(s, t.x - t.nx * 30, t.y - t.ny * 30, s.lastPts);
  },
});

// ---------------------------------------------------------------- S36
plug('S36', () => ({ done: false, uid: 0, dir: 0, flips: 0, since: 0 }), {
  step(st, s) {
    if (st.done) return;
    let n = -1;
    for (let k = 0; k < s.carried.length; k++) if (s.foods[s.carried[k]].def.id === 'cherry') n = s.carried[k];
    if (n < 0) {
      st.uid = st.flips = st.dir = 0;
      return;
    }
    const f = s.foods[n];
    if (f.uid !== st.uid || s.time - st.since > 2.5) {
      st.uid = f.uid;
      st.flips = 0;
      st.since = s.time;
    }
    const v = s.tongue.vx;
    const dir = v > 130 ? 1 : v < -130 ? -1 : 0;
    if (!dir || dir === st.dir) return;
    st.dir = dir;
    if (++st.flips < 9) return;
    st.done = true;
    s.kill(f);
    const p = s.addProp('knot', s.tongue.x, s.tongue.y - 30, 0, 3);
    if (p) flyTo(p, 0, -150, 1.4);
    bonus(s, s.tongue.x, s.tongue.y - 30, 400 * s.mult);
    fx(s, 'confetti', 0, -150, 1.2);
    face(s, 'kiss', 1.6);
    caption(s, 'HE CAN DO THAT');
    found(s, 'S36');
  },
  prop(_st, _s, p) {
    return p.kind === 'knot';
  },
});

// ---------------------------------------------------------------- S37
plug('S37', () => ({ done: false }), {
  ring(st, s, byPlayer) {
    if (!byPlayer || st.done || !s.carried.some((i) => s.foods[i].def.cls === 'hazard')) return;
    st.done = true;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.def.cls !== 'hazard') continue;
      fx(s, 'sparkle', f.x, f.y, 0.5);
      s.kill(f);
    }
    const p = s.addProp('waiter', -220, -110, 0, 2);
    if (p) flyTo(p, -95, -110, 0.6);
    bonus(s, 0, -120, 150 * s.course * s.mult);
    s.healTongue(1);
    caption(s, 'SO SORRY SIR');
    face(s, 'shock', 1);
    found(s, 'S37');
  },
  step(_st, s) {
    const p = s.findProp('waiter');
    if (p && p.x > -95) {
      p.x = -95;
      p.vx = 0;
    }
  },
  prop(_st, _s, p) {
    return p.kind === 'waiter';
  },
});

// ---------------------------------------------------------------- S38
plug<{ r: Rng; done: boolean; uid: number; n: number }>('S38', (_s, r) => ({ r, done: false, uid: 0, n: 0 }), {
  lick(st, s, f) {
    if (st.done) return;
    if (f.uid !== st.uid || !f.tossed) {
      st.uid = f.uid;
      st.n = 0;
      return;
    }
    st.n++;
    if (st.n >= 2) caption(s, st.n === 2 ? 'TWO' : st.n === 3 ? 'THREE' : st.n === 4 ? 'FOUR' : 'FIVE!');
    if (st.n < 5) return;
    st.done = true;
    if (!f.def.wings) f.data = HALO;
    bonus(s, f.x, f.y - 30, 800 * s.mult);
    fx(s, 'confetti', 0, -150, 1.5);
    found(s, 'S38');
  },
  seat(st, _s, f) {
    if (f.uid === st.uid) st.uid = 0;
  },
});
