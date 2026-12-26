/** Small seeded generator (mulberry32). The only source of randomness allowed inside src/sim. */
export class Rng {
  /** in a typed array, because a plain field would allocate a new number object on every roll */
  private readonly s = new Uint32Array(1);
  constructor(seed: number) {
    this.s[0] = seed;
  }
  next(): number {
    let t = (this.s[0] += 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number): number {
    return a + (b - a) * this.next();
  }
  int(n: number): number {
    return (this.next() * n) | 0;
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  sign(): number {
    return this.next() < 0.5 ? -1 : 1;
  }
  pick<T>(a: readonly T[]): T {
    return a[(this.next() * a.length) | 0];
  }
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
