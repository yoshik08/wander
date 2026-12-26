/** What can be spelled, and what happens when it is. S20. */
import type { Rng } from '../rng.ts';
import type { Sim } from '../sim.ts';
import { barSeconds, bonus, clearThroat, face, fx, healAll, hush, rain, seatAll } from './kit.ts';
import { adoptBee } from './visitors.ts';

export const WORDS: Record<string, (s: Sim, r: Rng) => void> = {
  NO: (s) => {
    hush(s, s.beat + 4);
    face(s, 'stare', barSeconds(s));
  },
  HI: (s, r) => {
    rain(s, r, 12);
    face(s, 'talk', 1.5);
  },
  EAT: (s) => {
    seatAll(s);
    fx(s, 'stars', 0, -40, 0.6);
  },
  TEA: (s) => {
    healAll(s);
    clearThroat(s);
    fx(s, 'hearts', 0, 60, 0.8);
  },
  HOT: (s) => s.addFlavour('hot'),
  ICE: (s) => s.addFlavour('cold'),
  BEE: (s) => {
    adoptBee(s, 0, -140);
    s.serve('honey');
  },
  TIP: (s) => {
    s.tips++;
    fx(s, 'stars', 0, -100, 0.8);
  },
  HAM: (s) => {
    for (const x of [-40, 0, 40]) s.serve('sausage', x);
  },
  GOLD: (s) => {
    s.gildTooth();
    fx(s, 'sparkle', 0, -40, 1);
  },
  RAIN: (s, r) => rain(s, r, 36),
};
export const WORD_LIST = Object.keys(WORDS);

/** The longest run of neighbouring teeth he still has. */
export function longestRun(s: Sim): number {
  let best = 0;
  let n = 0;
  for (const t of s.teeth) {
    n = t.alive ? n + 1 : 0;
    if (n > best) best = n;
  }
  return best;
}
/** Two words worth of letters, never longer than his teeth can hold. */
export function wordsFor(s: Sim, r: Rng): string[] {
  const room = longestRun(s);
  const pool = WORD_LIST.filter((w) => w.length <= Math.max(2, room) && (room < 3 || w.length > 2));
  const a = r.int(pool.length);
  let b = r.int(pool.length - 1);
  if (b >= a) b++;
  return [pool[a], pool[b]];
}
export function sayWord(s: Sim, r: Rng, w: string, x: number, y: number): void {
  bonus(s, x, y, 120 * w.length * s.mult);
  WORDS[w](s, r);
}
