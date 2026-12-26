/** Two flavours at once. R01 to R14. */
import type { FlavourId } from '../foods.ts';
import type { Rng } from '../rng.ts';
import type { Sim } from '../sim.ts';
import type { Prop } from '../types.ts';
import { TOOTH_D } from '../ring.ts';
import { blast, bonus, caption, chewAgain, clearThroat, eating, face, found, fx, GONE, healAll, plug, seatAll } from './kit.ts';

const PAIRS: readonly (readonly [id: string, a: FlavourId, b: FlavourId])[] = [
  ['R01', 'fizz', 'mint'], ['R02', 'hot', 'cold'], ['R03', 'hot', 'numb'], ['R04', 'sour', 'sweet'], ['R05', 'booze', 'bitter'],
  ['R06', 'funk', 'booze'], ['R07', 'gum', 'fizz'], ['R08', 'garlic', 'mint'], ['R09', 'metal', 'cold'], ['R10', 'metal', 'hot'],
  ['R11', 'sweet', 'bitter'], ['R12', 'sour', 'fizz'], ['R13', 'garlic', 'hot'], ['R14', 'funk', 'garlic'],
];
function pairOf(s: Sim): string {
  for (const [id, a, b] of PAIRS) if (s.hasFlavour(a) && s.hasFlavour(b)) return id;
  return '';
}

interface Cook {
  r: Rng;
  /** the pair that is active right now */
  on: string;
  /** R01: crumbs still to come down */
  foam: number;
  foamT: number;
  /** R03: bar until which a flick is a flame */
  flame: number;
  /** R06 */
  sheep: number;
  counted: number;
  /** beat until which there may be some in the air */
  flock: number;
  /** R07, R12: beat at which they are over */
  bubble: number;
  storm: number;
  stormT: number;
  /** R09: where the tongue is stuck */
  stuck: boolean;
  sx: number;
  sy: number;
  free: number;
  /** R13: uid of the thing itself */
  kebab: number;
  beat: number;
  group: number;
}

function outcasts(s: Sim): void {
  for (let i = 0; i < s.foodHi; i++) {
    const f = s.foods[i];
    if (!f.alive || f.def.cls !== 'hazard') continue;
    const { x, y } = f;
    s.emit('spit', x * 0.6, y > 40 ? 172 : -215, Math.round(15 * s.mult), 0, f.def.id);
    s.addScore(15 * s.mult);
    s.kill(f);
  }
}
function fire(st: Cook, s: Sim): void {
  switch (st.on) {
    case 'R01':
      clearThroat(s);
      for (let i = 0; i < s.foodHi; i++) {
        const f = s.foods[i];
        if (f.alive && (f.state === 'free' || f.state === 'carried' || f.state === 'flying') && f.def.cls !== 'crumb') blast(s, f);
      }
      fx(s, 'foam', 0, 150, 1.6);
      st.foam = 24;
      st.foamT = 0.9;
      break;
    case 'R02':
      s.group = st.group--;
      s.groupCount = s.mods.mouthful;
      for (const t of s.teeth) if (t.food >= 0) s.crush(s.foods[t.food], t, 3);
      fx(s, 'stars', 0, -60, 1);
      face(s, 'freeze', 1);
      break;
    case 'R03':
      st.flame = s.bar + 8;
      face(s, 'sweat', 3);
      break;
    case 'R06':
      st.sheep = 12;
      st.counted = 0;
      st.beat = Math.floor(s.beat);
      st.flock = s.beat + 18;
      face(s, 'sleep', 3);
      break;
    case 'R07':
      st.bubble = s.beat + 8;
      fx(s, 'bubble', s.tongue.x, s.tongue.y, (8 * 60) / s.bpm);
      break;
    case 'R08':
      s.endFlavour('garlic');
      s.endFlavour('mint');
      healAll(s);
      fx(s, 'sparkle', 0, 60, 1.5);
      st.on = '';
      break;
    case 'R09':
      face(s, 'freeze', 2);
      break;
    case 'R12':
      st.storm = s.beat + 8;
      fx(s, 'rain', 0, 0, (8 * 60) / s.bpm);
      break;
    case 'R13': {
      const f = s.serve('kebab', 0);
      if (f) {
        st.kebab = f.uid;
        f.vy = 170;
        s.recompute();
      }
      break;
    }
    case 'R14':
      outcasts(s);
      face(s, 'dizzy', 2);
      break;
  }
}
/** Stop everything that runs on a timer. */
function calmDown(st: Cook): void {
  st.foam = 0;
  st.flame = 0;
  st.sheep = 0;
  st.bubble = 0;
  st.storm = 0;
  st.stuck = false;
}
function touching(s: Sim): boolean {
  const g = s.tongue;
  for (const t of s.teeth) {
    if (!t.alive) continue;
    const dx = g.x - t.x;
    const dy = g.y - t.y;
    if (Math.abs(-dx * t.ny + dy * t.nx) < t.w * s.ring && Math.abs(dx * t.nx + dy * t.ny) < TOOTH_D + 1) return true;
  }
  return false;
}

