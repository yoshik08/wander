/** Things his own body does about you. S01 S02 S03 S04 S11 S12 S17 S26 S28 S29 S30 S31. */
import type { FlavourId } from '../foods.ts';
import { FOODS } from '../foods.ts';
import { HABITS } from '../rules.ts';
import type { Sim, Slam } from '../sim.ts';
import type { Prop } from '../types.ts';
import { giant } from './foods.ts';
import { barSeconds, barStart, bonus, caption, eating, face, flyTo, found, fx, HALO, hush, letGo, NEMESIS, plug } from './kit.ts';

// ---------------------------------------------------------------- S01: what choked him last time is served first
plug('S01', (s) => {
  const c = s.opts.carry ?? {};
  const id = c.lastCause === 'choke' && FOODS[String(c.lastBy)] ? String(c.lastBy) : '';
  return { id, uid: 0 };
}, {
  serve(st, s) {
    if (!st.id || s.phase !== 'course') return false;
    const f = s.serve(st.id, 0);
    st.id = '';
    if (!f) return false;
    st.uid = f.uid;
    if (!f.def.wings) f.data = HALO;
    fx(s, 'sparkle', f.x, f.y, 1);
    return true;
  },
  crush(st, s, f, t) {
    if (f.uid !== st.uid) return;
    st.uid = 0;
    bonus(s, t.x, t.y, 19 * Math.max(s.lastPts, 10));
    caption(s, 'REVENGE');
    found(s, 'S01');
  },
});

// ---------------------------------------------------------------- S29: the food with a record
plug('S29', (s) => {
  const id = String(s.opts.carry?.nemesis ?? '');
  return { id: FOODS[id] ? id : '', uid: 0, course: 0 };
}, {
  serve(st, s) {
    if (!st.id || s.phase !== 'course' || st.course === s.course || s.barInCourse < (s.course === 1 ? 5 : 2)) return false;
    st.course = s.course;
    const f = s.serve(st.id, 0);
    if (!f) return false;
    f.def = giant(st.id);
    f.flavour = '';
    f.hp = f.def.hp;
    f.fuseAt = 0;
    f.data = NEMESIS;
    f.vy = 150;
    st.uid = f.uid;
    face(s, 'sweat', 3);
    caption(s, 'IT IS BACK');
    return true;
  },
  crush(st, s, f, t) {
    if (f.uid !== st.uid || f.def.cls !== 'odd') return;
    st.id = '';
    st.uid = 0;
    bonus(s, t.x, t.y, 2000 * s.mult);
    caption(s, 'NEMESIS');
    fx(s, 'confetti', t.x, t.y, 2);
    found(s, 'S29');
  },
});

// ---------------------------------------------------------------- S02: the uvula, three times quickly
const UV_Y = 132;
plug('S02', (_s, r) => ({ r, on: false, t1: -9, t2: -9, ready: 0 }), {
  step(st, s) {
    const g = s.tongue;
    const d2 = g.x * g.x + (g.y - UV_Y) * (g.y - UV_Y);
    if (st.on) {
      if (d2 > 38 * 38) st.on = false;
      return;
    }
    if (d2 > 28 * 28 || s.phase === 'burp') return;
    st.on = true;
    const first = st.t2;
    st.t2 = st.t1;
    st.t1 = s.time;
    if (s.time - first > 2.5 || s.bar < st.ready) return;
    st.t1 = st.t2 = -9;
    st.ready = s.bar + 12;
    // up it all comes, half chewed or not
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.def.cls === 'crumb') continue;
      letGo(s, f);
      f.vy = -360 - st.r.range(0, 160);
      f.vx += st.r.range(-60, 60);
    }
    while (s.lumps.length) {
      const id = s.lumps.pop()!;
      s.emit('clear', 0, 172, s.lumps.length, 0, id);
      s.spawnFood(id, st.r.range(-18, 18), 112, st.r.range(-110, 110), -460);
    }
    s.cleanSwallows = 0;
    s.cough = 0.9;
    face(s, 'shock', 1.2);
    fx(s, 'foam', 0, 150, 0.6);
    caption(s, 'HURK');
    found(s, 'S02');
  },
});

// ---------------------------------------------------------------- S03: somebody rings him in the middle of dinner
const INCISORS = 0b0000_0011_1100_0000;
plug('S03', (s, r) => ({ r, done: false, bars: 0, group: -1000, wanted: !s.opts.known?.has('S03') || r.chance(0.5) }), {
  bar(st, s) {
    if (s.phase !== 'course') {
      st.bars = 0;
      return;
    }
    if (!st.done && s.streak >= 8) {
      st.done = true;
      if (!st.wanted) return;
      st.bars = 3;
      s.addProp('phone', 148, -286, 0, 3);
      caption(s, 'IT IS FOR HIM');
      found(s, 'S03');
    }
    if (st.bars <= 0) return;
    st.bars--;
    face(s, 'talk', barSeconds(s));
    // consonants: only the front teeth, always a beat and a half ahead so that they can be seen coming
    const b = barStart(s);
    let last = b + 1;
    for (let h = 1.5; h < 3.6; h += 0.5) {
      if (b + h - last < 0.9 || !st.r.chance(0.6)) continue;
      last = b + h;
      s.addSlam(last, INCISORS, st.group--, 5);
    }
    s.refreshNext();
  },
  slam(st, s, q) {
    if (q.group > -1000 || q.group <= st.group) return;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.state !== 'free' || f.def.cls === 'crumb') continue;
      f.vx += st.r.range(-85, 85);
      f.vy -= st.r.range(0, 70);
    }
  },
  burp(st) {
    st.bars = 0;
  },
});

