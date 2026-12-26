/** Plates for everything that is not food and not a particular face: teeth, throat, splashes, printer's marks, type. */
import type { Job } from './atlas.ts';
import {
  BASE, brush, curve, cut, dot, fatten, fill, INKC, light, line, linear, normals, oval, radial, rnd, rr, seed, shade, shape, trace, tube, within,
  type G, type Poly,
} from './cut.ts';

const D = 2.5;
const job = (name: string, x0: number, y0: number, x1: number, y1: number, draw: (g: G) => void, d = D): Job => ({ name, x0, y0, x1, y1, d, draw });

// ------------------------------------------------------------------ teeth
// x along the gum, +y towards the root. Nominal half widths: molar 26, premolar 23, front 21.
export const TOOTH_W = [21, 21, 23, 26];

/** outline of a crown from its corner radii: a fat pebble, not a rectangle */
function pebble(w: number, h0: number, h1: number, sq: number, amp: number): Poly {
  const p: Poly = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const c = Math.cos(a), q = Math.sin(a);
    const k = 1 / Math.pow(Math.pow(Math.abs(c), sq) + Math.pow(Math.abs(q), sq), 1 / sq);
    p.push(c * k * w, q * k * (q < 0 ? h0 : h1));
  }
  return shape(p, amp, 2.5);
}

function lower(g: G, kind: number, v: number): void {
  seed(100 + kind * 10 + v);
  const w = TOOTH_W[kind] - 1.6;
  const p = pebble(w, 17.4, 17.4, kind === 3 ? 3.6 : kind === 2 ? 3 : kind === 1 ? 2.3 : 2.9, 0.5);
  cut(g, p, BASE, 2.3, () => {
    // the root side turns away into dots
    fill(g, [-40, 4, 40, 4, 40, 30, -40, 30], linear(g, 0, 3, 0, 18, 0, 0, 1, -0.78));
    fill(g, [w - 12, -30, 40, -30, 40, 30, w - 12, 30], linear(g, w - 11, 0, w, 0, 0, 0, 1, -0.5));
    if (kind === 3) {
      const f = [[-w * 0.62, -1, -w * 0.25, 2, 0, -1, w * 0.3, 2.5, w * 0.64, -2], [-1, -12, 1.5, -5, 0, 0, -2, 7, 1, 12]];
      for (const q of f) fill(g, tube(curve(q, false, 2), (t) => 3.6 * Math.sin(Math.PI * Math.min(1, t + 0.05))), shade(0.55));
      for (const q of f) brush(g, q, 2, INKC, 0.3, 0.3, 2);
      brush(g, [-w * 0.3, 2, -w * 0.42, 8], 1.5);
      brush(g, [w * 0.3, 2, w * 0.45, -9], 1.5);
    } else if (kind === 2) {
      fill(g, tube(curve([-w * 0.55, 0, 0, 2.5, w * 0.55, 0], false, 2), (t) => 3.4 * Math.sin(Math.PI * Math.min(1, t + 0.05))), shade(0.55));
      brush(g, [-w * 0.55, -1, 0, 2, w * 0.55, -1], 2, INKC, 0.3, 0.3, 2);
      brush(g, [-w * 0.5, 0, -w * 0.66, 6], 1.4);
      brush(g, [w * 0.5, 0, w * 0.64, -7], 1.4);
    } else if (kind === 1) {
      fill(g, shape([-9, 0, 0, -8, 9, 0, 0, 8], 0.4), shade(0.4));
      brush(g, [0, -10, 1, 0, -1, 10], 1.8);
    } else {
      fill(g, shape([-w * 0.7, -2, 0, -6, w * 0.7, -2, w * 0.6, 3, 0, 1, -w * 0.6, 3], 0.4), shade(0.42));
      brush(g, [-w * 0.7, -3, 0, -6.5, w * 0.7, -3], 1.8);
    }
  }, 0.25);
}

