/** Shelf packer plus the list of what sits where. Frames are plain numbers so the frame path never looks anything up by name. */
import type { Gpu } from './gl.ts';

export interface Job {
  name: string;
  /** box in world units around the anchor (0,0) */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** pixels per world unit */
  d: number;
  /** draws in world units, or hands over a finished canvas */
  draw?: (g: CanvasRenderingContext2D) => void;
  canvas?: HTMLCanvasElement;
}

const PAD = 3;
/** numbers per frame: u0 v0 u1 v1, half width, half height, centre offset x, y */
const STRIDE = 8;

export class Atlas {
  readonly w: number;
  readonly h: number;
  readonly f = new Float32Array(STRIDE * 2048);
  private readonly names = new Map<string, number>();
  count = 0;
  tex: WebGLTexture | null = null;
  /** rows below this belong to the current face */
  private hostTop = 0;
  private hostH = 0;
  private full = 0;
  private jobs: Job[] = [];
  private hostCanvas: HTMLCanvasElement | null = null;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.f.fill(0);
    this.count = 1; // frame 0 is empty
  }
  id(name: string): number {
    return this.names.get(name) ?? 0;
  }
  private slot(name: string): number {
    let i = this.names.get(name);
    if (i === undefined) {
      i = this.count++;
      this.names.set(name, i);
    }
    return i;
  }
  add(...j: Job[]): void {
    for (const x of j) {
      this.jobs.push(x);
      this.slot(x.name);
    }
  }

  private place(jobs: Job[], top: number, bottom: number): { j: Job; x: number; y: number; w: number; h: number }[] {
    const items = jobs.map((j) => ({ j, x: 0, y: 0, w: Math.ceil((j.x1 - j.x0) * j.d) + 1, h: Math.ceil((j.y1 - j.y0) * j.d) + 1 }));
    if (jobs.length) items.sort((a, b) => b.h - a.h);
    let x = 1, y = top + 1, row = 0;
    for (const it of items) {
      if (x + it.w + PAD * 2 > this.w) {
        x = 1;
        y += row + PAD * 2;
        row = 0;
      }
      if (y + it.h + PAD * 2 > bottom) throw new Error(`atlas full at ${it.j.name}`);
      it.x = x + PAD;
      it.y = y + PAD;
      x += it.w + PAD * 2;
      row = Math.max(row, it.h);
    }
    this.full = y + row + PAD * 2;
    return items;
  }
  private paint(g: CanvasRenderingContext2D, jobs: Job[], top: number, bottom: number): void {
    for (const it of this.place(jobs, top, bottom)) {
      const { j } = it;
      g.save();
      const oy = it.y - (g.canvas.height === this.h ? 0 : this.hostTop);
      g.beginPath();
      g.rect(it.x - PAD, oy - PAD, it.w + PAD * 2, it.h + PAD * 2);
      g.clip();
      if (j.canvas) g.drawImage(j.canvas, it.x, oy, it.w, it.h);
      else {
        g.translate(it.x, oy);
        g.scale(j.d, j.d);
        g.translate(-j.x0, -j.y0);
        j.draw!(g);
      }
      g.restore();
      const o = this.slot(j.name) * STRIDE;
      const f = this.f;
      f[o] = it.x / this.w;
      f[o + 1] = it.y / this.h;
      f[o + 2] = (it.x + it.w) / this.w;
      f[o + 3] = (it.y + it.h) / this.h;
      f[o + 4] = it.w / j.d / 2;
      f[o + 5] = it.h / j.d / 2;
      f[o + 6] = j.x0 + it.w / j.d / 2;
      f[o + 7] = j.y0 + it.h / j.d / 2;
    }
  }

  /** Everything that never changes, uploaded once. The bottom hostH rows stay free for the face. */
  build(gpu: Gpu, hostH: number): void {
    const { gl } = gpu;
    this.hostH = hostH;
    this.hostTop = this.h - hostH;
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const g = c.getContext('2d')!;
    this.paint(g, this.jobs, 0, this.hostTop);
    this.tex = gpu.texture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, this.w, this.h);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    c.width = c.height = 1;
  }
  get used(): number {
    return this.full;
  }
  /** Re-bake the face parts into their own rows of the same texture. */
  buildHost(gpu: Gpu, jobs: Job[]): void {
    const { gl } = gpu;
    const c = (this.hostCanvas ??= document.createElement('canvas'));
    if (c.width !== this.w || c.height !== this.hostH) {
      c.width = this.w;
      c.height = this.hostH;
    }
    const g = c.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const keep = this.full;
    this.paint(g, jobs, this.hostTop, this.h);
    this.full = keep;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, this.hostTop, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  /** a part this face does not have */
  blank(name: string): void {
    this.f.fill(0, this.slot(name) * STRIDE, (this.slot(name) + 1) * STRIDE);
  }
}

