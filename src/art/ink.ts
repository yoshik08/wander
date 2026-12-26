/**
 * The print shop. Everything on a plate is a polygon with a seeded wobble, so the art is identical every boot.
 * Two plates per picture: colour (nudged up and left) and line (dead centre). Shading is one shared dot screen.
 */
import { INK, PAPER } from './palette.ts';

export type G = CanvasRenderingContext2D;
/** flat list of x, y */
export type Poly = number[];

/** how far the colour plate sits off the line plate */
export const OFF_X = -0.62;
export const OFF_Y = -0.5;
const PITCH = 3.2;
const SCREEN = 0.47;
const SC = Math.cos(SCREEN);
const SS = Math.sin(SCREEN);
const TAU = Math.PI * 2;

// ---- seeded hand ------------------------------------------------------------

let s = 1;
export function seed(id: string): void {
  s = 2166136261;
  for (let i = 0; i < id.length; i++) s = Math.imul(s ^ id.charCodeAt(i), 16777619);
}
export function rnd(): number {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- placing shapes: moves the polygon, never the dot screen or the brush angle -----------

let ma = 1, mb = 0, mc = 0, md = 1, me = 0, mf = 0;
export function place(x: number, y: number, rot: number, scale: number, fn: () => void, sy = scale): void {
  const o = [ma, mb, mc, md, me, mf];
  const c = Math.cos(rot), n = Math.sin(rot);
  const a = c * scale, b = n * scale, cc = -n * sy, d = c * sy;
  [ma, mb, mc, md, me, mf] = [
    o[0] * a + o[2] * b, o[1] * a + o[3] * b, o[0] * cc + o[2] * d, o[1] * cc + o[3] * d,
    o[0] * x + o[2] * y + o[4], o[1] * x + o[3] * y + o[5],
  ];
  fn();
  [ma, mb, mc, md, me, mf] = o;
}
const X = (x: number, y: number): number => ma * x + mc * y + me;
const Y = (x: number, y: number): number => mb * x + md * y + mf;

// ---- shapes -----------------------------------------------------------------

/** "x,y x,y* ..." ; a star makes a hard corner, everything else is one cut of the scissors */
function parse(spec: string): { p: Poly; hard: boolean[] } {
  const p: Poly = [];
  const hard: boolean[] = [];
  for (const t of spec.trim().split(/\s+/)) {
    const star = t.endsWith('*');
    const [x, y] = (star ? t.slice(0, -1) : t).split(',').map(Number);
    p.push(X(x, y), Y(x, y));
    hard.push(star);
  }
  return { p, hard };
}

function smooth(p: Poly, hard: boolean[], closed: boolean): Poly {
  const n = p.length / 2;
  const out: Poly = [];
  const segs = closed ? n : n - 1;
  const at = (i: number): number => (closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i)));
  for (let i = 0; i < segs; i++) {
    const i0 = at(i - 1) * 2, i1 = at(i) * 2, i2 = at(i + 1) * 2, i3 = at(i + 2) * 2;
    const x1 = p[i1], y1 = p[i1 + 1], x2 = p[i2], y2 = p[i2 + 1];
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const h1 = hard[i1 / 2], h2 = hard[i2 / 2];
    // tangents scaled to this segment, so long and short neighbours do not make loops
    let ax = dx, ay = dy, bx = dx, by = dy;
    if (!h1) {
      const l0 = Math.hypot(x1 - p[i0], y1 - p[i0 + 1]) || len;
      const k = len / (l0 + len || 1);
      ax = (x2 - p[i0]) * k; ay = (y2 - p[i0 + 1]) * k;
    }
    if (!h2) {
      const l3 = Math.hypot(p[i3] - x2, p[i3 + 1] - y2) || len;
      const k = len / (l3 + len || 1);
      bx = (p[i3] - x1) * k; by = (p[i3 + 1] - y1) * k;
    }
    const m = Math.max(1, Math.ceil(len / (h1 && h2 ? 3 : 1.15)));
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t;
      const c1 = 2 * t3 - 3 * t2 + 1, c2 = t3 - 2 * t2 + t, c3 = -2 * t3 + 3 * t2, c4 = t3 - t2;
      out.push(c1 * x1 + c2 * ax + c3 * x2 + c4 * bx, c1 * y1 + c2 * ay + c3 * y2 + c4 * by);
    }
  }
  if (!closed) out.push(p[p.length - 2], p[p.length - 1]);
  return out;
}