function upper(g: G, kind: number, v: number, style: 'man' | 'shark' | 'horse' | 'fang'): void {
  seed(200 + kind * 10 + v + style.length * 100);
  const w = TOOTH_W[kind] - 1.2;
  let p: Poly;
  const r = 24;
  if (style === 'shark') p = shape([-w, r, -w * 0.94, 8, -w * 0.5, -8, -w * 0.08, -23, w * 0.12, -22, w * 0.5, -7, w * 0.94, 8, w, r], 0.3, 2);
  else if (style === 'horse') p = shape([-w, r, -w * 1.02, 0, -w * 0.98, -20, -w * 0.5, -22.5, 0, -21, w * 0.5, -22.5, w * 0.98, -20, w * 1.02, 0, w, r], 0.4, 2);
  else if (kind === 3) p = shape([-w * 0.9, r, -w, 6, -w * 0.98, -9, -w * 0.72, -18.5, -w * 0.34, -17.5, 0, -14, w * 0.3, -18, w * 0.7, -19, w * 0.98, -9, w, 6, w * 0.9, r], 0.5, 2.2);
  else if (kind === 2) p = shape([-w * 0.86, r, -w * 0.98, 6, -w * 0.96, -8, -w * 0.6, -18, 0, -15.5, w * 0.6, -18.5, w * 0.96, -8, w * 0.98, 6, w * 0.86, r], 0.5, 2.2);
  else if (kind === 1) {
    const l = style === 'fang' ? -36 : -21.5;
    p = shape([-w * 0.8, r, -w * 0.96, 6, -w * 0.84, -7, -w * 0.3, l * 0.86, 0, l, w * 0.34, l * 0.84, w * 0.86, -7, w * 0.96, 6, w * 0.8, r], 0.4, 2.2);
  } else p = shape([-w * 0.8, r, -w * 0.94, 4, -w * 0.98, -13, -w * 0.84, -18.5, -w * 0.3, -19.2, w * 0.35, -18.6, w * 0.88, -19, w * 0.99, -12, w * 0.94, 4, w * 0.8, r], 0.4, 2.2);
  cut(g, p, BASE, 2.5, () => {
    fill(g, [-40, -2, 40, -2, 40, 30, -40, 30], linear(g, 0, -2, 0, 20, 0, 0, 1, -0.9));
    fill(g, [w - 13, -40, 40, -40, 40, 30, w - 13, 30], linear(g, w - 12, 0, w - 1, 0, 0, 0, 1, -0.62));
    if (style === 'horse') {
      brush(g, [-w * 0.35, -17, -w * 0.3, 0, -w * 0.4, 16], 1.8);
      brush(g, [w * 0.3, -18, w * 0.34, -2, w * 0.26, 14], 1.8);
      fill(g, oval(w * 0.05, 4, 5, 9, 0.2), shade(0.5));
    } else if (style === 'shark') {
      for (let i = 0; i < 5; i++) {
        const t = 0.2 + i * 0.15;
        brush(g, [-w * (1 - t) + 1, 8 - t * 26, -w * (1 - t) + 5, 9 - t * 25], 1.3);
        brush(g, [w * (1 - t) - 1, 8 - t * 26, w * (1 - t) - 5, 9 - t * 25], 1.3);
      }
    } else if (kind === 3) {
      brush(g, [0, -12, 1, -4, -1, 5], 1.9);
      brush(g, [-w * 0.55, -8, -w * 0.58, 0], 1.3);
    } else if (kind === 2) brush(g, [0, -13, -0.5, -5, 0.5, 2], 1.7);
    else if (kind === 0) {
      brush(g, [-w * 0.32, -16, -w * 0.3, -9], 1.4);
      brush(g, [w * 0.34, -16, w * 0.36, -11], 1.4);
    } else brush(g, [w * 0.2, -13, w * 0.24, -3], 1.4);
  }, 0.25);
}