// ---------------------------------------------------------------- S04: hiccups
plug('S04', (_s, r) => ({ r, t0: -9, t1: -9, t2: -9, on: false, ready: 0, x: 0, y: 0, still: 0, beat: 0 }), {
  swallow(st, s, f) {
    if (st.on || !eating(s) || (s.phase === 'rush' && f.def.cls === 'crumb')) return false;
    st.t2 = st.t1;
    st.t1 = st.t0;
    st.t0 = s.time;
    if (st.t0 - st.t2 > 1.5 || s.bar < st.ready) return false;
    st.on = true;
    st.still = s.beat;
    st.x = s.tongue.x;
    st.y = s.tongue.y;
    st.beat = Math.floor(s.beat);
    caption(s, 'HIC');
    face(s, 'hiccup', 0.5);
    return false;
  },
  step(st, s) {
    if (!st.on) return;
    const g = s.tongue;
    if (Math.abs(g.x - st.x) + Math.abs(g.y - st.y) > 30) {
      st.x = g.x;
      st.y = g.y;
      st.still = s.beat;
    } else if (s.beat - st.still >= 8) {
      st.on = false;
      st.ready = s.bar + 8;
      st.t0 = st.t1 = st.t2 = -9;
      bonus(s, g.x, g.y - 30, 100 * s.mult);
      fx(s, 'sparkle', g.x, g.y, 0.8);
      found(s, 'S04');
      return;
    }
    const b = Math.floor(s.beat);
    if (b === st.beat) return;
    st.beat = b;
    if (b % 2 === 0) return;
    face(s, 'hiccup', 0.35);
    g.vy -= 380;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.state !== 'free') continue;
      f.vy -= 230;
      f.vx += st.r.range(-50, 50);
    }
  },
  burp(st) {
    st.on = false;
    st.t0 = st.t1 = st.t2 = -9;
  },
});

// ---------------------------------------------------------------- S11: nothing to chew, nothing to stay awake for
plug('S11', () => ({ idle: 0, ready: 5, until: -1 }), {
  slam(st, _s, _q, loaded) {
    if (loaded) st.idle = 0;
  },
  bar(st, s) {
    if (s.phase !== 'course' || s.bar < 2) {
      st.idle = 0;
      return;
    }
    if (s.mods.gum || s.beat < st.until) return;
    if (++st.idle < 3 || s.bar < st.ready) return;
    st.idle = 0;
    st.ready = s.bar + 12;
    st.until = barStart(s) + 8;
    hush(s, st.until);
    face(s, 'yawn', barSeconds(s) * 2);
    caption(s, 'YAWN');
    found(s, 'S11');
  },
  step(st, s, dt) {
    if (s.beat >= st.until || s.phase !== 'course') return;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.state !== 'free' || f.def.wings) continue;
      f.vx += (-f.x * 2.2 - f.vx) * dt * 1.5;
      f.vy += ((-120 - f.y) * 1.6 - f.vy) * dt * 2.5;
    }
  },
  burp(st) {
    st.until = -1;
    st.idle = 0;
  },
});

// ---------------------------------------------------------------- S12: is this thing on
plug('S12', (_s, r) => ({ r, dead: false, x: 0, y: 0, spoon: null as Prop | null }), {
  act(st) {
    if (!st.spoon) st.dead = true;
  },
  step(st, s) {
    if (st.dead || s.time < 1) return;
    const g = s.tongue;
    if (st.spoon) {
      if (s.time < 8.55) return;
      const p = st.spoon;
      st.spoon = null;
      st.dead = true;
      flyTo(p, p.x + 60, -420, 0.9);
      g.vx += 260;
      g.vy += 420;
      g.stun = 0.18;
      const pool = HABITS.filter((h) => h.id !== 'lisp' && !s.habits.includes(h.id));
      if (pool.length) s.takeHabit(st.r.pick(pool).id);
      face(s, 'stare', 1.5);
      caption(s, 'HELLO?');
      found(s, 'S12');
      return;
    }
    if (s.time < 1.05) {
      // wherever the hand was resting when the run began is fine
      st.x = g.x;
      st.y = g.y;
      return;
    }
    if (Math.abs(g.x - st.x) + Math.abs(g.y - st.y) > 9) {
      st.dead = true;
      return;
    }
    if (s.time >= 8) {
      const p = s.addProp('spoon', g.x + 26, -330, 0, 2);
      if (!p) {
        st.dead = true;
        return;
      }
      flyTo(p, g.x, g.y - 34, 0.5);
      st.spoon = p;
    }
  },
});

