/** Soft tissue: gums, lips, the floor of the mouth and the tongue. One vertex buffer, rebuilt every frame in place. */
import { LEG_END, RING_A, RING_B, RING_CY, RING_YC, ROOT_X, ROOT_Y } from '../sim/ring.ts';
import { K, Z } from './shaders.ts';

const STRIDE = 7;
export const MESH_STRIDE = STRIDE * 4;

const VX = new Float64Array(6);
const PR = new Uint32Array(1);
export class Mesh {
  readonly data: Float32Array;
  readonly u: Uint32Array;
  readonly idx: Uint16Array;
  n = 0;
  k = 0;
  constructor(verts: number, indices: number) {
    this.data = new Float32Array(verts * STRIDE);
    this.u = new Uint32Array(this.data.buffer);
    this.idx = new Uint16Array(indices);
  }
  clear(): void {
    this.n = 0;
    this.k = 0;
  }
  room(v: number, i: number): boolean {
    return (this.n + v) * STRIDE <= this.data.length && this.k + i <= this.idx.length;
  }
  /** the vertex waits in `VX`; numbers handed over as arguments would be boxed on the heap, thousands of times a frame */
  w(): number {
    const o = this.n * STRIDE;
    const f = this.data;
    f[o] = VX[0];
    f[o + 1] = VX[1];
    f[o + 2] = VX[2];
    f[o + 3] = VX[3];
    f[o + 4] = VX[4];
    f[o + 5] = VX[5];
    this.u[o + 6] = PR[0];
    return this.n++;
  }
  v(x: number, y: number, a: number, b: number, c: number, d: number, par: number): number {
    const o = this.n * STRIDE;
    const f = this.data;
    f[o] = x;
    f[o + 1] = y;
    f[o + 2] = a;
    f[o + 3] = b;
    f[o + 4] = c;
    f[o + 5] = d;
    this.u[o + 6] = par;
    return this.n++;
  }
  tri(a: number, b: number, c: number): void {
    const i = this.idx;
    i[this.k++] = a;
    i[this.k++] = b;
    i[this.k++] = c;
  }
}
export const par = (kind: number, zone: number, amt = 0): number => (kind | (zone << 8) | (Math.round(amt * 255) << 16) | (255 << 24)) >>> 0;

// ------------------------------------------------------------------ the closed curve round the mouth

const PER = 5;
const RING_N = 16 * PER;
const LOW_N = 26;
export const LOOP = RING_N + LOW_N;
const SIDE = [52, 52, 52, 46, 46, 42, 42, 42];

/** the horseshoe, then under the throat back to the start; offsets go outwards */
const bx = new Float32Array(LOOP + 1);
const by = new Float32Array(LOOP + 1);
const bnx = new Float32Array(LOOP + 1);
const bny = new Float32Array(LOOP + 1);
export const phase = new Float32Array(LOOP + 1);
const arc = new Float32Array(LOOP + 1);
/** 1 on the horseshoe, falling to 0 under the throat */
const ringy = new Float32Array(LOOP + 1);
const flx = new Float32Array(LOOP + 1);
const fly = new Float32Array(LOOP + 1);