function crack(g: G, n: number): void {
  seed(300 + n);
  const zig = (x: number, y: number, dir: number, len: number, w: number): void => {
    const p: Poly = [x, y];
    let a = dir;
    let d = 0;
    let side = 1;
    while (d < len) {
      const k = rr(4, 7.5);
      a = dir + side * rr(0.4, 0.95);
      side = -side;
      x += Math.cos(a) * k;
      y += Math.sin(a) * k;
      d += k * 0.8;
      p.push(x, y);
    }
    const nn = normals(p, false);
    const m = p.length / 2;
    const o: Poly = [], b: Poly = [];
    for (let i = 0; i < m; i++) {
      const r = w * (1 - (i / m) * 0.85);
      o.push(p[i * 2] + nn[i * 2] * r, p[i * 2 + 1] + nn[i * 2 + 1] * r);
      b.unshift(p[i * 2] - nn[i * 2] * r, p[i * 2 + 1] - nn[i * 2 + 1] * r);
    }
    fill(g, o.concat(b), INKC);
  };
  zig(-3, -20, 1.35, 21, 1.7);
  if (n > 0) {
    zig(1, -4, 0.25, 17, 1.5);
    zig(-2, -6, 2.7, 16, 1.4);
    fill(g, shape([-7, -21, 2, -21, 0, -14, -4, -15], 0.2, 2), INKC);
  }
  if (n > 1) {
    zig(4, 2, 1.1, 16, 1.6);
    zig(-6, 0, 2.0, 15, 1.5);
    fill(g, shape([9, -21, 20, -21, 21, -10, 14, -13], 0.3, 2), INKC);
  }
}

// ------------------------------------------------------------------ small stuff

function star(n: number, r0: number, r1: number, jit = 0, rot = 0): Poly {
  const p: Poly = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + rot;
    const r = (i & 1 ? r0 : r1) * (1 + rr(-jit, jit));
    p.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  return p;
}
function splat(n: number, r: number, seedN: number): Poly {
  seed(seedN);
  const p: Poly = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rr(-0.1, 0.1);
    const far = i & 1 ? rr(0.92, 1.34) : rr(0.52, 0.68);
    p.push(Math.cos(a) * r * far, Math.sin(a) * r * far);
  }
  return curve(p, true, 1.5);
}

