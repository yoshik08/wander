/** The horseshoe of teeth. World units, y points down, x is centred. */

export const THROAT_X = 0;
export const THROAT_Y = 172;
export const THROAT_R = 36;
export const ROOT_X = 0;
export const ROOT_Y = 212;
export const HOME_X = 0;
export const HOME_Y = 78;
export const TIP_R = 17;
export const TOOTH_D = 19; // half depth of the chewing band
export const RING_A = 122;
export const RING_B = 145;
export const RING_YC = -50;
export const LEG_END = 115;
export const RING_CY = -30; // pucker shrinks towards here
export const LIPS_Y = RING_YC - RING_B; // front teeth line
export const REACH = { x0: -172, x1: 172, y0: -268, y1: 150 };

export interface ToothBase {
  x: number;
  y: number;
  nx: number;
  ny: number;
  w: number; // half width
  kind: number; // 0 incisor 1 canine 2 premolar 3 molar
}

const SIDE = [52, 52, 52, 46, 46, 42, 42, 42];
const KIND = [3, 3, 3, 2, 2, 1, 0, 0];

/** Arc-length walk from the back-left molar over the front to the back-right molar. */
export function buildRing(): ToothBase[] {
  const pts: { x: number; y: number }[] = [];
  const n = 400;
  for (let i = 0; i <= n; i++) {
    const t = i / n; // left side, back to front
    const legLen = LEG_END - RING_YC;
    const arc = 210.5;
    const d = t * (legLen + arc);
    if (d < legLen) pts.push({ x: -RING_A, y: LEG_END - d });
    else {
      const a = ((d - legLen) / arc) * (Math.PI / 2);
      pts.push({ x: -RING_A * Math.cos(a), y: RING_YC - RING_B * Math.sin(a) });
    }
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = cum[cum.length - 1];
  const scale = total / SIDE.reduce((a, b) => a + b, 0);
  const left: ToothBase[] = [];
  let at = 0;
  for (let k = 0; k < SIDE.length; k++) {
    const w = (SIDE[k] * scale) / 2;
    const c = at + w;
    at += w * 2;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < c) i++;
    const f = (c - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f;
    const y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f;
    let tx = pts[i].x - pts[i - 1].x;
    let ty = pts[i].y - pts[i - 1].y;
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    left.push({ x, y, nx: ty, ny: -tx, w, kind: KIND[k] });
  }
  const out = left.slice();
  for (let k = left.length - 1; k >= 0; k--) {
    const t = left[k];
    out.push({ x: -t.x, y: t.y, nx: -t.nx, ny: t.ny, w: t.w, kind: t.kind });
  }
  return out;
}

/** 1 on the tooth centreline, below 1 inside the mouth, above 1 outside it. */
export function ringK(x: number, y: number, scale: number): number {
  const sx = x / scale;
  const sy = (y - RING_CY) / scale + RING_CY;
  if (sy >= RING_YC) return Math.abs(sx) / RING_A;
  const ey = (sy - RING_YC) / RING_B;
  return Math.sqrt((sx / RING_A) * (sx / RING_A) + ey * ey);
}

/** ringK for something with a position; the answer goes into `RK[0]`, because returning a fraction allocates one */
export const RK = new Float64Array(1);
export function ringOf(f: { x: number; y: number }, scale: Float64Array): void {
  const sx = f.x / scale[0];
  const sy = (f.y - RING_CY) / scale[0] + RING_CY;
  if (sy >= RING_YC) RK[0] = Math.abs(sx) / RING_A;
  else {
    const ey = (sy - RING_YC) / RING_B;
    RK[0] = Math.sqrt((sx / RING_A) * (sx / RING_A) + ey * ey);
  }
}
