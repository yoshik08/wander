/** Key, scale and pitch. Everything melodic in the game asks this file for its notes, so nothing is ever out of key. */

const mod = (a: number, n: number): number => ((a % n) + n) % n;

const PENTA = [0, 3, 5, 7, 10];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
/** each course is cooked in another key; semitones from D */
const COURSE_KEYS = [0, -2, 1, 3, -1, 2];

/**
 * Pitches are written as semitones above D3. Flavours bend single degrees of the scale, and because everybody reads
 * through `semi()`, the tune, the chords and the sound effects all bend together.
 */
export class Key {
  /** home key of the course */
  home = 0;
  /** on top of that, for the rush */
  lift = 0;
  private readonly map = new Int8Array(12);

  constructor() {
    this.flavour(false, false);
  }
  course(n: number, hostShift: number): void {
    this.home = COURSE_KEYS[mod(n - 1, COURSE_KEYS.length)] + hostShift;
  }
  /** hot flattens the second and the sixth, sour sharpens the third */
  flavour(hot: boolean, sour: boolean): void {
    for (let i = 0; i < 12; i++) this.map[i] = i;
    if (hot) {
      this.map[2] = 1;
      this.map[9] = 8;
    }
    if (sour) this.map[3] = 4;
  }
  /** written semitone -> sounding semitone above D3 */
  semi(n: number): number {
    const pc = mod(n, 12);
    return n - pc + this.map[pc] + this.home + this.lift;
  }
  /** written semitone -> Hz */
  hz(n: number): number {
    return 146.8324 * Math.pow(2, this.semi(n) / 12);
  }
  /** i-th note of the pentatonic scale, 0 = tonic in the octave above D3 */
  penta(i: number): number {
    return this.hz(PENTA[mod(i, 5)] + 12 * Math.floor(i / 5));
  }
  minor(i: number): number {
    return this.hz(MINOR[mod(i, 7)] + 12 * Math.floor(i / 7));
  }
  /** the tonic, folded into the octave that starts at `lo` Hz */
  tonic(lo: number): number {
    let f = this.hz(0);
    while (f >= lo * 2) f /= 2;
    while (f < lo) f *= 2;
    return f;
  }
}