const NX: number[] = [];
const NY: number[] = [];
function normals(p: Poly, closed: boolean): number {
  const n = p.length / 2;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = closed ? (i + n - 1) % n : Math.max(0, i - 1);
    const b = closed ? (i + 1) % n : Math.min(n - 1, i + 1);
    const dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1];
    const l = Math.hypot(dx, dy) || 1;
    NX[i] = dy / l;
    NY[i] = -dx / l;
    area += p[i * 2] * p[b * 2 + 1] - p[b * 2] * p[i * 2 + 1];
  }
  if (closed && area < 0) for (let i = 0; i < n; i++) { NX[i] = -NX[i]; NY[i] = -NY[i]; }
  return n;
}

/** nobody cuts a straight line at a matchbox factory */
function wobble(p: Poly, amp: number, closed: boolean): Poly {
  if (amp <= 0) return p;
  const n = normals(p, closed);
  let len = 0;
  for (let i = 1; i < n; i++) len += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
  const k1 = Math.max(2, Math.round(len / 26)), k2 = Math.max(3, Math.round(len / 13)), k3 = Math.max(5, Math.round(len / 6));
  const a = rnd() * TAU, b = rnd() * TAU, c = rnd() * TAU;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    const w = amp * (Math.sin(t * k1 + a) + Math.sin(t * k2 + b) * 0.55 + Math.sin(t * k3 + c) * 0.3);
    p[i * 2] += NX[i] * w;
    p[i * 2 + 1] += NY[i] * w;
  }
  return p;
}

/** closed shape */
export function sh(spec: string, amp = 0.28): Poly {
  const { p, hard } = parse(spec);
  return wobble(smooth(p, hard, true), amp, true);
}
/** open line */
export function op(spec: string, amp = 0.15): Poly {
  const { p, hard } = parse(spec);
  return wobble(smooth(p, hard, false), amp, false);
}
export function ell(cx: number, cy: number, rx: number, ry = rx, rot = 0, amp = 0.28): Poly {
  const k = Math.hypot(ma, mb);
  const n = Math.max(9, Math.ceil(((rx + ry) * Math.PI * k) / 1.25));
  const c = Math.cos(rot), q = Math.sin(rot);
  const p: Poly = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, u = Math.cos(a) * rx, v = Math.sin(a) * ry;
    const x = cx + u * c - v * q, y = cy + u * q + v * c;
    p.push(X(x, y), Y(x, y));
  }
  return wobble(p, Math.min(amp, (Math.min(rx, ry) * k) / 9), true);
}
/** radius by angle, for frills, stars and splats */
export function polar(cx: number, cy: number, n: number, f: (a: number, i: number) => number, sy = 1, rot = 0): Poly {
  const p: Poly = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rot, r = f(a - rot, i);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * sy;
    p.push(X(x, y), Y(x, y));
  }
  return p;
}
/** a line given some meat; w maps 0..1 along the line to a half width */
export function tube(line: Poly, w: number | ((t: number) => number)): Poly {
  const n = normals(line, false);
  const a: Poly = [], b: Poly = [];
  const k = Math.hypot(ma, mb);
  const f = typeof w === 'number' ? () => w * k : (t: number): number => w(t) * k;
  // round caps
  const cap = (i: number, dir: number): void => {
    const r = f(i / (n - 1)), tx = -NY[i] * dir, ty = NX[i] * dir;
    const m = Math.max(2, Math.ceil(r));
    for (let j = 1; j < m; j++) {
      const t = (j / m) * Math.PI, c = Math.cos(t) * r * dir, q = Math.sin(t) * r;
      a.push(line[i * 2] + NX[i] * c + tx * q, line[i * 2 + 1] + NY[i] * c + ty * q);
    }
  };
  for (let i = 0; i < n; i++) {
    const r = f(i / (n - 1));
    a.push(line[i * 2] + NX[i] * r, line[i * 2 + 1] + NY[i] * r);
  }
  cap(n - 1, 1);
  for (let i = n - 1; i >= 0; i--) {
    const r = f(i / (n - 1));
    b.push(line[i * 2] - NX[i] * r, line[i * 2 + 1] - NY[i] * r);
  }
  for (const v of b) a.push(v);
  cap(0, -1);
  return a;
}
/** what a jaw takes out of a biscuit */
export function bite(cx: number, cy: number, r: number, lobes = 7, rot = 0): Poly {
  return polar(cx, cy, lobes * 7, (a) => r * (0.84 + 0.2 * Math.abs(Math.sin((a * lobes) / 2))), 1, rot);
}

// ---- plates -----------------------------------------------------------------