export function baseJobs(): Job[] {
  const j: Job[] = [];
  for (let k = 0; k < 4; k++) {
    const w = TOOTH_W[k] + 5;
    for (let v = 0; v < 2; v++) {
      j.push(job(`low${k}${v}`, -w, -23, w, 23, (g) => lower(g, k, v)));
      j.push(job(`up${k}${v}`, -w, -26, w, 27, (g) => upper(g, k, v, 'man')));
      j.push(job(`shark${k}${v}`, -w, -28, w, 27, (g) => upper(g, k, v, 'shark')));
      j.push(job(`horse${k}${v}`, -w, -28, w, 27, (g) => upper(g, k, v, 'horse')));
    }
  }
  j.push(job('fang', -26, -42, 26, 27, (g) => upper(g, 1, 0, 'fang')));
  for (let k = 0; k < 3; k++) j.push(job(`crack${k}`, -28, -24, 28, 24, (g) => crack(g, k)));

  j.push(job('socket', -24, -20, 24, 20, (g) => {
    seed(12);
    cut(g, oval(0, 0, 18, 14, 0, 1.4), shade(0.75), 2, () => {
      fill(g, oval(1.5, 1.5, 12, 8.5, 0, 1), INKC);
      fill(g, oval(-1, -1, 4, 2.6, 0.4, 0.4), light(0.9));
    });
  }));

  // the throat: three nested rings that can squeeze one after the other
  j.push(job('throat0', -78, -56, 78, 58, (g) => {
    seed(21);
    cut(g, oval(0, 0, 70, 47, 0, 2.2), BASE, 3, () => {
      fill(g, oval(0, 0, 70, 47), radial(g, 0, 0, 30, 70, -1, 0.5, 0.62));
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * 6.283 + rr(-0.06, 0.06);
        const r0 = rr(0.74, 0.8), r1 = rr(0.9, 1);
        brush(g, [Math.cos(a) * 70 * r0, Math.sin(a) * 47 * r0, Math.cos(a + 0.05) * 70 * r1, Math.sin(a + 0.05) * 47 * r1], rr(1.6, 2.8), INKC, 0.5, 0.2);
      }
    });
  }));
  j.push(job('throat1', -60, -42, 60, 44, (g) => {
    seed(22);
    cut(g, oval(0, 0, 53, 34, 0, 2), shade(0.42), 2.6, () => {
      fill(g, oval(-6, -5, 46, 27), radial(g, 0, 0, 20, 53, -0.9, 0.3, 0.8));
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 6.283 + rr(-0.1, 0.1);
        brush(g, [Math.cos(a) * 53 * 0.68, Math.sin(a) * 34 * 0.68, Math.cos(a) * 53 * 0.92, Math.sin(a) * 34 * 0.92], rr(1.4, 2.4));
      }
    });
  }));
  j.push(job('throat2', -44, -30, 44, 32, (g) => {
    seed(23);
    fill(g, oval(0, 0, 38, 23, 0, 1.8), INKC);
  }));
  // the near side of the ring: hides where the tongue is rooted
  j.push(job('rim', -80, -30, 80, 26, (g) => {
    seed(24);
    const top = line([-66, -14, -52, 2, -30, 9, 0, 11, 30, 9, 52, 2, 66, -14], 0.8);
    const bot = line([70, -8, 50, 14, 0, 22, -50, 14, -70, -8], 0.8);
    cut(g, top.concat(bot), BASE, 2.6, () => {
      fill(g, [-90, -40, 90, -40, 90, 40, -90, 40], linear(g, 0, 0, 0, 22, 0, 0.8, 0.3, 0, 1, -0.9));
      for (let i = 0; i < 15; i++) {
        const x = -60 + i * 8.6 + rr(-1, 1);
        const y = 10 - (x * x) / 260;
        brush(g, [x, y - 4, x * 1.04, y + 9], rr(1.4, 2.4));
      }
    });
  }));
  j.push(job('vein', -40, -8, 40, 8, (g) => {
    seed(25);
    brush(g, [-37, 3, -24, -3, -10, 3, 4, -3, 18, 3, 36, -2], 3.4);
    brush(g, [-10, 3, -4, 7], 2);
    brush(g, [18, 3, 26, 7], 2);
  }));
  j.push(job('uvula', -14, -4, 14, 34, (g) => {
    seed(26);
    const p = shape([-5.5, -3, -5, 6, -9, 14, -9.6, 22, -5, 29, 1, 30.5, 7, 28, 9.8, 21, 8.6, 13, 5, 6, 5.5, -3], 0.5, 2);
    cut(g, p, BASE, 2.4, () => {
      fill(g, [2, -10, 20, -10, 20, 40, 2, 40], linear(g, 0, 0, 9, 0, 0, 0, 1, -0.9));
      fill(g, oval(-4.4, 17, 2.4, 6, 0.1, 0.3), light(1));
      brush(g, [-3, 4, 0, 6, 3, 4], 1.4);
    });
  }));
  j.push(job('plaster', -16, -9, 16, 9, (g) => {
    seed(27);
    cut(g, shape([-13, -5.5, 0, -6.2, 13, -5.5, 14, 0, 13, 5.5, 0, 6.2, -13, 5.5, -14, 0], 0.3, 2), BASE, 1.7, () => {
      fill(g, [-5, -8, 5, -8, 5, 8, -5, 8], shade(0.4));
      for (const x of [-9.5, 9.5]) for (const y of [-2.4, 2.4]) dot(g, x, y, 0.9, INKC);
      brush(g, [-5, -6, -5.3, 6], 1.1);
      brush(g, [5, -6, 5.3, 6], 1.1);
    });
  }));
  j.push(job('brow', -8, -4, 8, 4, (g) => {
    seed(28);
    brush(g, [-6.4, 1.4, 0, -1.6, 6.4, 1], 3.6, INKC, 0.3, 0.3, 1);
  }, 4));
  j.push(job('eyedot', -7, -7, 7, 7, (g) => {
    seed(29);
    // the pupil sits in its own keyline so it reads on pink and on dinner
    fill(g, oval(0, 0, 5.2, 5.9, 0, 0.15), INKC);
    fill(g, oval(-1.5, -2, 1.7, 1.9, 0, 0.1), light(1));
  }, 4));
  j.push(job('eyewince', -7, -6, 7, 6, (g) => {
    seed(30);
    brush(g, [-4.6, -4, 3.4, 0], 2.8, INKC, 0.2, 0.2, 1);
    brush(g, [3.4, 0, -4.6, 4], 2.8, INKC, 0.2, 0.2, 1);
  }, 4));
  j.push(job('eyesmug', -7, -5, 7, 5, (g) => {
    seed(31);
    brush(g, [-5, 2, 0, -2.6, 5, 2], 2.9, INKC, 0.25, 0.25, 1);
  }, 4));

  // splashes; printed with a tint
  for (let v = 0; v < 3; v++) {
    j.push(job(`blob${v}`, -10, -10, 10, 10, (g) => {
      const p = splat(9, 6, 40 + v);
      cut(g, p, BASE, 1.5, () => fill(g, oval(2.4, 2.6, 5, 5), shade(0.6)));
      fill(g, oval(-2.2, -2.2, 1.4, 1.2, 0, 0.1), light(1));
    }));
    j.push(job(`splat${v}`, -26, -26, 26, 26, (g) => {
      const p = splat(17 + v * 2, 16, 50 + v);
      cut(g, p, BASE, 1.9, () => {
        fill(g, oval(4, 5, 13, 11), shade(0.5));
        fill(g, oval(-4, -5, 5, 3, -0.5, 0.3), light(0.95));
      });
      for (let i = 0; i < 4; i++) {
        const a = rr(0, 6.28), r = rr(20, 23);
        cut(g, oval(Math.cos(a) * r, Math.sin(a) * r, 1.8, 1.8, 0, 0.2), BASE, 0.9);
      }
    }));
    j.push(job(`chunk${v}`, -8, -8, 8, 8, (g) => {
      seed(60 + v);
      const p: Poly = [];
      const n = 5 + v;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + rr(-0.3, 0.3);
        p.push(Math.cos(a) * rr(3.6, 6), Math.sin(a) * rr(3.6, 6));
      }
      cut(g, p, BASE, 1.4, () => fill(g, oval(2, 2.5, 4, 4), shade(0.7)));
    }));
  }
  j.push(job('chip', -8, -8, 8, 8, (g) => {
    seed(64);
    cut(g, [-5, -3, 1, -6, 5, 0, 2, 5, -3, 3], BASE, 1.5, () => fill(g, [0, 0, 6, -1, 3, 6, -2, 4], shade(0.7)));
  }));
  j.push(job('drip', -7, -12, 7, 14, (g) => {
    seed(65);
    cut(g, shape([0, -10, 2, -3, 5, 4, 4, 9, 0, 11, -4, 9, -5, 4, -2, -3], 0.2, 1.5), BASE, 1.5, () => fill(g, oval(3, 6, 4, 5), shade(0.6)));
    fill(g, oval(-1.8, 4.6, 1, 2, 0.2, 0.1), light(1));
  }));
  j.push(job('ooze', -12, -4, 12, 52, (g) => {
    seed(66);
    cut(g, shape([-11, -8, -7, 4, -4.4, 20, -5.4, 36, -4, 45, 0, 48, 4.4, 45, 5.6, 36, 4, 20, 7, 4, 11, -8], 0.3, 2), BASE, 2, () => {
      fill(g, [1.5, -10, 14, -10, 14, 60, 1.5, 60], linear(g, 0, 0, 6, 0, 0, 0, 1, -0.8));
      fill(g, oval(-2.2, 36, 1.4, 6, 0, 0.2), light(1));
    });
  }));
  j.push(job('puff', -22, -20, 22, 20, (g) => {
    seed(67);
    const p: Poly = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 6.283;
      const r = 13 + 3.6 * Math.abs(Math.sin(a * 3.5 + 0.4));
      p.push(Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.95);
    }
    cut(g, p, BASE, 2, () => {
      fill(g, oval(5, 6, 14, 11), shade(0.42));
      brush(g, [-6, 2, -1, 5, 4, 1], 1.7);
      brush(g, [2, -7, 6, -4, 9, -8], 1.5);
    });
  }));
  j.push(job('ring', -34, -34, 34, 34, (g) => {
    seed(68);
    const a = oval(0, 0, 30, 30, 0, 1.3), b = oval(0.8, 0.8, 25, 25, 0, 1.1);
    g.fillStyle = INKC;
    g.beginPath();
    trace(g, a);
    trace(g, b);
    g.fill('evenodd');
  }, 2.2));
  // the warning: white, jagged, and exactly as far as the bite reaches
  j.push(job('maw', -42, -42, 42, 42, (g) => {
    const spikes = (r0: number, r1: number): void => {
      g.beginPath();
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const r = i & 1 ? r0 : r1 + (i % 4 ? 0 : 3);
        // squarish, so that it hugs a tooth instead of circling it
        const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.78);
        g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
      }
      g.closePath();
    };
    g.fillStyle = INKC;
    spikes(27, 37);
    g.fill();
    g.fillStyle = BASE;
    spikes(24, 32.5);
    g.fill();
  }));
  j.push(job('ringfat', -34, -34, 34, 34, (g) => {
    seed(69);
    const a = oval(0, 0, 29, 29, 0, 1.2), b = oval(0, 0, 19, 19, 0, 1.2);
    g.beginPath();
    g.fillStyle = INKC;
    trace(g, fatten(a, 1.8));
    trace(g, fatten(b, -1.8));
    g.fill('evenodd');
    g.beginPath();
    g.fillStyle = BASE;
    trace(g, a);
    trace(g, b);
    g.fill('evenodd');
  }, 2.2));
  j.push(job('spark', -14, -14, 14, 14, (g) => {
    seed(70);
    cut(g, star(4, 3, 12, 0.12), BASE, 1.5);
  }));
  j.push(job('burst', -30, -30, 30, 30, (g) => {
    seed(71);
    cut(g, star(11, 15, 26, 0.12), BASE, 2.2, () => fill(g, oval(5, 6, 15, 14), shade(0.35)));
  }));
  j.push(job('star5', -13, -13, 13, 13, (g) => {
    seed(72);
    cut(g, star(5, 4.8, 10.5, 0.05, -Math.PI / 2), BASE, 1.7, () => fill(g, oval(3, 4, 6, 6), shade(0.6)));
  }));
  j.push(job('heart', -12, -12, 12, 12, (g) => {
    seed(73);
    cut(g, shape([0, 9, -8, 1, -8, -6, -3, -8, 0, -4, 3, -8, 8, -6, 8, 1], 0.3, 1.5), BASE, 1.7, () => fill(g, oval(4, 3, 6, 7), shade(0.6)));
    fill(g, oval(-4.6, -4, 1.6, 1.2, 0, 0.1), light(1));
  }));
  j.push(job('streak', -30, -5, 30, 5, (g) => {
    seed(74);
    fill(g, tube(line([-28, 0, 0, 0.6, 28, 0], 0.2), (t) => 3.4 * Math.pow(t, 0.8) * Math.min(1, (1 - t) * 9)), INKC);
  }));
  j.push(job('bubble', -14, -14, 14, 14, (g) => {
    seed(75);
    const a = oval(0, 0, 11, 11, 0, 0.4);
    g.fillStyle = INKC;
    g.beginPath();
    trace(g, fatten(a, 1.2));
    trace(g, fatten(a, -0.9, 0));
    g.fill('evenodd');
    fill(g, tube(curve([-7, -1, -5, -5.6, -1, -7.4], false, 1), (t) => 1.7 * Math.sin(Math.PI * t) + 0.2), light(1));
    fill(g, oval(5, 5, 1.4, 1.1, 0.6, 0.1), light(1));
  }));
  j.push(job('fern', -16, -74, 16, 4, (g) => {
    seed(76);
    // frost: a spine with shrinking feathers
    const h = 70;
    for (const pass of [1, 0]) {
      const c = pass ? INKC : BASE;
      const e = pass ? 2.2 : 0;
      fill(g, tube(line([0, 3, 0.8, -h * 0.5, 0, -h], 0.3), (t) => (1 - t) * 1.8 + 0.5 + e / 2), c);
      seed(77);
      for (let i = 0; i < 11; i++) {
        const y = -3 - i * 6.1, l = 14 * (1 - i / 12.5) + 1;
        for (const s of [-1, 1]) {
          fill(g, tube(line([0, y, s * l * 0.5, y - l * 0.42, s * l, y - l * 0.62], 0.1), (t) => (1 - t) * 1.5 + 0.45 + e / 2), c);
          if (l > 7) fill(g, tube(line([s * l * 0.45, y - l * 0.36, s * l * 0.52, y - l * 0.85], 0.1), (t) => (1 - t) * 1 + 0.4 + e / 2), c);
        }
      }
    }
  }));
  j.push(job('stink', -14, -26, 14, 26, (g) => {
    seed(78);
    const l = curve([-3, 23, 6, 14, -5, 4, 6, -7, -3, -16, 1, -22, 7, -20], false, 1.5);
    fill(g, tube(l, (t) => 4.8 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12))), INKC);
    fill(g, tube(l, (t) => Math.max(0.2, 4.8 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12)) - 1.9)), BASE);
  }));
  j.push(job('zig', -34, -9, 34, 9, (g) => {
    seed(79);
    const p = [-32, 0, -18, -6, -13, 2, 2, -6, 8, 3, 32, -1, 12, 7, 5, -1, -9, 7, -16, 0];
    cut(g, p, BASE, 1.8);
  }));
  j.push(job('flame', -14, -24, 14, 12, (g) => {
    seed(80);
    cut(g, shape([0, -21, 5, -10, 10, -2, 7, 8, 0, 10, -7, 8, -10, -1, -5, -4, -4, -12], 0.3, 1.5), BASE, 2, () => {
      fill(g, shape([1, -9, 5, 0, 3, 7, -3, 7, -5, 1], 0.2, 1.5), light(0.9));
    });
  }));
  j.push(job('note', -10, -16, 12, 10, (g) => {
    seed(81);
    fill(g, oval(-3, 5, 5, 3.8, -0.4, 0.2), INKC);
    brush(g, [1, 5, 1.6, -13], 2.4, INKC, 0.1, 0.1);
    brush(g, [1, -13, 7, -9, 9, -4], 3.6, INKC, 0.1, 0.4);
  }));
  j.push(job('zed', -10, -10, 10, 10, (g) => {
    seed(82);
    cut(g, [-7, -7, 7, -7, 7, -3.5, -1, 3.6, 7.4, 3.6, 7.4, 7, -7.4, 7, -7.4, 3.4, 1, -3.6, -7, -3.6], BASE, 1.7);
  }));
  j.push(job('paperbit', -6, -5, 6, 5, (g) => {
    seed(83);
    cut(g, [-4, -3, 4, -2.4, 3.6, 3, -4.2, 2.4], BASE, 1.2);
  }));
  j.push(job('disc', -12, -12, 12, 12, (g) => {
    seed(84);
    fill(g, oval(0, 0, 10, 10, 0, 0.3), BASE);
  }));
  j.push(job('pip', -5, -5, 5, 5, (g) => {
    seed(85);
    fill(g, oval(0, 0, 3.3, 3.3, 0, 0.2), BASE);
  }, 4));

  // the loud drop that rewrites the rules
  j.push(job('drop', -20, -24, 20, 20, (g) => {
    seed(86);
    cut(g, shape([0, -20, 5, -9, 11.5, 0, 11.5, 8, 6, 14, 0, 15.5, -6, 14, -11.5, 8, -11.5, 0, -5, -9], 0.3, 2), BASE, 2.4, () => {
      fill(g, oval(5, 7, 11, 11), shade(0.66));
      fill(g, oval(-5, 4.5, 2.4, 5, 0.2, 0.2), light(1));
      brush(g, [-3, 11, 0, 12, 4, 10], 1.4);
    });
  }));
  j.push(job('rays', -34, -34, 34, 34, (g) => {
    seed(87);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      const r0 = 21, r1 = i & 1 ? 27 : 32;
      const c = Math.cos(a), q = Math.sin(a);
      const w = i & 1 ? 1.6 : 2.4;
      const p = [c * r0 - q * w * 0.5, q * r0 + c * w * 0.5, c * r1 - q * w, q * r1 + c * w, c * r1 + q * w, q * r1 - c * w, c * r0 + q * w * 0.5, q * r0 - c * w * 0.5];
      cut(g, p, BASE, 1.3);
    }
  }));

  // printer's marks and labels
  const label = (g: G, x0: number, x1: number, l: boolean, r: boolean): void => {
    seed(90 + (l ? 1 : 0) + (r ? 2 : 0));
    const p: Poly = [];
    const notch = (x: number, dir: number, up: boolean): void => {
      for (let i = 0; i <= 5; i++) {
        const y = up ? 17 - i * 6.8 : -17 + i * 6.8;
        p.push(x + (i & 1 ? dir * 3.4 : 0), y);
      }
    };
    p.push(x0, -17);
    p.push(x1, -17);
    if (r) notch(x1, -1, false);
    p.push(x1, 17);
    p.push(x0, 17);
    if (l) notch(x0, 1, true);
    fill(g, p, INKC, 1.6, 2.4);
    fill(g, p, INKC, -1.6, -1.4);
    fill(g, p, INKC, 1.6, -1.4);
    fill(g, p, INKC, -1.6, 2.4);
    fill(g, p, BASE);
    if (l) dot(g, x0 + 9, 0, 2.6, INKC);
  };
  j.push(job('lab0', -4, -21, 16, 22, (g) => label(g, 0, 40, true, false), 2.6));
  j.push(job('lab1', -4, -21, 4, 22, (g) => label(g, -30, 30, false, false), 2.6));
  j.push(job('lab2', -10, -21, 5, 22, (g) => label(g, -40, 0, false, true), 2.6));
  j.push(job('stamp', -24, -24, 24, 24, (g) => {
    seed(95);
    const p: Poly = [];
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 6.283;
      const r = 19.4 + 1.5 * Math.cos(a * 15);
      p.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    cut(g, p, BASE, 1.9);
  }));
  j.push(job('bellicon', -13, -14, 13, 13, (g) => {
    seed(96);
    cut(g, shape([-10, 7, -6.5, 1, -6, -6, 0, -10, 6, -6, 6.5, 1, 10, 7, 0, 7.6], 0.2, 1.5), BASE, 1.8, () => fill(g, oval(5, 3, 6, 8), shade(0.55)));
    fill(g, oval(0, 9.4, 2.4, 2, 0, 0.1), INKC);
  }, 3));
  j.push(job('regmark', -9, -9, 9, 9, (g) => {
    seed(97);
    g.fillStyle = INKC;
    g.beginPath();
    trace(g, oval(0, 0, 5.4, 5.4, 0, 0.1));
    trace(g, oval(0, 0, 4.4, 4.4, 0, 0.1));
    g.fill('evenodd');
    fill(g, [-8, -0.5, 8, -0.5, 8, 0.5, -8, 0.5], INKC);
    fill(g, [-0.5, -8, 0.5, -8, 0.5, 8, -0.5, 8], INKC);
  }, 3));
  j.push(job('tag', -46, -22, 46, 22, (g) => {
    seed(98);
    cut(g, shape([-42, -15, -20, -17.5, 20, -17, 42, -15, 44, 0, 42, 15, 20, 17.5, -20, 17, -42, 15, -44, 0], 0.5, 3), BASE, 2);
  }));
  // a dark sheet with a wedge missing (fridge light)
  j.push(job('wedge', -10, -10, 10, 10, (g) => fill(g, [-10, -10, 10, -10, 10, 10, -10, 10], BASE), 0.6));
  j.push(job('impact', -8, -34, 8, 34, (g) => {
    seed(99);
    fill(g, tube(line([0, 32, 0.6, 0, 0, -32], 0.3), (t) => 4.2 * Math.pow(1 - t, 0.8) * Math.min(1, t * 8 + 0.2)), INKC);
  }));
  return j;
}

