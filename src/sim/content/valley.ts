/** What may happen in the calm between two courses. S13 S21 S25 S27. */
import type { Prop } from '../types.ts';
import { bonus, caption, face, flyTo, found, fx, healAll, plug } from './kit.ts';

/** A valley can be stretched by whatever is going on in it, but only this far. */
const STRETCH = 9;

// ---------------------------------------------------------------- S13: eight sways, on the beat, low down, no mint
plug('S13', () => ({ side: 0, n: 0, last: -9, habits: 0, limit: 0, lit: false }), {
  calm(st, s) {
    st.side = 0;
    st.n = 0;
    st.habits = s.habits.length;
    st.limit = s.phaseEnd + STRETCH;
  },
  step(st, s) {
    if (s.phase !== 'calm' || st.lit || s.habits.length !== st.habits) return;
    const g = s.tongue;
    if (g.y < 34) {
      st.n = 0;
      st.side = 0;
      return;
    }
    const side = g.x > 26 ? 1 : g.x < -26 ? -1 : 0;
    if (!side || side === st.side) {
      if (st.n && s.beat - st.last > 1.6) st.n = 0;
      return;
    }
    const off = Math.abs(s.beat - Math.round(s.beat));
    const gap = s.beat - st.last;
    st.side = side;
    st.last = s.beat;
    st.n = off < 0.27 && (st.n === 0 || (gap > 0.6 && gap < 1.45)) ? st.n + 1 : off < 0.27 ? 1 : 0;
    if (st.n >= 3) {
      // he will not interrupt a man who is dancing
      if (s.phaseEnd < s.beat + 3) s.phaseEnd = Math.min(st.limit, s.beat + 3);
      s.emit('odd', g.x, g.y, 0.4, st.n, 'fx:stars');
    }
    if (st.n < 8) return;
    st.lit = true;
    s.tips++;
    fx(s, 'disco', 0, 0, 8);
    face(s, 'dizzy', 3);
    caption(s, 'MAMBO!');
    found(s, 'S13');
  },
  crumb(st, s, f) {
    // the crumb itself has already paid once
    if (st.lit && s.phase === 'rush') s.addScore(2 * f.def.pts * s.mult * s.mods.score * (1 + Math.min(s.crumbRun, 40) * 0.05));
  },
  burp(st) {
    st.lit = false;
  },
});

// ---------------------------------------------------------------- S21: somebody small, passing through
plug('S21', (_s, r) => ({ r, p: null as Prop | null, habits: 0, slow: false }), {
  calm(st, s) {
    // decided for every valley, so that the odds do not depend on what else happened
    if (!st.r.chance(s.course > 1 ? 0.05 : 0.025) || s.course >= 9) return;
    const dir = st.r.sign();
    st.habits = s.habits.length;
    st.p = s.addProp('wanderer', dir * -168, 8, 12, Infinity, dir > 0 ? '' : 'flip', dir);
    if (st.p) flyTo(st.p, dir * 168, 8, ((s.phaseEnd - s.beat) * 60) / s.bpm + 0.2);
  },
  step(st, s) {
    if (!st.p || s.phase !== 'course') return;
    const p = st.p;
    st.p = null;
    const left = p.alive && s.habits.length === st.habits;
    if (p.alive) s.removeProp(p);
    if (!left) return;
    s.addProp('flower', p.vx > 0 ? 84 : -84, 92, 0, Infinity);
    st.slow = true;
    s.recompute();
    fx(s, 'sparkle', p.vx > 0 ? 84 : -84, 92, 2);
    found(s, 'S21');
  },
  mods(st, _s, m) {
    if (st.slow) m.grav *= 0.55;
  },
  prop(st, s, p) {
    if (p.kind === 'flower') return true;
    if (p.kind !== 'wanderer') return false;
    fx(s, 'stars', p.x, p.y, 0.5);
    s.removeProp(p);
    st.p = null;
    return true;
  },
  burp(st, s) {
    const p = s.findProp('flower');
    if (p) s.removeProp(p);
    if (!st.slow) return;
    st.slow = false;
    s.recompute();
  },
});

// ---------------------------------------------------------------- S25: out in the open, with good or bad breath
plug('S25', () => ({ out: 0, p: null as Prop | null, at: 0, slap: false, done: false }), {
  calm(st) {
    st.out = 0;
    st.done = false;
    st.p = null;
  },
  step(st, s) {
    if (st.p) {
      if (s.time < st.at && s.phase === 'calm') return;
      const p = st.p;
      st.p = null;
      const g = s.tongue;
      flyTo(p, g.x + (st.slap ? 260 : 0), -470, 1.1);
      p.bars = 2;
      if (st.slap) {
        face(s, 'slap', 1.5);
        g.vx += 700;
        g.stun = 0.25;
        s.emit('hurt', g.x, g.y, g.swell, 1, 'odd');
        caption(s, 'GARLIC?!');
        return;
      }
      face(s, 'kiss', 2);
      fx(s, 'hearts', g.x, g.y, 2);
      healAll(s);
      s.tips += 2;
      s.emit('golden', g.x, g.y, 0);
      found(s, 'S25');
      return;
    }
    if (st.done || s.phase !== 'calm') return;
    const g = s.tongue;
    if (g.y > -205) {
      st.out = s.beat;
      return;
    }
    if (s.beat - st.out < 2) return;
    const fresh = !!s.hasFlavour('mint');
    if (!fresh && !s.hasFlavour('garlic')) return;
    st.done = true;
    st.slap = !fresh;
    st.p = s.addProp('kisser', g.x, -440, 0, Infinity, st.slap ? 'slap' : '');
    if (!st.p) return;
    flyTo(st.p, g.x, g.y - 32, 0.7);
    st.at = s.time + 0.7;
    s.phaseEnd = Math.max(s.phaseEnd, s.beat + 3);
  },
});

// ---------------------------------------------------------------- S27: just the one
plug('S27', () => ({}), {
  calm(_st, s) {
    if (s.course < 9) return;
    s.addProp('wafer', 0, -146, 13, 6);
    caption(s, 'ONE LAST MINT?');
  },
  step(_st, s) {
    if (s.phase !== 'course') return;
    const p = s.findProp('wafer');
    if (p) s.removeProp(p);
  },
  prop(_st, s, p) {
    if (p.kind !== 'wafer') return false;
    bonus(s, p.x, p.y, s.score);
    fx(s, 'confetti', 0, 0, 3);
    s.emit('boom', 0, 60, 3);
    found(s, 'S27');
    s.removeProp(p);
    s.die('odd', 'wafer');
    return true;
  },
});