(function build(): void {
  const px: number[] = [], py: number[] = [], cum = [0];
  const legLen = LEG_END - RING_YC, a0 = 210.5;
  for (let i = 0; i <= 400; i++) {
    const d = (i / 400) * (legLen + a0);
    if (d < legLen) {
      px.push(-RING_A);
      py.push(LEG_END - d);
    } else {
      const a = ((d - legLen) / a0) * (Math.PI / 2);
      px.push(-RING_A * Math.cos(a));
      py.push(RING_YC - RING_B * Math.sin(a));
    }
    if (i) cum.push(cum[i - 1] + Math.sqrt((px[i] - px[i - 1]) * (px[i] - px[i - 1]) + (py[i] - py[i - 1]) * (py[i] - py[i - 1])));
  }
  const total = cum[400];
  const k = total / SIDE.reduce((a, b) => a + b, 0);
  const at = (len: number): [number, number] => {
    let i = 1;
    while (i < 400 && cum[i] < len) i++;
    const f = (len - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return [px[i - 1] + (px[i] - px[i - 1]) * f, py[i - 1] + (py[i] - py[i - 1]) * f];
  };
  let start = 0;
  for (let t = 0; t < 8; t++) {
    for (let j = 0; j < PER; j++) {
      const i = t * PER + j;
      const [x, y] = at(start + (j / PER) * SIDE[t] * k);
      bx[i] = x;
      by[i] = y;
      phase[i] = t + j / PER;
      // the mirrored half
      const m = RING_N - i;
      bx[m] = -x;
      by[m] = y;
      phase[m] = 16 - phase[i];
    }
    start += SIDE[t] * k;
  }
  bx[RING_N / 2] = 0;
  by[RING_N / 2] = RING_YC - RING_B;
  phase[RING_N / 2] = 8;
  for (let i = 0; i <= RING_N; i++) {
    ringy[i] = 1;
    flx[i] = 0;
  }
  for (let j = 1; j <= LOW_N; j++) {
    const i = RING_N + j;
    const f = (j / LOW_N) * Math.PI;
    bx[i] = RING_A * Math.cos(f);
    by[i] = LEG_END + 49 * Math.pow(Math.sin(f), 0.9);
    phase[i] = 16;
    ringy[i] = Math.max(0, 1 - Math.min(j, LOW_N - j) / 7);
    flx[i] = 97 * Math.cos(f) * (1 - 0.14 * Math.sin(f * 2) * Math.sign(Math.cos(f)));
    fly[i] = LEG_END + 105 * Math.sin(f);
  }
  for (let i = 0; i <= LOOP; i++) {
    const a = i === 0 ? LOOP - 1 : i - 1, b = i === LOOP ? 1 : i + 1;
    const dx = bx[b] - bx[a], dy = by[b] - by[a];
    const l = Math.sqrt(dx * dx + dy * dy) || 1;
    bnx[i] = dy / l;
    bny[i] = -dx / l;
    arc[i] = i ? arc[i - 1] + Math.sqrt((bx[i] - bx[i - 1]) * (bx[i] - bx[i - 1]) + (by[i] - by[i - 1]) * (by[i] - by[i - 1])) : 0;
  }
})();

/** this frame's curve, after pucker */
export const lx = new Float32Array(LOOP + 1);
export const ly = new Float32Array(LOOP + 1);
/** how far out the upper teeth sit along the curve */
export const lift = new Float32Array(LOOP + 1);

/** ring scale, tooth offsets (16) and how open the lower lip is (1 rest) */
export function pose(ring: number, off: Float32Array): void {
  for (let i = 0; i <= LOOP; i++) {
    const r = 1 + (ring - 1) * ringy[i];
    lx[i] = bx[i] * r;
    ly[i] = (by[i] - RING_CY) * r + RING_CY;
  }
  for (let i = 0; i <= RING_N; i++) {
    const p = phase[i] - 0.5;
    const a = Math.max(0, Math.min(15, Math.floor(p)));
    const b = Math.min(15, a + 1);
    let f = Math.max(0, Math.min(1, p - a));
    f = f * f * (3 - 2 * f);
    lift[i] = off[a] + (off[b] - off[a]) * f;
  }
  const l0 = off[15], l1 = off[0];
  for (let j = 1; j <= LOW_N; j++) {
    const f = j / LOW_N;
    lift[RING_N + j] = l0 + (l1 - l0) * f;
  }
}

/** flesh between the lips and the floor */
export function flesh(m: Mesh, lipBase: number, lipK: number): void {
  if (!m.room(LOOP + 2, LOOP * 3)) return;
  const pr = par(K.flat, Z.gum, 0.0);
  PR[0] = pr;
  const c = m.v(0, 40, 90, 90, 0, 0, pr);
  const s = m.n;
  for (let i = 0; i <= LOOP; i++) {
    const o = lipBase + 4 + (lift[i] - 33) * lipK;
    VX[0] = lx[i] + bnx[i] * o; VX[1] = ly[i] + bny[i] * o; VX[2] = 90; VX[3] = 90; VX[4] = phase[i]; VX[5] = arc[i]; m.w();
  }
  for (let i = 0; i < LOOP; i++) m.tri(c, s + i, s + i + 1);
}

export function floor(m: Mesh): void {
  if (!m.room((LOOP + 1) * 2 + 1, LOOP * 9)) return;
  const pr = par(K.floor, Z.mouth);
  PR[0] = pr;
  const cy = 30;
  const c = m.v(0, cy, 110, 0, Math.abs(172 - cy), 0, pr);
  const s = m.n;
  for (let i = 0; i <= LOOP; i++) {
    let x = lx[i] - bnx[i] * 24, y = ly[i] - bny[i] * 24;
    if (i > RING_N) {
      x = flx[i];
      y = fly[i];
    }
    const dx = -x, dy = cy - y;
    const l = Math.sqrt(dx * dx + dy * dy) || 1;
    const k = Math.min(0.8, 52 / l);
    const ix = x + dx * k, iy = y + dy * k;
    VX[0] = x; VX[1] = y; VX[2] = -1.5; VX[3] = phase[i]; VX[4] = Math.sqrt(x * x + (y - 172) * (y - 172)); VX[5] = 0; m.w();
    VX[0] = ix; VX[1] = iy; VX[2] = k * l - 1.5; VX[3] = phase[i]; VX[4] = Math.sqrt(ix * ix + (iy - 172) * (iy - 172)); VX[5] = 0; m.w();
  }
  for (let i = 0; i < LOOP; i++) {
    const a = s + i * 2;
    m.tri(a, a + 1, a + 2);
    m.tri(a + 1, a + 3, a + 2);
    m.tri(c, a + 1, a + 3);
  }
}

/** the gum the upper teeth grow from */
export function upperGum(m: Mesh, lipBase: number, lipK: number): void {
  if (!m.room((RING_N + 1) * 2, RING_N * 6)) return;
  const pr = par(K.band, Z.gum);
  PR[0] = pr;
  const s = m.n;
  for (let i = 0; i <= RING_N; i++) {
    const a = lift[i] + 12;
    const b = Math.max(a + 10, lipBase + 5 + (lift[i] - 33) * lipK);
    const w = b - a;
    VX[0] = lx[i] + bnx[i] * a; VX[1] = ly[i] + bny[i] * a; VX[2] = 0; VX[3] = w; VX[4] = phase[i]; VX[5] = arc[i]; m.w();
    VX[0] = lx[i] + bnx[i] * b; VX[1] = ly[i] + bny[i] * b; VX[2] = w; VX[3] = 0; VX[4] = phase[i]; VX[5] = arc[i]; m.w();
  }
  for (let i = 0; i < RING_N; i++) {
    const a = s + i * 2;
    m.tri(a, a + 1, a + 2);
    m.tri(a + 1, a + 3, a + 2);
  }
}

/** all the way round; thick at the bottom, a little cupid's bow at the top */
export function lips(m: Mesh, lipBase: number, lipK: number, width: number, puff: number): void {
  if (!m.room((LOOP + 1) * 2, LOOP * 6)) return;
  const pr = par(K.lip, Z.lip);
  PR[0] = pr;
  const s = m.n;
  for (let i = 0; i <= LOOP; i++) {
    const o = lipBase + (lift[i] - 33) * lipK;
    const low = i > RING_N ? Math.sin(((i - RING_N) / LOW_N) * Math.PI) : 0;
    const w = width + low * 5 + puff + (i > 34 && i < 46 ? Math.abs(i - 40) * 0.7 - 3 : 0);
    VX[0] = lx[i] + bnx[i] * o; VX[1] = ly[i] + bny[i] * o; VX[2] = 0; VX[3] = w; VX[4] = phase[i]; VX[5] = arc[i]; m.w();
    VX[0] = lx[i] + bnx[i] * (o + w); VX[1] = ly[i] + bny[i] * (o + w); VX[2] = w; VX[3] = 0; VX[4] = phase[i]; VX[5] = arc[i]; m.w();
  }
  for (let i = 0; i < LOOP; i++) {
    const a = s + i * 2;
    m.tri(a, a + 1, a + 2);
    m.tri(a + 1, a + 3, a + 2);
  }
}

// ------------------------------------------------------------------ the tongue

const SEG = 26;
export const tx = new Float32Array(SEG + 1);
export const ty = new Float32Array(SEG + 1);
export const tw = new Float32Array(SEG + 1);
/** tangent at the tip */
export const tip = { x: 0, y: 78, dx: 0, dy: -1, len: 1, w: 21 };

/**
 * A fat limb from the root to the tip. (cx, cy) is the lagging elbow, (ex, ey) the lagging neck: a cubic whose middle always
 * arrives a little late, which is what makes it meat.
 */
export function tongue(
  m: Mesh, gx: number, gy: number, cx: number, cy: number, ex: number, ey: number, swell: number, squash: number, wave: number, time: number, lump: number, fast: number,
): void {
  const y0 = ROOT_Y + 6;
  let len = 0;
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG, q = 1 - t;
    const a = q * q * q, b = 3 * q * q * t, c = 3 * q * t * t, d = t * t * t;
    tx[i] = a * ROOT_X + b * cx + c * ex + d * gx;
    ty[i] = a * y0 + b * cy + c * ey + d * gy;
    if (i) len += Math.sqrt((tx[i] - tx[i - 1]) * (tx[i] - tx[i - 1]) + (ty[i] - ty[i - 1]) * (ty[i] - ty[i - 1]));
  }
  const fat = swell * 3.3;
  let dist = 0;
  const pr = par(K.tongue, Z.tongue, fast);
  PR[0] = pr;
  const s = m.n;
  if (!m.room((SEG + 1) * 2 + 2, SEG * 6 + 6)) return;
  tip.len = len;
  let dx = 0, dy = -1;
  for (let i = 0; i <= SEG; i++) {
    const a = i ? i - 1 : 0, b = i < SEG ? i + 1 : SEG;
    let ddx = tx[b] - tx[a], ddy = ty[b] - ty[a];
    const l = Math.sqrt(ddx * ddx + ddy * ddy);
    if (l > 0.001) {
      ddx /= l;
      ddy /= l;
      dx = ddx;
      dy = ddy;
    }
    if (i) dist += Math.sqrt((tx[i] - tx[i - 1]) * (tx[i] - tx[i - 1]) + (ty[i] - ty[i - 1]) * (ty[i] - ty[i - 1]));
    const t = i / SEG;
    // narrow where it leaves the throat, a paddle at the end
    let w = 17.5 + fat * 0.9 + 4.5 * smooth(t, 0.35, 0.95) + 2.2 * Math.sin(t * 9 - time * 4) * wave * (1 - t * 0.6);
    if (lump > 0) w += lump * 3 * Math.sin(t * 17 + 1) * Math.sin(t * 5.3);
    w *= 1 - squash * 0.22 * smooth(t, 0.2, 0.9);
    if (t > 0.86) w += squash * 3 * smooth(t, 0.86, 1);
    tw[i] = w;
    const pad = w + 6.5;
    const nx = -dy, ny = dx;
    const past = dist - len;
    VX[0] = tx[i] + nx * pad; VX[1] = ty[i] + ny * pad; VX[2] = pad; VX[3] = past; VX[4] = w; VX[5] = dist; m.w();
    VX[0] = tx[i] - nx * pad; VX[1] = ty[i] - ny * pad; VX[2] = -pad; VX[3] = past; VX[4] = w; VX[5] = dist; m.w();
  }
  tip.x = gx;
  tip.y = gy;
  tip.dx = dx;
  tip.dy = dy;
  const w = tw[SEG];
  tip.w = w;
  const e = w + 7, pad = w + 6.5;
  VX[0] = gx + dx * e - dy * pad; VX[1] = gy + dy * e + dx * pad; VX[2] = pad; VX[3] = e; VX[4] = w; VX[5] = len + e; m.w();
  VX[0] = gx + dx * e + dy * pad; VX[1] = gy + dy * e - dx * pad; VX[2] = -pad; VX[3] = e; VX[4] = w; VX[5] = len + e; m.w();
  for (let i = 0; i <= SEG; i++) {
    const a = s + i * 2;
    m.tri(a, a + 1, a + 2);
    m.tri(a + 1, a + 3, a + 2);
  }
}
const smooth = (t: number, a: number, b: number): number => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** a sagging or stretched thread of something between two points */
export function strand(m: Mesh, x0: number, y0: number, x1: number, y1: number, sag: number, w0: number, w1: number, zone: number): void {
  const N = 6;
  if (!m.room((N + 1) * 2, N * 6)) return;
  const pr = par(K.string, zone);
  PR[0] = pr;
  const s = m.n;
  const dx = x1 - x0, dy = y1 - y0;
  const l = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / l, ny = dx / l;
  for (let i = 0; i <= N; i++) {
    const t = i / N, q = Math.sin(Math.PI * t);
    const w = w0 + (w1 - w0) * q;
    const x = x0 + dx * t, y = y0 + dy * t + sag * q;
    const p = w + 2.4;
    VX[0] = x + nx * p; VX[1] = y + ny * p; VX[2] = p; VX[3] = 0; VX[4] = w; VX[5] = t * l; m.w();
    VX[0] = x - nx * p; VX[1] = y - ny * p; VX[2] = -p; VX[3] = 0; VX[4] = w; VX[5] = t * l; m.w();
  }
  for (let i = 0; i < N; i++) {
    const a = s + i * 2;
    m.tri(a, a + 1, a + 2);
    m.tri(a + 1, a + 3, a + 2);
  }
}