function trace(g: G, p: Poly, dx = 0, dy = 0): void {
  g.moveTo(p[0] + dx, p[1] + dy);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] + dx, p[i + 1] + dy);
  g.closePath();
}
/** colour plate */
export function flat(g: G, p: Poly, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  trace(g, p, OFF_X, OFF_Y);
  g.fill();
}
/** line plate, solid */
export function solid(g: G, p: Poly, color = INK): void {
  g.fillStyle = color;
  g.beginPath();
  trace(g, p);
  g.fill();
}
/** everything fn draws stays inside p */
export function within(g: G, p: Poly, fn: () => void): void {
  g.save();
  g.beginPath();
  trace(g, p);
  g.clip();
  fn();
  g.restore();
}
/** everything fn draws stays outside p */
export function without(g: G, p: Poly, fn: () => void): void {
  g.save();
  g.beginPath();
  g.rect(-300, -300, 600, 600);
  trace(g, p);
  g.clip('evenodd');
  fn();
  g.restore();
}

/** the brush: thin where the light is, fat at the bottom right */
export function ink(g: G, p: Poly, w = 1, color = INK): void {
  const n = normals(p, true);
  const ph = rnd() * TAU, k = Math.max(2, Math.round(n / 11));
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const lit = NX[i] * 0.6 + NY[i] * 0.8;
    const o = w * (0.95 + 1.35 * Math.max(0, lit) + 0.22 * Math.sin((i / n) * TAU * k + ph));
    const x = p[i * 2] + NX[i] * o, y = p[i * 2 + 1] + NY[i] * o;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.closePath();
  for (let i = n - 1; i >= 0; i--) {
    const o = w * (0.42 + 0.14 * Math.sin((i / n) * TAU * (k + 1) - ph));
    const x = p[i * 2] - NX[i] * o, y = p[i * 2 + 1] - NY[i] * o;
    if (i < n - 1) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.closePath();
  g.fill();
}
/** one open brush stroke with tapering ends; w is the full width in the middle */
export function brush(g: G, line: Poly, w = 1.4, color = INK, taper = 0.7): void {
  const n = normals(line, false);
  const ph = rnd() * TAU;
  const half = (i: number): number => {
    const t = i / (n - 1);
    return (w / 2) * (1 - taper + taper * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.92 + 0.05))), 0.6)) * (1 + 0.12 * Math.sin(t * 9 + ph));
  };
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const h = half(i);
    if (i) g.lineTo(line[i * 2] + NX[i] * h, line[i * 2 + 1] + NY[i] * h);
    else g.moveTo(line[0] + NX[0] * h, line[1] + NY[0] * h);
  }
  for (let i = n - 1; i >= 0; i--) g.lineTo(line[i * 2] - NX[i] * half(i), line[i * 2 + 1] - NY[i] * half(i));
  g.closePath();
  g.fill();
}
/** the same stroke straight from a spec */
export const stroke = (g: G, spec: string, w = 1.4, color = INK, taper = 0.7): void => brush(g, op(spec), w, color, taper);

/** the shared dot screen; cov gets x, y and the position inside the box from -1 to 1 */
export function screen(g: G, p: Poly, color: string, cov: (u: number, v: number, x: number, y: number) => number): void {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < p.length; i += 2) {
    if (p[i] < x0) x0 = p[i];
    if (p[i] > x1) x1 = p[i];
    if (p[i + 1] < y0) y0 = p[i + 1];
    if (p[i + 1] > y1) y1 = p[i + 1];
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 || 1, hy = (y1 - y0) / 2 || 1;
  const m = Math.ceil(Math.hypot(hx, hy) / PITCH) + 1;
  const ci = Math.round((cx * SC + cy * SS) / PITCH), cj = Math.round((-cx * SS + cy * SC) / PITCH);
  g.fillStyle = color;
  g.beginPath();
  for (let i = ci - m; i <= ci + m; i++) {
    for (let j = cj - m; j <= cj + m; j++) {
      const x = (i * SC - j * SS) * PITCH, y = (i * SS + j * SC) * PITCH;
      const u = (x - cx) / hx, v = (y - cy) / hy;
      if (u < -1.12 || u > 1.12 || v < -1.12 || v > 1.12) continue;
      const c = cov(u, v, x, y);
      if (c <= 0.02) continue;
      const r = PITCH * 0.7 * Math.sqrt(Math.min(1, c));
      g.moveTo(x + OFF_X + r, y + OFF_Y);
      g.arc(x + OFF_X, y + OFF_Y, r, 0, TAU);
    }
  }
  g.fill();
}
/** shade that turns away from a light at the top left */
export const round = (k = 0.8, d0 = 0.8, d1 = 1.65, lx = -0.45, ly = -0.55) => (u: number, v: number): number => {
  const t = (Math.hypot(u - lx, v - ly) - d0) / (d1 - d0);
  return t <= 0 ? 0 : k * Math.min(1, t);
};
/** shade that grows along a direction */
export const slope = (a: number, from = -0.2, to = 1, k = 0.8) => (u: number, v: number): number => {
  const t = (u * Math.cos(a) + v * Math.sin(a) - from) / (to - from);
  return t <= 0 ? 0 : k * Math.min(1, t);
};

