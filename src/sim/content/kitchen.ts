/** Things that are served, or found in what is served. S15 S16 S18 S19 S20 (the course) S22. */
import { FOODS } from '../foods.ts';
import { FIRST_COURSE, FLAVOUR_IDS } from '../rules.ts';
import type { Rng } from '../rng.ts';
import type { Sim } from '../sim.ts';
import { barSeconds, caption, clearThroat, eating, face, found, fx, healAll, plug, rain } from './kit.ts';
import { lostTooth } from './visitors.ts';
import { wordsFor } from './words.ts';

// ---------------------------------------------------------------- S18: nobody will notice
plug('S18', (s) => {
  const h = s.opts.hour ?? 12;
  const on = h >= 0 && h < 5;
  if (on) s.courseDef = { ...FIRST_COURSE, id: 'midnight', name: 'COLD PIZZA', food: ['pizza'] };
  return { on, n: 0 };
}, {
  bar(st, s) {
    if (st.on && s.course === 1 && s.phase === 'course') fx(s, 'fridge', 0, -240, barSeconds(s) + 0.2);
  },
  crush(st, s, f) {
    if (f.def.id !== 'pizza' || !st.on || ++st.n !== 5) return;
    face(s, 'stare', 1.5);
    found(s, 'S18');
  },
});

// ---------------------------------------------------------------- S15: written by Kevin
const FORTUNES: readonly { say: string; come(s: Sim, r: Rng): void }[] = [
  { say: 'CRUMBS COMING', come: (s, r) => rain(s, r, 16) },
  { say: 'A VISITOR', come: (s) => void s.serve('wasp') },
  { say: 'GOOD HEALTH', come: (s) => { healAll(s); clearThroat(s); fx(s, 'hearts', 0, 60, 0.8); } },
  { say: 'RICHES', come: (s) => { for (const x of [-86, 0, 86]) s.addProp('golden', x, x ? 40 : -20, 13, 3); } },
  { say: 'A CHANGE', come: (s, r) => void s.spawnFood('drop', 0, -90, 0, 0, 'free', r.pick(FLAVOUR_IDS)) },
  { say: 'YOU WILL TRIP', come: (s) => { s.tips++; fx(s, 'stars', 0, -40, 0.8); caption(s, 'A TIP. A TIP!'); } },
];
plug('S15', (_s, r) => ({ r, course: 0, due: 0, what: 0 }), {
  serve(st, s) {
    if (s.phase !== 'course' || st.course === s.course || s.barInCourse < 2) return false;
    if (!s.courseDef.food.includes('cake') && !s.courseDef.food.includes('biscuit')) return false;
    if (!st.r.chance(0.035)) return false;
    st.course = s.course;
    return !!s.serve('cookie');
  },
  crush(st, s, f, t) {
    if (f.def.id !== 'cookie') return;
    st.what = st.r.int(FORTUNES.length);
    st.due = s.bar + 1;
    s.addProp('slip', t.x - t.nx * 30, t.y - t.ny * 30, 0, 2, FORTUNES[st.what].say);
    caption(s, FORTUNES[st.what].say);
  },
  bar(st, s) {
    if (!st.due || s.bar < st.due) return;
    st.due = 0;
    if (!eating(s)) return;
    FORTUNES[st.what].come(s, st.r);
    found(s, 'S15');
  },
  prop: (_st, _s, p) => p.kind === 'slip',
  burp(st, s) {
    if (!st.due) return;
    // no time left for anything else to come true
    st.due = 0;
    FORTUNES[2].come(s, st.r);
    found(s, 'S15');
  },
});

// ---------------------------------------------------------------- S16: what the oyster was working on
plug('S16', (_s, r) => ({ r, tooth: -1 }), {
  crush(st, s, f, t) {
    if (f.def.id !== 'oyster' || !st.r.chance(0.25)) return;
    s.spawnFood('pearl', t.x - t.nx * 26, t.y - t.ny * 26, -t.nx * 70, -t.ny * 70 - 40);
    fx(s, 'sparkle', t.x, t.y, 0.6);
  },
  gap(st, s, f, t) {
    if (f.def.id !== 'pearl' || (s.mods.frontGone && (t.i === 7 || t.i === 8))) return false;
    s.kill(f);
    s.restoreTooth(t.i);
    t.gold = true;
    // for the renderer: this one is not gold, it is a pearl
    st.tooth = t.i;
    fx(s, 'sparkle', t.x, t.y, 1.5);
    found(s, 'S16');
    return true;
  },
});

