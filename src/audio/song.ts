/**
 * The tune: a greasy cha-cha in D minor. 32 bars, A A' B A''. Data only.
 * Pitches are semitones above D3. Positions are sixteenths. The lead keeps off beat one, because beat one belongs to the jaw.
 */

/** vowels the lead sings. w = "wah" */
export type Vowel = 'a' | 'e' | 'i' | 'o' | 'u' | 'm' | 'w';
export type Note = readonly [pos: number, semi: number, len: number, vowel: Vowel];

/** One voice, looked up by position. */
export interface Track {
  semi: Int8Array;
  len: Uint8Array;
  vowel: string;
}
const REST = -99;
export const isRest = (n: number): boolean => n === REST;

function track(bars: number, notes: readonly Note[]): Track {
  const n = bars * 16;
  const semi = new Int8Array(n).fill(REST);
  const len = new Uint8Array(n);
  const v = new Array<string>(n).fill('a');
  for (const [p, s, l, w] of notes) {
    semi[p] = s;
    len[p] = l;
    v[p] = w;
  }
  return { semi, len, vowel: v.join('') };
}
const at = (bar: number, ...n: Note[]): Note[] => n.map(([p, s, l, v]) => [p + bar * 16, s, l, v]);

// ---- A: "D D C# D F D, A G# A" ------------------------------------------------------------------
const A_CALL_1 = at(0, [2, 12, 2, 'w'], [4, 12, 2, 'w'], [6, 11, 2, 'e'], [8, 12, 3, 'w'], [11, 15, 3, 'a'], [14, 12, 2, 'o']);
const A_CALL_2 = at(2, [2, 12, 2, 'w'], [4, 12, 2, 'w'], [6, 10, 2, 'e'], [8, 12, 3, 'w'], [11, 15, 3, 'a'], [14, 12, 2, 'o']);
const A_CALL_3 = at(4, [2, 17, 2, 'w'], [4, 17, 2, 'w'], [6, 16, 2, 'e'], [8, 17, 3, 'w'], [11, 20, 3, 'a'], [14, 17, 2, 'o']);
const A_RUN = at(6, [2, 8, 2, 'o'], [4, 12, 2, 'o'], [6, 15, 2, 'a'], [8, 14, 3, 'w'], [11, 13, 3, 'w'], [14, 11, 2, 'e']);
const A_TAG = at(7, [0, 12, 3, 'a'], [8, 7, 2, 'w'], [10, 11, 2, 'w'], [12, 12, 3, 'w']);

export const LEAD_A = track(8, [
  ...A_CALL_1, ...at(1, [2, 7, 3, 'o'], [6, 6, 2, 'u'], [8, 7, 7, 'w']),
  ...A_CALL_2, ...at(3, [2, 11, 3, 'a'], [6, 8, 2, 'u'], [8, 7, 7, 'w']),
  ...A_CALL_3, ...at(5, [2, 15, 3, 'a'], [6, 14, 2, 'e'], [8, 12, 7, 'w']),
  ...A_RUN, ...A_TAG,
]);
/** the same tune with its shirt undone */
export const LEAD_A2 = track(8, [
  ...A_CALL_1, ...at(1, [2, 7, 2, 'o'], [4, 6, 2, 'u'], [6, 7, 2, 'o'], [8, 10, 3, 'a'], [11, 7, 5, 'w']),
  ...A_CALL_2, ...at(3, [2, 14, 3, 'a'], [6, 13, 2, 'e'], [8, 11, 3, 'o'], [11, 7, 5, 'w']),
  ...A_CALL_3, ...at(5, [2, 19, 3, 'i'], [6, 17, 2, 'e'], [8, 15, 3, 'a'], [11, 12, 5, 'w']),
  ...A_RUN, ...at(7, [0, 12, 3, 'a'], [6, 12, 1, 'i'], [7, 14, 1, 'i'], [8, 15, 2, 'w'], [10, 11, 2, 'w'], [12, 12, 3, 'w']),
]);

// ---- B: the exotica bit, whistled ---------------------------------------------------------------
export const LEAD_B = track(8, [
  ...at(0, [2, 10, 4, 'u'], [6, 12, 2, 'u'], [8, 15, 7, 'o']),
  ...at(1, [2, 14, 4, 'o'], [6, 12, 2, 'u'], [8, 10, 7, 'o']),
  ...at(2, [2, 10, 4, 'u'], [6, 12, 2, 'u'], [8, 15, 4, 'o'], [12, 19, 4, 'a']),
  ...at(3, [2, 17, 4, 'a'], [6, 14, 2, 'o'], [8, 11, 7, 'o']),
  ...at(4, [2, 12, 4, 'u'], [6, 14, 2, 'u'], [8, 15, 4, 'o'], [12, 18, 4, 'a']),
  ...at(5, [2, 19, 4, 'a'], [6, 15, 2, 'o'], [8, 12, 7, 'o']),
  ...at(6, [2, 8, 2, 'o'], [4, 12, 2, 'o'], [6, 14, 2, 'a'], [8, 13, 3, 'w'], [11, 11, 3, 'w'], [14, 7, 2, 'e']),
  ...at(7, [0, 12, 6, 'a']),
]);

