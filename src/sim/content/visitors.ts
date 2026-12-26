/** Everybody else who turns up. S05 S06 S07 S08 S09 S10 S14 S24. */
import { HABITS } from '../rules.ts';
import type { Rng } from '../rng.ts';
import { SECRETS } from '../secrets.ts';
import type { Sim } from '../sim.ts';
import type { Prop } from '../types.ts';
import { bonus, caption, face, flyTo, found, fx, GONE, healAll, plug } from './kit.ts';
import { HINTS } from './names.ts';

/** A tooth that went missing during this run, or -1. Gaps he was born with, or chose, do not count. */
export function lostTooth(s: Sim, i: number): boolean {
  return !s.teeth[i].alive && !s.host.gone.includes(i) && !(s.mods.frontGone && (i === 7 || i === 8));
}

// ---------------------------------------------------------------- S05: a tooth posted through the lips
plug('S05', (_s, r) => ({ r, owed: 0, came: false, last: -1, p: null as Prop | null, tooth: -1, at: 0 }), {
  toothLost(st, _s, t) {
    st.last = t.i;
  },
  spit(st, _s, f) {
    // one visit a run: gold that comes back every course runs away with the score
    if (f.def.id === 'tooth' && f.data !== GONE && !st.came) st.owed++;
  },
  calm(st, s) {
    if (!st.owed) return;
    st.owed = 0;
    let i = st.last >= 0 && lostTooth(s, st.last) ? st.last : -1;
    if (i < 0) for (let k = 0; k < 16 && i < 0; k++) if (lostTooth(s, k)) i = k;
    // he may have grown it back himself: then she gilds what she finds
    if (i < 0) for (let k = 0; k < 16 && i < 0; k++) if (s.teeth[k].alive && !s.teeth[k].gold) i = k;
    if (i < 0) return;
    const t = s.teeth[i];
    const p = s.addProp('fairy', t.nx < 0 ? 175 : -175, -300, 0, 6);
    if (!p) return;
    st.came = true;
    st.p = p;
    st.tooth = i;
    st.at = s.time + 1.3;
    flyTo(p, t.x - t.nx * 34, t.y - t.ny * 34, 1.3);
  },
  step(st, s) {
    if (!st.p) return;
    // if the valley is cut short she still finishes the job
    if (st.tooth >= 0 && (s.time >= st.at || s.phase !== 'calm')) {
      const t = s.teeth[st.tooth];
      st.tooth = -1;
      s.restoreTooth(t.i);
      t.gold = true;
      fx(s, 'sparkle', t.x, t.y, 1.2);
      flyTo(st.p, st.p.x * 1.4, -420, 1.2);
      found(s, 'S05');
    } else if (st.tooth < 0 && st.p.y < -380) {
      if (st.p.alive) s.removeProp(st.p);
      st.p = null;
    }
  },
});

// ---------------------------------------------------------------- S06: what happens when you swallow the stone
const FRUIT: readonly (readonly [number, number])[] = [[78, 118], [-78, 112], [96, 78], [-96, 62], [60, 142], [-88, 26]];
function pick(s: Sim, stage: number): void {
  for (const p of s.props) if (p.alive && p.kind === 'orchardcherry') s.removeProp(p);
  const n = stage * 2;
  // s 'gold' = the golden fruit of a full-grown tree
  for (let i = 0; i < n; i++) s.addProp('orchardcherry', FRUIT[i][0], FRUIT[i][1], 11, Infinity, stage === 3 ? 'gold' : '', stage);
}
plug('S06', (s) => {
  const c = s.opts.carry ?? {};
  const stage = Math.max(0, Math.min(3, Number(c.orchard) || 0));
  if (stage) s.carryOut.orchard = stage < 3 ? stage + 1 : 0;
  return { stage, up: false, course: 0 };
}, {
  swallow(_st, s, f) {
    // a tree that is already growing does not care about another stone
    if (f.def.id === 'stone' && !(Number(s.carryOut.orchard) > 0)) {
      s.carryOut.orchard = 1;
      fx(s, 'stars', 0, 160, 0.6);
    }
    return false;
  },
  bar(st, s) {
    if (!st.stage || s.phase !== 'course') return;
    if (!st.up) {
      st.up = true;
      s.addProp('branch' + st.stage, 52, 138, 0, Infinity);
      if (st.stage > 1) s.addProp('branch' + st.stage, -52, 138, 0, Infinity, 'flip');
    }
    if (st.course === s.course) return;
    st.course = s.course;
    pick(s, st.stage);
  },
  prop(st, s, p) {
    if (p.kind.startsWith('branch')) return true;
    if (p.kind !== 'orchardcherry') return false;
    bonus(s, p.x, p.y, (st.stage === 3 ? 150 : 40) * s.mult);
    s.removeProp(p);
    found(s, 'S06');
    return true;
  },
});