export const FLOATS = 12;
/** Instanced quads. Layers are ranges of one array. */
/** x, y, rot, scale x, scale y, shade, alpha of the next sprite. Arguments would box every one of them on the heap. */
export const SP = new Float64Array(7);
export class Batch {
  readonly max: number;
  readonly data: Float32Array;
  readonly u: Uint32Array;
  n = 0;
  private readonly f: Float32Array;
  constructor(max: number, atlas: Atlas) {
    this.max = max;
    this.data = new Float32Array(max * FLOATS);
    this.u = new Uint32Array(this.data.buffer);
    this.f = atlas.f;
  }
  /** a frame under a full 2x2 matrix; the anchor lands on x, y */
  put(frame: number, x: number, y: number, a: number, b: number, c: number, d: number, tint: number, mode: number, zone: number, p: number, alpha: number): void {
    if (this.n >= this.max || frame === 0 || alpha <= 0.003) return;
    const o = this.n++ * FLOATS;
    const q = frame * 8;
    const f = this.f, w = this.data;
    const hw = f[q + 4], hh = f[q + 5], ox = f[q + 6], oy = f[q + 7];
    w[o] = a * hw;
    w[o + 1] = b * hw;
    w[o + 2] = c * hh;
    w[o + 3] = d * hh;
    w[o + 4] = x + a * ox + c * oy;
    w[o + 5] = y + b * ox + d * oy;
    w[o + 6] = f[q];
    w[o + 7] = f[q + 1];
    w[o + 8] = f[q + 2];
    w[o + 9] = f[q + 3];
    this.u[o + 10] = tint;
    this.u[o + 11] = (mode | (zone << 8) | ((p < 0 ? 0 : p > 1 ? 255 : p * 255) << 16) | (((alpha > 1 ? 255 : alpha * 255) | 0) << 24)) >>> 0;
  }
  /** the sprite waiting in `SP`, rotated and scaled */
  go(frame: number, tint: number, mode: number, zone: number): void {
    const alpha = SP[6];
    if (this.n >= this.max || frame === 0 || alpha <= 0.003) return;
    const o = this.n++ * FLOATS;
    const q = frame * 8;
    const f = this.f, w = this.data;
    const hw = f[q + 4], hh = f[q + 5], ox = f[q + 6], oy = f[q + 7];
    const co = Math.cos(SP[2]), si = Math.sin(SP[2]);
    const a = co * SP[3], b = si * SP[3], c = -si * SP[4], d = co * SP[4], p = SP[5];
    w[o] = a * hw;
    w[o + 1] = b * hw;
    w[o + 2] = c * hh;
    w[o + 3] = d * hh;
    w[o + 4] = SP[0] + a * ox + c * oy;
    w[o + 5] = SP[1] + b * ox + d * oy;
    w[o + 6] = f[q];
    w[o + 7] = f[q + 1];
    w[o + 8] = f[q + 2];
    w[o + 9] = f[q + 3];
    this.u[o + 10] = tint;
    this.u[o + 11] = (mode | (zone << 8) | ((p < 0 ? 0 : p > 1 ? 255 : p * 255) << 16) | (((alpha > 1 ? 255 : alpha * 255) | 0) << 24)) >>> 0;
  }
  /** rotation and scale */
  spin(frame: number, x: number, y: number, rot: number, sx: number, sy: number, tint: number, mode: number, zone: number, p = 0, alpha = 1): void {
    const c = Math.cos(rot), s = Math.sin(rot);
    this.put(frame, x, y, c * sx, s * sx, -s * sy, c * sy, tint, mode, zone, p, alpha);
  }
  eye(x: number, y: number, rot: number, r: number, ry: number, px: number, py: number, pr: number, lid: number, low: number, style: number, slant: number, spin: number): void {
    if (this.n >= this.max) return;
    const o = this.n++ * FLOATS;
    const w = this.data;
    const c = Math.cos(rot) * 1.22, s = Math.sin(rot) * 1.22;
    w[o] = c * r;
    w[o + 1] = s * r;
    w[o + 2] = -s * ry;
    w[o + 3] = c * ry;
    w[o + 4] = x;
    w[o + 5] = y;
    w[o + 6] = px;
    w[o + 7] = py;
    w[o + 8] = pr;
    w[o + 9] = lid;
    const b = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0);
    this.u[o + 10] = (b(low) | (style << 8) | (b(slant * 0.5 + 0.5) << 16) | (b(spin - Math.floor(spin)) << 24)) >>> 0;
    this.u[o + 11] = (2 | (255 << 24)) >>> 0;
  }
}