// ---- the answer: a trombone made of cheek -------------------------------------------------------
export const REPLY_A = track(8, [
  ...at(1, [12, 3, 1, 'w'], [14, 0, 2, 'w']),
  ...at(3, [12, 5, 1, 'w'], [14, -1, 2, 'w']),
  ...at(5, [12, 3, 1, 'w'], [14, 0, 2, 'w']),
  ...at(7, [0, 0, 2, 'a'], [8, -5, 2, 'w'], [10, -1, 2, 'w'], [12, 0, 3, 'w']),
]);
export const REPLY_B = track(8, [
  ...at(0, [0, 3, 5, 'o'], [12, -2, 4, 'w']),
  ...at(1, [12, -2, 2, 'w'], [14, 2, 2, 'w']),
  ...at(2, [0, 3, 5, 'o']),
  ...at(3, [10, -5, 2, 'w'], [12, -1, 2, 'w'], [14, 2, 2, 'w']),
  ...at(4, [0, -4, 6, 'o']),
  ...at(5, [0, 0, 5, 'o'], [12, 3, 1, 'w'], [14, 0, 2, 'w']),
  ...at(7, [8, 7, 2, 'w'], [10, 5, 2, 'w'], [12, 2, 2, 'w'], [14, -1, 2, 'w']),
]);

// ---- chords -------------------------------------------------------------------------------------
export interface Chord {
  /** bass root, semitones above D3, already in the gulping range */
  root: number;
  /** pitch classes above D */
  pcs: readonly number[];
}
const Dm: Chord = { root: -12, pcs: [0, 3, 7, 9] };
const Bb: Chord = { root: -16, pcs: [8, 0, 3, 6] };
const A7: Chord = { root: -17, pcs: [7, 11, 2, 5] };
const Gm: Chord = { root: -7, pcs: [5, 8, 0, 2] };
const F6: Chord = { root: -9, pcs: [3, 7, 10, 0] };
const C7: Chord = { root: -14, pcs: [10, 2, 5, 8] };
const E7: Chord = { root: -10, pcs: [2, 6, 8, 0] };

/** two per bar */
export const CHORDS_A: readonly Chord[] = [Dm, Dm, Dm, Dm, Bb, Bb, A7, A7, Gm, Gm, Dm, Dm, Bb, A7, Dm, Dm];
export const CHORDS_B: readonly Chord[] = [F6, F6, C7, C7, F6, F6, A7, A7, Bb, Bb, Dm, Dm, E7, A7, Dm, A7];

export interface Section {
  lead: Track;
  reply: Track;
  chords: readonly Chord[];
  whistle: boolean;
}
const A: Section = { lead: LEAD_A, reply: REPLY_A, chords: CHORDS_A, whistle: false };
const A2: Section = { lead: LEAD_A2, reply: REPLY_A, chords: CHORDS_A, whistle: false };
const B: Section = { lead: LEAD_B, reply: REPLY_B, chords: CHORDS_B, whistle: true };
export const FORM: readonly Section[] = [A, A2, B, A2];

// ---- the kit, 16 steps, accents 0..9 --------------------------------------------------------------
const row = (s: string): Uint8Array => Uint8Array.from(s, (c) => (c === '.' ? 0 : Number(c)));
/** son clave over two bars, on the tongue */
export const CLAVE = [row('9.....8.....9...'), row('....8...9.......')];
/** teeth scraped like a guiro: 9 long, less is short */
export const GUIRO = row('9...4.5.9...4.5.');
/** lips popped like congas: low 1-4, high 5-9 */
export const CONGA = row('..2.8.2...2.3.44');
export const CONGA_BUSY = row('.12.8.21..2.8.43');
export const SHAKER = row('4.2.6.2.4.2.6.23');
export const SHAKER_FAST = row('6345634563456345');
export const BELL_DOUBLE = row('9.5.7.5.9.5.7.57');
export const STABS = [row('......6.......6.'), row('..6...7...6...7.'), row('..6...7...6...7.'), row('..68..7..56...7.'), row('..68.67..56.6.7.')];
export const CLICKS_16 = row('8.558.558.558.55');