plug<Cook>('recipes', (_s, r) => ({
  r, on: '', foam: 0, foamT: 0, flame: 0, sheep: 0, counted: 0, flock: 0, bubble: 0, storm: 0, stormT: 0, stuck: false, sx: 0, sy: 0, free: 0, kebab: 0, beat: 0,
  group: -5000,
}), {
  flavour(st, s) {
    const p = pairOf(s);
    if (p === st.on) return;
    st.on = p;
    if (!p) return;
    s.recompute();
    s.stats.recipes++;
    s.emit('recipe', 0, 172, 0, 0, p);
    found(s, p);
    fire(st, s);
  },
  mods(st, _s, m) {
    switch (st.on) {
      case 'R04': m.score *= 2; break;
      case 'R05': m.grav *= 0.45; break;
      case 'R09': m.score *= 3; break;
      // for this one he makes an exception: it lets itself be held
      case 'R13': if (st.kebab) m.repel = 0; break;
    }
  },
  /** whatever an eruption threw out is not coming back for more */
  spit: (_st, _s, f) => f.data === GONE,
  act(st, s, dx, dy) {
    if (st.stuck) {
      st.stuck = false;
      st.free = 0.4;
    }
    if (s.bar >= st.flame || !eating(s)) return;
    const g = s.tongue;
    s.emit('odd', g.x, g.y, 0.4, Math.atan2(dy, dx), 'fx:fire');
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.def.cls === 'crumb' || f.def.cls === 'drop' || f.state === 'enter') continue;
      const x = f.x - g.x;
      const y = f.y - g.y;
      const along = x * dx + y * dy;
      if (along < -10 || along > 270 || Math.abs(-x * dy + y * dx) > 24 + along * 0.12 + f.def.r * 0.5) continue;
      if (f.def.fuse) {
        s.boom(f);
        if (s.phase === 'dead') return;
      } else if (f.def.id === 'wasp') {
        bonus(s, f.x, f.y, 40 * s.mult);
        s.kill(f);
      } else if (f.hp > 1) {
        f.hp = 1;
        s.emit('chew', f.x, f.y, 1, -1, f.def.id);
      }
    }
  },
  slam(st, s, q, loaded) {
    // a roll arcs once at each end, not sixteen times
    if (st.on !== 'R10' || !loaded || (q.kind === 3 && !(q.mask & 0x8001))) return;
    let px = 0;
    let py = 172;
    let n = 0;
    for (const t of s.teeth) {
      if (!t.alive || t.food < 0 || t.stuck > 0) continue;
      s.emit('zap', t.x, t.y, px, py);
      px = t.x;
      py = t.y;
      chewAgain(s, t, q.bonus);
      n++;
      if (s.phase === 'dead') return;
    }
    if (n) fx(s, 'stars', px, py, 0.4);
  },
  bar(st, s) {
    if (st.on === 'R11') for (const f of s.active) f.left = Math.max(f.left, 3);
    if (st.on === 'R14') outcasts(s);
  },
  burp(st, s) {
    calmDown(st);
    if (st.on !== 'R11') return;
    // the balance lasts exactly until he burps
    s.endFlavour('sweet');
    s.endFlavour('bitter');
    st.on = '';
  },
  prop(st, s, p: Prop) {
    if (p.kind !== 'sheep') return false;
    st.counted++;
    bonus(s, p.x, p.y, 12 * st.counted * s.mult);
    if (st.counted === 12) caption(s, 'ALL TWELVE');
    s.removeProp(p);
    return true;
  },
  step(st, s, dt) {
    if (st.on && !pairOf(s)) {
      st.on = '';
      s.recompute();
    }
    if (st.kebab) {
      let there = false;
      for (let i = 0; i < s.foodHi; i++) if (s.foods[i].alive && s.foods[i].uid === st.kebab) there = true;
      if (!there) {
        st.kebab = 0;
        s.recompute();
      }
    }
    if (st.free > 0) st.free -= dt;
    if (st.foam > 0 && (st.foamT -= dt) <= 0) {
      st.foamT = 0.05;
      st.foam--;
      s.spawnFood('crumb', st.r.range(-60, 60), -255, st.r.range(-60, 60), st.r.range(200, 380), 'enter');
    }
    if (st.on === 'R04') s.ringTo = s.mods.ring * (1 + 0.11 * Math.sin((s.beat * Math.PI) / 2));
    if (st.sheep > 0 && Math.floor(s.beat) !== st.beat) {
      st.beat = Math.floor(s.beat);
      st.sheep--;
      const dir = st.beat % 2 ? 1 : -1;
      const p = s.addProp('sheep', -118 * dir, 44, 14, 2, dir > 0 ? '' : 'flip');
      if (p) {
        p.vx = 175 * dir;
        p.vy = -330;
      }
    }
    if (s.beat < st.flock) {
      for (const p of s.props) {
        if (!p.alive || p.kind !== 'sheep') continue;
        p.vy += 490 * dt;
        if (p.y > 120) s.removeProp(p);
      }
    }
    if (st.bubble > 0) bubble(st, s, dt);
    if (st.storm > 0) {
      if (s.beat >= st.storm) st.storm = 0;
      else if ((st.stormT -= dt) <= 0) {
        st.stormT = 0.055;
        const side = Math.floor(s.beat / 2) % 2 ? 1 : -1;
        s.spawnFood('crumb', -92 * side, st.r.range(-130, 70), side * st.r.range(260, 520), st.r.range(-60, 60));
      }
    }
    if (st.on === 'R09') lampPost(st, s);
    else st.stuck = false;
  },
});

