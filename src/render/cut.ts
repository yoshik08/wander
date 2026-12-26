/**
 * Scissors and brush for the printing plates. Everything is a polygon with a seeded wobble.
 * Plate colours: ink = red, shade = green, light = blue, bare base ink = black.
 */
export type G = CanvasRenderingContext2D;
export type Poly = number[];

export const INKC = '#f00';
export const BASE = '#000';
export const shade = (a: number): string => `rgb(0,${Math.round(Math.max(0, Math.min(1, a)) * 255)},0)`;
export const light = (a: number): string => `rgb(0,0,${Math.round(Math.max(0, Math.min(1, a)) * 255)})`;
/** t from -1 (full shade) over 0 (bare) to 1 (full light) */
export const tone = (t: number): string => (t < 0 ? shade(-t) : light(t));

let s = 1;
export function seed(n: number): void {
  s = (n * 2654435761) | 0;
}
export function rnd(): number {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rr = (a: number, b: number): number => a + (b - a) * rnd();

/** Smooth curve through the points (centripetal enough for our shapes), sampled every `step` units. */
export function curve(p: Poly, closed: boolean, step = 3): Poly {
  const n = p.length / 2;
  const out: Poly = [];
  const segs = closed ? n : n - 1;
  const at = (i: number): number => (closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))) * 2;
  for (let i = 0; i < segs; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const len = Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1]);
    const l0 = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) || len;
    const l3 = Math.hypot(p[d] - p[c], p[d + 1] - p[c + 1]) || len;
    const k1 = len / (l0 + len || 1), k2 = len / (l3 + len || 1);
    const ax = (p[c] - p[a]) * k1, ay = (p[c + 1] - p[a + 1]) * k1;
    const bx = (p[d] - p[b]) * k2, by = (p[d + 1] - p[b + 1]) * k2;
    const m = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t;
      const h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2;
      out.push(h1 * p[b] + h2 * ax + h3 * p[c] + h4 * bx, h1 * p[b + 1] + h2 * ay + h3 * p[c + 1] + h4 * by);
    }
  }
  if (!closed) out.push(p[p.length - 2], p[p.length - 1]);
  return out;
}

/** outward normals (closed) or left-hand normals (open), interleaved */
export function normals(p: Poly, closed: boolean): Poly {
  const n = p.length / 2;
  const out: Poly = new Array(p.length);
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = (closed ? (i + n - 1) % n : Math.max(0, i - 1)) * 2;
    const b = (closed ? (i + 1) % n : Math.min(n - 1, i + 1)) * 2;
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1];
    const l = Math.hypot(dx, dy) || 1;
    out[i * 2] = dy / l;
    out[i * 2 + 1] = -dx / l;
    area += p[i * 2] * p[b + 1] - p[b] * p[i * 2 + 1];
  }
  if (closed && area < 0) for (let i = 0; i < out.length; i++) out[i] = -out[i];
  return out;
}

export function wobble(p: Poly, amp: number, closed: boolean): Poly {
  if (amp <= 0) return p;
  const nn = normals(p, closed);
  const n = p.length / 2;
  let len = 0;
  for (let i = 1; i < n; i++) len += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
  const k1 = Math.max(2, Math.round(len / 70)), k2 = Math.max(3, Math.round(len / 31)), k3 = Math.max(5, Math.round(len / 13));
  const a = rnd() * 6.28, b = rnd() * 6.28, c = rnd() * 6.28;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const w = amp * (Math.sin(t * k1 + a) + Math.sin(t * k2 + b) * 0.5 + Math.sin(t * k3 + c) * 0.25);
    p[i * 2] += nn[i * 2] * w;
    p[i * 2 + 1] += nn[i * 2 + 1] * w;
  }
  return p;
}

export const shape = (p: Poly, amp = 0.8, step = 3): Poly => wobble(curve(p, true, step), amp, true);
export const line = (p: Poly, amp = 0.5, step = 3): Poly => wobble(curve(p, false, step), amp, false);
export function oval(cx: number, cy: number, rx: number, ry = rx, rot = 0, amp = 0.6): Poly {
  const p: Poly = [];
  const n = Math.max(14, Math.ceil((rx + ry) * 0.9));
  const c = Math.cos(rot), q = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * ry;
    p.push(cx + u * c - v * q, cy + u * q + v * c);
  }
  return wobble(p, amp, true);
}
export const flipX = (p: Poly): Poly => p.map((v, i) => (i & 1 ? v : -v));