// ---------------------------------------------------------------- S19: this month only
const SEASON: Record<number, [id: string, chance: number]> = { 2: ['heart', 0.03], 4: ['choccyegg', 0.03], 10: ['eyeball', 0.03], 12: ['sprout', 0.03] };
plug('S19', (s, r) => {
  const [id, chance] = SEASON[s.opts.month ?? 0] ?? ['flycube', 0.012];
  return { r, id: s.opts.month ? id : '', chance, course: 0 };
}, {
  serve(st, s) {
    if (!st.id || s.phase !== 'course' || st.course === s.course || s.bar < 6 || !st.r.chance(st.chance)) return false;
    st.course = s.course;
    return !!s.serve(st.id);
  },
  crush(st, s, f, t) {
    if (f.def.id !== st.id) return;
    s.addScore(9 * s.lastPts);
    s.emit('golden', t.x, t.y, Math.round(10 * s.lastPts));
    switch (st.id) {
      case 'heart':
        fx(s, 'hearts', t.x, t.y, 2);
        face(s, 'kiss', 1.5);
        break;
      case 'choccyegg':
        rain(s, st.r, 12);
        caption(s, 'IT WAS HOLLOW');
        break;
      case 'eyeball':
        face(s, 'stare', 3);
        caption(s, 'IT BLINKED');
        break;
      case 'sprout':
        // the inevitable
        for (let i = 0; i < s.foodHi; i++) if (s.foods[i].alive && s.foods[i].state === 'free') s.foods[i].vy -= 320;
        s.emit('breath', 0, 172);
        caption(s, 'PARDON ME');
        break;
      default:
        face(s, 'shock', 1.2);
        caption(s, 'WAITER!');
    }
    found(s, 'S19');
  },
});

// ---------------------------------------------------------------- S20: a course made of letters (the words are in table.ts)
plug('S20', (s, r) => ({ r, course: 1, done: false, bag: [] as string[], words: [] as string[], on: false, may: (s.opts.runs ?? 0) >= 5 }), {
  step(st, s) {
    if (st.course === s.course) return;
    st.course = s.course;
    st.on = false;
    if (!st.may || st.done || !st.r.chance(0.2)) return;
    st.done = true;
    st.on = true;
    st.words = wordsFor(s, st.r);
    st.bag = [];
    s.courseDef = { ...s.courseDef, id: 'soup', name: 'ALPHABET SOUP', food: [...new Set(st.words.join(''))].map((l) => 'letter:' + l), hazard: [] };
    s.emit('course', 0, 0, s.course, 0, s.courseDef.name);
  },
  serve(st, s) {
    if (!st.on || s.phase !== 'course' || !st.r.chance(0.85)) return false;
    if (!st.bag.length) {
      // deal whole words, shuffled, so that there is always something to spell
      const w = st.r.pick(st.words).split('');
      while (w.length) st.bag.push(w.splice(st.r.int(w.length), 1)[0]);
    }
    return !!s.serve('letter:' + st.bag.pop());
  },
});

// ---------------------------------------------------------------- S22: for later
const CHEEK = 6;
plug('S22', () => ({ ids: [] as string[] }), {
  gap(st, s, f, t) {
    // pushed or thrown in, not just drifting past
    if ((f.state !== 'carried' && f.state !== 'flying') || f.def.cls !== 'food' || st.ids.length >= CHEEK || !lostTooth(s, t.i)) return false;
    if (!s.teeth.some((x) => x.alive)) return false;
    st.ids.push(f.def.id);
    s.emit('seat', t.x, t.y, t.i, 0, f.def.id);
    s.kill(f);
    if (st.ids.length !== 4) return true;
    caption(s, 'HAMSTER');
    found(s, 'S22');
    return true;
  },
  burp(st, s) {
    let pts = 0;
    for (const id of st.ids) pts += FOODS[id].pts;
    if (!st.ids.length) return;
    pts *= 3 * s.mult * s.mods.score;
    s.addScore(pts);
    s.emit('golden', 0, 40, Math.round(pts));
    st.ids.length = 0;
  },
});