// ---------------------------------------------------------------- S07: four down
plug('S07', (s) => ({ lost: 0, need: Math.max(1, Math.min(4, Math.floor((16 - s.host.gone.length) / 2))), owed: false, p: null as Prop | null, course: 0 }), {
  toothLost(st) {
    if (++st.lost === st.need) st.owed = true;
  },
  bar(st, s) {
    if (st.p && !st.p.alive) st.p = null;
    if (!st.owed || s.phase !== 'course' || s.findProp('bell')) return;
    st.owed = false;
    st.p = s.addProp('mirror', 0, -330, 19, 6);
    if (st.p) flyTo(st.p, 0, -222, 1);
    caption(s, 'CHECK-UP');
  },
  step(st) {
    const p = st.p;
    if (p && p.alive && p.vy > 0 && p.y >= -222) {
      p.y = -222;
      p.vx = p.vy = 0;
    }
  },
  prop(st, s, p) {
    if (p.kind === 'bill') return true;
    if (p.kind !== 'mirror') return false;
    for (const t of s.teeth) {
      if (!lostTooth(s, t.i)) continue;
      s.restoreTooth(t.i);
      fx(s, 'sparkle', t.x, t.y, 0.6);
    }
    const fee = Math.round(s.score * 0.25);
    s.addScore(-fee);
    s.removeProp(p);
    const b = s.addProp('bill', 0, -170, 0, 2, String(fee));
    if (b) flyTo(b, 0, -20, 3);
    caption(s, 'THAT WILL BE');
    found(s, 'S07');
    return true;
  },
});

// ---------------------------------------------------------------- S08: under the table
plug('S08', () => ({ out: 0, treats: 0, p: null as Prop | null, caught: 0 }), {
  spit(st, s, f) {
    if (f.def.cls !== 'food' || f.data === GONE) return;
    if (st.p) {
      // gone, and not coming back
      st.treats++;
      bonus(s, f.x * 0.5, -230, 15 * s.mult);
      fx(s, 'hearts', 0, -270, 0.5);
      if (st.treats === 3) {
        st.p.bars = Infinity;
        st.p.data = 1;
        caption(s, 'HE STAYS');
      }
      return true;
    }
    st.out++;
  },
  bar(st, s) {
    if (st.p || st.out < 4 || s.phase !== 'course') return;
    st.out = 0;
    st.p = s.addProp('dognose', 0, -340, 0, Infinity);
    if (!st.p) return;
    flyTo(st.p, 0, -292, 0.5);
    caption(s, 'SNIFF');
    found(s, 'S08');
  },
  step(st) {
    const p = st.p;
    if (p && p.vy > 0 && p.y >= -292) p.vy = 0;
  },
  swallow(st, s, f) {
    if (!st.p || st.treats < 3 || st.caught === s.course || f.def.safe || f.def.inside) return false;
    st.caught = s.course;
    s.kill(f);
    s.addProp('dogtongue', 0, 128, 0, 1);
    fx(s, 'hearts', 0, 120, 0.7);
    caption(s, 'GOOD BOY');
    return true;
  },
  burp(st, s) {
    if (!st.p || st.treats >= 3) return;
    s.removeProp(st.p);
    st.p = null;
    st.treats = 0;
  },
});

// ---------------------------------------------------------------- S09: held just long enough
plug('S09', () => ({}), {
  spit(_st, s, f) {
    if (!f.def.fuse || !f.fuseAt || f.data === GONE || f.fuseAt - s.beat > 1.5) return;
    s.emit('boom', f.x, f.y, 1);
    face(s, 'soot', 6);
    bonus(s, 0, -200, 500 * s.mult);
    caption(s, 'EYEBROWS');
    found(s, 'S09');
  },
});

// ---------------------------------------------------------------- S10: the management
plug('S10', () => ({ n: 0, uid: 0, due: 0 }), {
  crush(st, s, f, t) {
    if (f.def.id === 'wasp' && ++st.n === 3) st.due = s.bar + 2;
    if (f.def.id !== 'queen') return;
    st.uid = 0;
    st.n = 0;
    healAll(s);
    fx(s, 'hearts', t.x, t.y, 1);
    caption(s, 'ROYAL JELLY');
    found(s, 'S10');
  },
  bar(st, s) {
    if (!st.due || s.bar < st.due || s.phase !== 'course') return;
    st.due = 0;
    const f = s.serve('queen', 0);
    if (!f) return;
    st.uid = f.uid;
    face(s, 'sweat', 2);
    caption(s, 'HER MAJESTY');
  },
  burp(st) {
    // she left in the commotion: one more of her people will bring her back
    if (st.uid) st.n = 2;
    st.uid = 0;
  },
});