// ---------------------------------------------------------------- S17: all the way up
plug('S17', () => ({ on: false, n: 0, since: 0, ready: 0 }), {
  step(st, s) {
    const g = s.tongue;
    if (st.on) {
      if (g.y > -218) st.on = false;
      return;
    }
    if (g.y > -250 || Math.abs(g.x) > 42 || !eating(s) || s.bar < st.ready) return;
    st.on = true;
    if (s.findProp('bell')) return;
    if (st.n && s.bar - st.since > 4) st.n = 0;
    if (!st.n++) st.since = s.bar;
    if (st.n < 3) {
      face(s, 'shock', 0.35);
      return;
    }
    st.n = 0;
    st.ready = s.bar + 16;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.def.cls === 'crumb') continue;
      s.emit('spit', f.x, Math.min(f.y, -150), 0, 0, f.def.id);
      s.kill(f);
    }
    while (s.unlodge(true));
    face(s, 'sneeze', 1);
    fx(s, 'foam', 0, -200, 1);
    caption(s, 'ACHOO');
    found(s, 'S17');
  },
});

// ---------------------------------------------------------------- S26: five near misses and time itself flinches
plug('S26', () => ({ at: [-99, -99, -99, -99, -99], n: 0, until: -1, ready: 0 }), {
  shave(st, s) {
    if (st.until > 0 || s.bar < st.ready) return;
    const old = st.at[(st.n + 1) % 5];
    st.at[st.n++ % 5] = s.bar;
    if (s.bar - old > 8) return;
    st.at.fill(-99);
    st.until = s.beat + 8;
    st.ready = s.bar + 12;
    s.bpm *= 0.55;
    s.recompute();
    face(s, 'sweat', 3);
    caption(s, 'NERVES OF MEAT');
    found(s, 'S26');
  },
  mods(st, _s, m) {
    if (st.until <= 0) return;
    m.tempo *= 0.55;
    m.grav *= 0.45;
    m.spawn *= 0.55;
    m.score *= 3;
  },
  step(st, s) {
    if (st.until <= 0 || (s.beat < st.until && s.phase !== 'calm')) return;
    st.until = -1;
    s.bpm /= 0.55;
    s.recompute();
  },
});

// ---------------------------------------------------------------- S28: no teeth, no problem
const toothless = (s: Sim): boolean => {
  for (const t of s.teeth) if (t.alive) return false;
  return true;
};
plug('S28', () => ({ on: false, t: 0 }), {
  step(st, s) {
    // checked, not listened for: a habit can take the last two without a sound
    if ((st.t = (st.t + 1) % 12)) return;
    const now = toothless(s);
    if (now === st.on) return;
    st.on = now;
    if (!now) return;
    caption(s, 'GUMS');
    face(s, 'stare', 2);
    found(s, 'S28');
  },
  gap(st, s, f, t) {
    if (!st.on || t.food >= 0 || t.stuck > 0 || f.def.cls === 'drop' || f.def.id === 'pearl') return false;
    f.hp += 1;
    s.seat(f, t);
    return true;
  },
  slam(_st, s, q: Slam) {
    // whatever still sits in a gap gets worked on, even if a tooth has come back next to it
    for (const t of s.teeth) {
      if (t.alive || t.food < 0 || t.stuck > 0 || !(q.mask & (1 << t.i))) continue;
      const f = s.foods[t.food];
      if (f.def.fuse) {
        s.boom(f);
        continue;
      }
      f.hp -= s.mods.chew;
      s.barChews++;
      s.stats.chews++;
      if (f.hp <= 0) s.crush(f, t, 3 * q.bonus);
      else s.emit('chew', t.x, t.y, f.hp, t.i, f.def.id);
    }
  },
});

// ---------------------------------------------------------------- S30: eight flavours
plug('S30', () => ({ seen: new Set<FlavourId>(), on: false }), {
  flavour(st, s, id) {
    if (!st.on) {
      st.seen.add(id);
      if (st.seen.size < 8) return;
      st.on = true;
      s.recompute();
      fx(s, 'disco', 0, 0, 4);
      caption(s, 'SUPERTASTER');
      found(s, 'S30');
    }
    for (const f of s.active) f.left = 1e6;
  },
  mods(st, _s, m) {
    // forever is a long time to be on fire
    if (st.on) m.heat *= 0.3;
  },
});

// ---------------------------------------------------------------- S31: on the dot
const WIDE = (q: Slam): boolean => q.kind !== 3 || (q.mask & 0x8001) !== 0;
plug('S31', () => ({ last: -9 }), {
  slam(st, s, q) {
    if (WIDE(q)) st.last = s.time;
  },
  ring(st, s, byPlayer) {
    if (!byPlayer) return;
    let near = s.time - st.last;
    for (const q of s.slams) if (q.on && WIDE(q)) near = Math.min(near, ((q.beat - s.beat) * 60) / s.bpm);
    if (near > 0.12) return;
    s.tips++;
    caption(s, 'PERFECT');
    fx(s, 'stars', 0, -250, 1);
    found(s, 'S31');
  },
});