export function trace(g: G, p: Poly, dx = 0, dy = 0): void {
  g.moveTo(p[0] + dx, p[1] + dy);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] + dx, p[i + 1] + dy);
  g.closePath();
}
export function fill(g: G, p: Poly, c: string | CanvasGradient, dx = 0, dy = 0): void {
  g.fillStyle = c;
  g.beginPath();
  trace(g, p, dx, dy);
  g.fill();
}
export function within(g: G, p: Poly, fn: () => void): void {
  g.save();
  g.beginPath();
  trace(g, p);
  g.clip();
  fn();
  g.restore();
}

/** polygon pushed outwards; fat at the bottom right, thin where the light is */
export function fatten(p: Poly, w: number, bias = 0.8): Poly {
  const n = normals(p, true);
  const m = p.length / 2;
  const ph = rnd() * 6.28, k = Math.max(2, Math.round(m / 9));
  const out: Poly = [];
  for (let i = 0; i < m; i++) {
    const lit = n[i * 2] * 0.6 + n[i * 2 + 1] * 0.8;
    const o = w * (0.75 + bias * Math.max(0, lit) + 0.16 * Math.sin((i / m) * 6.283 * k + ph));
    out.push(p[i * 2] + n[i * 2] * o, p[i * 2 + 1] + n[i * 2 + 1] * o);
  }
  return out;
}
/** colour plate sits a little up and left of the line plate */
export const OFF = { x: -0.7, y: -0.55 };

/** one cut shape: ink silhouette, colour on top, whatever fn prints inside */
export function cut(g: G, p: Poly, c: string | CanvasGradient = BASE, w = 2.4, fn?: () => void, bias = 0.8): void {
  if (w > 0) fill(g, fatten(p, w, bias), INKC);
  fill(g, p, c, OFF.x, OFF.y);
  if (fn) within(g, p, fn);
}

/** a line with meat; w maps 0..1 to a half width */
export function tube(l: Poly, w: (t: number) => number): Poly {
  const n = normals(l, false);
  const m = l.length / 2;
  const a: Poly = [], b: Poly = [];
  for (let i = 0; i < m; i++) {
    const r = w(i / (m - 1));
    a.push(l[i * 2] + n[i * 2] * r, l[i * 2 + 1] + n[i * 2 + 1] * r);
    b.unshift(l[i * 2] - n[i * 2] * r, l[i * 2 + 1] - n[i * 2 + 1] * r);
  }
  return a.concat(b);
}
/** brush stroke, tapered at both ends (lead and tail set how soon) */
export function brush(g: G, p: Poly, w = 3, c: string = INKC, lead = 0.4, tail = 0.5, step = 3): void {
  const l = line(p, Math.min(0.8, w * 0.12), step);
  const ph = rnd() * 6.28;
  fill(g, tube(l, (t) => (w / 2) * Math.pow(Math.min(1, t / lead + 0.12), 0.7) * Math.pow(Math.min(1, (1 - t) / tail + 0.08), 0.7) * (1 + 0.1 * Math.sin(t * 11 + ph))), c);
}
export function dot(g: G, x: number, y: number, r: number, c: string): void {
  fill(g, oval(x, y, r, r * rr(0.88, 1.06), 0, r * 0.05), c);
}
export function radial(g: G, x: number, y: number, r0: number, r1: number, t0: number, t1: number, mid?: number): CanvasGradient {
  const q = g.createRadialGradient(x, y, r0, x, y, r1);
  q.addColorStop(0, tone(t0));
  if (mid !== undefined) q.addColorStop(mid, BASE);
  q.addColorStop(1, tone(t1));
  return q;
}
export function linear(g: G, x0: number, y0: number, x1: number, y1: number, ...stops: number[]): CanvasGradient {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i += 2) q.addColorStop(stops[i], tone(stops[i + 1]));
  return q;
}