function bubble(st: Cook, s: Sim, dt: number): void {
  const g = s.tongue;
  const k = 1 - (st.bubble - s.beat) / 8;
  if (k < 1) {
    const rr = 26 + 74 * k;
    for (let i = 0; i < s.foodHi; i++) {
      const f = s.foods[i];
      if (!f.alive || f.state !== 'free' || f.def.cls === 'hazard') continue;
      const dx = f.x - g.x;
      const dy = f.y - g.y;
      if (dx * dx + dy * dy < rr * rr) f.vy -= 620 * dt;
    }
    return;
  }
  st.bubble = 0;
  if (!eating(s)) return;
  s.emit('boom', g.x, g.y - 20, 0);
  seatAll(s);
  caption(s, 'POP');
}
function lampPost(st: Cook, s: Sim): void {
  const g = s.tongue;
  if (st.stuck) {
    if (g.stun > 0 || !eating(s)) {
      st.stuck = false;
      st.free = 0.6;
      return;
    }
    g.x = st.sx;
    g.y = st.sy;
    g.vx = g.vy = 0;
    return;
  }
  if (st.free > 0 || !eating(s) || g.inv > 0 || !touching(s)) return;
  st.stuck = true;
  st.sx = g.x;
  st.sy = g.y;
  s.emit('odd', g.x, g.y, 0.6, 0, 'fx:sparkle');
}