/**
 * One cut shape: paper, colour plate, dots, whatever fn prints inside it, then the brush line.
 * The paper peeks out at the bottom right where the plates miss each other.
 */
export function body(g: G, p: Poly, color: string, shade?: string, fn?: () => void, w = 1, cov = round()): void {
  solid(g, p, PAPER);
  if (shade || fn) {
    g.save();
    g.beginPath();
    trace(g, p, OFF_X, OFF_Y);
    g.clip();
    g.fillStyle = color;
    g.fillRect(-200, -200, 400, 400);
    if (shade) screen(g, p, shade, cov);
    fn?.();
    g.restore();
  } else flat(g, p, color);
  if (w > 0) ink(g, p, w);
}

/** draw whole(), minus the hole, with the torn edge showing what is inside */
export function chomped(g: G, shape: Poly, hole: Poly, flesh: string, shade: string, whole: () => void, rim = 4): void {
  without(g, hole, whole);
  g.save();
  g.beginPath();
  trace(g, shape);
  g.clip();
  without(g, hole, () => {
    g.lineJoin = 'round';
    g.beginPath();
    trace(g, hole);
    g.lineWidth = (rim + 1.3) * 2;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = rim * 2;
    g.strokeStyle = flesh;
    g.stroke();
  });
  g.lineWidth = 1.5;
  g.strokeStyle = INK;
  g.beginPath();
  trace(g, hole);
  g.stroke();
  g.restore();
  if (shade) {
    g.save();
    g.beginPath();
    trace(g, shape);
    g.clip();
    without(g, hole, () => {
      g.setLineDash([1.6, 3.4]);
      g.lineWidth = 1.5;
      g.strokeStyle = shade;
      g.beginPath();
      trace(g, scale(hole, 1 + (rim * 0.55) / extent(hole)));
      g.stroke();
    });
    g.restore();
  }
}
function extent(p: Poly): number {
  let a = 1e9, b = -1e9;
  for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); }
  return (b - a) / 2 || 1;
}
/** grow a polygon about its own middle */
export function scale(p: Poly, k: number, dx = 0, dy = 0): Poly {
  let x = 0, y = 0;
  const n = p.length / 2;
  for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; }
  x /= n; y /= n;
  return p.map((v, i) => (i & 1 ? y + (v - y) * k + dy : x + (v - x) * k + dx));
}

// ---- small parts ------------------------------------------------------------

/** a dot of line plate */
export function spot(g: G, x: number, y: number, r: number, color = INK, ry = r): void {
  solid(g, ell(x, y, r, ry, 0, 0.1), color);
}
/** a cheap cartoon eye. lid 0 = wide awake, 1 = shut */
export function eye(g: G, x: number, y: number, r: number, look: number, tilt: number, lid = 0, lidColor = PAPER, pupil = 0.5): void {
  const p = ell(x, y, r, r * 1.08, 0, 0.12);
  solid(g, p, '#fdf0d2');
  within(g, p, () => {
    spot(g, x + look * r * 0.5, y + tilt * r * 0.5, r * pupil);
    if (lid > 0) {
      const ly = y - r * 1.1 + r * 2.2 * lid;
      solid(g, sh(`${x - r * 1.5},${y - r * 1.6}* ${x + r * 1.5},${y - r * 1.6}* ${x + r * 1.5},${ly}* ${x - r * 1.5},${ly}*`, 0), lidColor);
      solid(g, sh(`${x - r * 1.5},${ly - 0.35}* ${x + r * 1.5},${ly - 0.35}* ${x + r * 1.5},${ly + 0.5}* ${x - r * 1.5},${ly + 0.5}*`, 0));
    }
  });
  ink(g, p, Math.min(0.75, r * 0.26));
}
/** printed lettering; both plates if back is given */
export function word(g: G, t: string, x: number, y: number, size: number, color: string, rot = 0, back = '', font = 'Bagel Fat One'): void {
  g.save();
  g.transform(ma, mb, mc, md, me, mf);
  g.translate(x, y);
  g.rotate(rot);
  g.font = `${size}px '${font}'`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (back) {
    g.lineJoin = 'round';
    g.lineWidth = size * 0.22;
    g.strokeStyle = back;
    g.strokeText(t, 0, 0);
  }
  g.fillStyle = color;
  g.fillText(t, 0, 0);
  g.restore();
}
/** four-point sparkle */
export function star4(cx: number, cy: number, r: number, inner = 0.26, rot = 0): Poly {
  return polar(cx, cy, 8, (_, i) => (i & 1 ? r * inner : r), 1, rot);
}
