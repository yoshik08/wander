/** Keeps the frame rate by giving up effects first, then resolution. Never the other way round. */
import type { Quality } from '../contracts.ts';

const LADDER: { fx: Quality['fx']; scale: number }[] = [
  { fx: 3, scale: 2 }, { fx: 2, scale: 2 }, { fx: 1, scale: 2 }, { fx: 1, scale: 1.6 }, { fx: 1, scale: 1.3 }, { fx: 0, scale: 1.15 }, { fx: 0, scale: 1 },
  { fx: 0, scale: 0.8 },
];

export class QualityGovernor {
  rung = 0;
  private n = 0;
  private slow = 0;
  private good = 0;
  private hold = 0;
  private base = 16.7;
  private ups = 0;
  /** ms between frames that this display wants, learned from its best stretches */
  get target(): number {
    return this.base;
  }
  current(dpr: number): Quality {
    const r = LADDER[this.rung];
    return { fx: r.fx, scale: Math.min(r.scale, Math.min(2, dpr)) };
  }
  /** Feed raw frame times. Returns true when the caller should apply a new setting. */
  frame(ms: number, dpr: number): boolean {
    if (ms > 250) return false; // a tab switch, not a slow device
    this.n++;
    if (ms > 4 && ms < this.base - 0.5) this.base += (ms - this.base) * 0.02;
    else this.base += (Math.min(16.7, ms) - this.base) * 0.0008;
    if (this.hold > 0) {
      this.hold -= ms;
      return false;
    }
    if (ms > 17.6) {
      this.slow += ms > 30 ? 2 : 1;
      this.good = 0;
    } else {
      this.good += ms;
      if (this.slow > 0) this.slow -= 0.34;
    }
    if (this.slow > 14 && this.rung < LADDER.length - 1) {
      // skip rungs that would change nothing on this screen
      const now = this.current(dpr);
      do this.rung++;
      while (this.rung < LADDER.length - 1 && same(now, this.current(dpr)));
      this.slow = 0;
      this.hold = 900;
      return true;
    }
    if (this.good > 20000 && this.rung > 0 && this.ups < 3) {
      this.rung--;
      this.ups++;
      this.good = 0;
      this.hold = 1500;
      return true;
    }
    return false;
  }
}
const same = (a: Quality, b: Quality): boolean => a.fx === b.fx && a.scale === b.scale;