// ------------------------------------------------------------------ type

/** glyph metrics by char code, in units of the em */
export interface Face {
  frame: Uint16Array;
  adv: Float32Array;
}
export const EM = 40;
const TYPE_D = 3;

export function typeJobs(name: string, family: string, chars: string, fat: number, face: Face): Job[] {
  const j: Job[] = [];
  const m = document.createElement('canvas').getContext('2d')!;
  m.font = `${EM}px '${family}'`;
  for (const c of new Set(chars)) {
    const w = m.measureText(c);
    face.adv[c.charCodeAt(0)] = w.width / EM;
    const x0 = -w.actualBoundingBoxLeft - fat * 1.6, x1 = w.actualBoundingBoxRight + fat * 2.6;
    const y0 = -w.actualBoundingBoxAscent - fat * 1.6, y1 = w.actualBoundingBoxDescent + fat * 3;
    if (x1 - x0 < 1 || !(w.width > 0)) continue;
    j.push(job(name + c, x0, y0, x1, y1, (g) => {
      g.font = `${EM}px '${family}'`;
      g.lineJoin = 'round';
      g.fillStyle = INKC;
      g.strokeStyle = INKC;
      g.lineWidth = fat * 2;
      g.strokeText(c, 0, 0);
      g.strokeText(c, fat * 0.7, fat * 1.1);
      g.fillStyle = linear(g, 0, -EM * 0.2, 0, 3, 0, 0, 1, -0.55);
      g.fillText(c, -0.35, -0.3);
    }, TYPE_D));
  }
  return j;
}
export { rnd, within };
