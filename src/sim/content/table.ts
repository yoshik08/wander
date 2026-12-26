/** What was on the teeth when the jaw shut. S20 (words) S23 S32 and P01 to P08. */
import type { Rng } from '../rng.ts';
import type { Sim } from '../sim.ts';
import { bonus, caption, face, found, fx, plug, rain } from './kit.ts';
import { longestRun, sayWord, WORD_LIST } from './words.ts';

interface Pairing { id: string; food: string[]; stamp: string }
const PAIRINGS: Pairing[] = [
  { id: 'P01', food: ['sausage', 'egg', 'tomato'], stamp: 'FULL ENGLISH' },
  { id: 'P02', food: ['prawn', 'steak'], stamp: 'SURF & TURF' },
  { id: 'P03', food: ['sausage', 'potato'], stamp: 'BANGERS & MASH' },
  { id: 'P04', food: ['cherry', 'cake'], stamp: 'BLACK FOREST' },
  { id: 'P05', food: ['cheese', 'biscuit'], stamp: 'AFTER DINNER' },
  { id: 'P06', food: ['steak', 'carrot', 'broccoli'], stamp: 'TWO VEG' },
  { id: 'P07', food: ['milk', 'biscuit'], stamp: 'BEDTIME' },
  { id: 'P08', food: ['cheese', 'toast', 'grape'], stamp: 'PLOUGHMAN’S' },
];

interface Table {
  r: Rng;
  group: number;
  /** what each tooth has bitten during this slam (a roll is one slam) */
  ids: string[];
  finished: number;
  paid: number;
  loaded: number;
  /** already celebrated for this slam */
  spelled: boolean;
  jackpot: boolean;
  house: number;
  /** bar until which a pairing stays quiet, so that a three-chew steak pays once */
  quiet: number[];
}
function open(st: Table, s: Sim): void {
  if (st.group === s.group) return;
  st.group = s.group;
  st.ids.fill('');
  st.finished = 0;
  st.paid = 0;
  st.loaded = 0;
  st.spelled = st.jackpot = false;
}

function spell(st: Table, s: Sim): void {
  for (const w of WORD_LIST) {
    for (let i = 0; i + w.length <= 16; i++) {
      let k = 0;
      while (k < w.length && st.ids[i + k].length === 8 && st.ids[i + k].charCodeAt(7) === w.charCodeAt(k)) k++;
      if (k < w.length) continue;
      st.spelled = true;
      const mid = s.teeth[i + (w.length >> 1)];
      for (k = 0; k < w.length; k++) {
        const t = s.teeth[i + k];
        // the word is said: no need to keep chewing on it
        if (t.food >= 0) s.crush(s.foods[t.food], t);
      }
      caption(s, w);
      sayWord(s, st.r, w, mid.x - mid.nx * 30, mid.y - mid.ny * 30);
      found(s, 'S20');
      return;
    }
  }
}
function cherries(st: Table, s: Sim): void {
  // a hen has two teeth and still likes to gamble
  const need = Math.max(2, Math.min(3, longestRun(s)));
  let n = 0;
  for (let i = 0; i < 16; i++) {
    n = st.ids[i] === 'cherry' ? n + 1 : 0;
    if (n < need) continue;
    st.jackpot = true;
    rain(s, st.r, 40);
    fx(s, 'confetti', 0, -150, 2);
    caption(s, 'JACKPOT');
    found(s, 'S32');
    return;
  }
}

plug<Table>('table', (_s, r) => ({
  r, group: -1, ids: new Array<string>(16).fill(''), finished: 0, paid: 0, loaded: 0, spelled: false, jackpot: false, house: 0, quiet: PAIRINGS.map(() => 0),
}), {
  crush(st, s, f, t) {
    open(st, s);
    st.ids[t.i] = f.def.id;
    st.finished++;
    st.paid += s.lastPts;
  },
  slam(st, s, q, loaded) {
    // gums count too: they finish food without the sim calling any tooth loaded
    if (!loaded && (st.group !== s.group || !st.finished)) return;
    open(st, s);
    st.loaded += loaded;
    for (const t of s.teeth) if (t.food >= 0 && t.alive && t.stuck <= 0 && q.mask & (1 << t.i)) st.ids[t.i] = s.foods[t.food].def.id;
    if (!st.spelled) spell(st, s);
    if (!st.jackpot) cherries(st, s);
    if (st.loaded >= 8 && s.bar >= st.house) {
      st.house = s.bar + 4;
      bonus(s, 0, -40, 1000 * s.mult);
      fx(s, 'chord', 0, -60, 1);
      caption(s, 'FULL HOUSE');
      found(s, 'S23');
    }
    if (!st.finished) return;
    for (let k = 0; k < PAIRINGS.length; k++) {
      const p = PAIRINGS[k];
      if (s.bar < st.quiet[k]) continue;
      let all = true;
      for (const id of p.food) if (!st.ids.includes(id)) all = false;
      if (!all) continue;
      st.quiet[k] = s.bar + 4;
      bonus(s, 0, -80, 2 * st.paid);
      caption(s, p.stamp);
      if (p.id === 'P07') face(s, 'yawn', 1.2);
      found(s, p.id);
      break;
    }
  },
});

// ---------------------------------------------------------------- half of a pairing invites the other half
const GUEST: Record<string, string> = { sausage: 'egg', prawn: 'steak', steak: 'prawn', cheese: 'biscuit', biscuit: 'cheese' };
plug('guest', (_s, r) => ({ r }), {
  serve(st, s) {
    if (s.phase !== 'course' || s.course < 2 || !st.r.chance(0.045)) return false;
    for (const id of s.courseDef.food) {
      const g = GUEST[id];
      if (g && !s.courseDef.food.includes(g)) return !!s.serve(g);
    }
    return false;
  },
});