// ---------------------------------------------------------------- S14: late, sore, clever
function hintFor(s: Sim, r: Rng): string {
  const open = SECRETS.filter((x) => !s.opts.known?.has(x.id) && !(s.odd.found as Set<string> | undefined)?.has(x.id) && HINTS[x.id]);
  return open.length ? HINTS[r.pick(open).id] : 'FLOSS';
}
plug('S14', (_s, r) => ({ r, done: false, n: 0, p: null as Prop | null, say: 0 }), {
  bar(st, s) {
    if (st.say && s.bar >= st.say) {
      st.say = 0;
      caption(s, hintFor(s, st.r));
    }
    if (st.done || st.p || s.course < 4 || s.phase !== 'course' || s.barInCourse < 2) return;
    const side = st.r.sign();
    st.p = s.addProp('wisdom', side * 64, 132, 15, Infinity);
    if (st.p) face(s, 'sweat', 2);
  },
  step(st, s) {
    const p = st.p;
    if (!p) return;
    for (let c = 0; c < s.carried.length; c++) {
      const f = s.foods[s.carried[c]];
      const dx = f.x - p.x;
      const dy = f.y - p.y;
      const reach = p.r + f.def.r + 3;
      if (f.def.cls === 'hazard' || dx * dx + dy * dy > reach * reach) continue;
      s.kill(f);
      s.appetite++;
      st.n++;
      p.data = st.n;
      s.emit('chew', p.x, p.y, 3 - st.n, 15, f.def.id);
      bonus(s, p.x, p.y - 20, 30 * s.mult);
      break;
    }
    if (st.n < 3) return;
    st.done = true;
    st.p = null;
    fx(s, 'stars', p.x, p.y, 1);
    s.removeProp(p);
    const pool = HABITS.filter((h) => h.id !== 'lisp' && !s.habits.includes(h.id));
    if (pool.length) s.takeHabit(st.r.pick(pool).id);
    else bonus(s, p.x, p.y, 500 * s.mult);
    st.say = s.bar + 1;
    found(s, 'S14');
  },
  prop(_st, _s, p) {
    return p.kind === 'wisdom';
  },
});

// ---------------------------------------------------------------- S24: a wasp nobody was rude to
interface Bee { r: Rng; uid: number; bars: number; p: Prop | null; course: number }
export function adoptBee(s: Sim, x: number, y: number): void {
  const st = s.odd.S24 as Bee;
  if (st.p) return;
  st.p = s.addProp('bee', x, y, 0, Infinity);
  st.course = s.course;
  fx(s, 'hearts', x, y, 1);
}
plug<Bee>('S24', (_s, r) => ({ r, uid: 0, bars: 0, p: null, course: 0 }), {
  hurt(st, _s, cause) {
    if (cause === 'sting') st.bars = 0;
  },
  lick(st, _s, f) {
    // once it is stuck to you, everything you can do next is rude
    if (f.uid === st.uid) st.bars = 0;
  },
  bar(st, s) {
    if (st.p) {
      if (s.phase === 'course' && st.course !== s.course) {
        st.course = s.course;
        s.spawnFood('honey', st.p.x, st.p.y, 0, 30);
        fx(s, 'hearts', st.p.x, st.p.y, 0.5);
      }
      return;
    }
    let mine = -1;
    let other = -1;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.def.id !== 'wasp') continue;
      if (f.uid === st.uid) mine = i;
      else if (other < 0) other = i;
    }
    if (mine < 0) {
      st.uid = other >= 0 ? s.foods[other].uid : 0;
      st.bars = 0;
      return;
    }
    if (++st.bars < 10) return;
    const f = s.foods[mine];
    const { x, y } = f;
    s.kill(f);
    st.uid = 0;
    adoptBee(s, x, y);
    caption(s, 'FRIEND');
    found(s, 'S24');
  },
  step(st, s, dt) {
    const p = st.p;
    if (!p) return;
    // a lazy figure of eight above the action
    const a = s.time * 0.9;
    p.vx += ((Math.sin(a) * 84 - p.x) * 5 - p.vx * 3) * dt;
    p.vy += ((-96 + Math.sin(a * 2) * 34 - p.y) * 5 - p.vy * 3) * dt;
  },
  prop(_st, _s, p) {
    return p.kind === 'bee';
  },
});
