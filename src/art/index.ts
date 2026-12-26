/** Every picture in the game, printed in code at boot. The shape of this module is frozen; the drawings live next door. */
import { GOLD, INK, WHITE } from './palette.ts';
import { seed, word, type G } from './ink.ts';
import { QUIET } from './quiet.ts';
import { LOUD } from './loud.ts';
import { HAZARDS } from './hazards.ts';
import { DROPS, STAMPS } from './symbols.ts';
import { PROPS } from './props.ts';
import { ODD } from './odd.ts';
import { HEADS } from './heads.ts';

export interface Picture {
  id: string;
  /** half size of the drawing box in world units, sticker edge included */
  box: number;
  /** how many damage states exist: 1 = just whole, 2 = whole + bitten, 3 = whole + bitten + nearly gone */
  states: number;
  /** coloured sticker edge drawn around the silhouette */
  edge: 'gold' | 'white' | 'loud' | 'none';
  /** draws in world units, centred on 0,0, y down, facing up / right as it would lie on a tooth */
  draw(g: CanvasRenderingContext2D, state: number): void;
}

export const ART: Record<string, Picture> = {};
for (const p of [...QUIET, ...LOUD, ...HAZARDS, ...DROPS, ...STAMPS, ...PROPS, ...ODD, ...HEADS]) ART[p.id] = p;

// ---- sticker edges ----------------------------------------------------------

function sheet(size: number): { c: HTMLCanvasElement; g: G } {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, g: c.getContext('2d', { willReadFrequently: true })! };
}
let scratch: { c: HTMLCanvasElement; g: G }[] = [];
/** two reusable work sheets; baking runs a few hundred times at boot */
function work(i: number, size: number): { c: HTMLCanvasElement; g: G } {
  if (scratch.length < 2) scratch = [sheet(size), sheet(size)];
  const w = scratch[i];
  w.g.setTransform(1, 0, 0, 1, 0, 0);
  w.g.globalCompositeOperation = 'source-over';
  if (w.c.width !== size) w.c.width = w.c.height = size;
  else w.g.clearRect(0, 0, size, size);
  return w;
}
function dye(g: G, size: number, color: string): void {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = 'source-over';
}
/** stamp a sheet around in a circle: the cheapest way to grow any silhouette, holes included */
function grow(to: G, from: HTMLCanvasElement, r: number, lean = 0): void {
  const n = Math.max(10, Math.min(64, Math.round(r * 3)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    to.drawImage(from, Math.cos(a) * r + lean, Math.sin(a) * r + lean);
  }
}

/** walks around the silhouette at a fixed distance: x, y and the way out, in pixels */
function skirt(g: G, size: number, dist: number, step: number): { x: number; y: number; nx: number; ny: number }[] {
  const d = g.getImageData(0, 0, size, size).data;
  const rim: number[] = [];
  let top = -1;
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const i = (y * size + x) * 4 + 3;
      if (d[i] < 128 || (d[i - 4] > 127 && d[i + 4] > 127 && d[i - size * 4] > 127 && d[i + size * 4] > 127)) continue;
      if (top < 0) top = rim.length;
      rim.push(x + 0.5, y + 0.5);
    }
  }
  const out: { x: number; y: number; nx: number; ny: number }[] = [];
  if (top < 0) return out;
  let x = rim[top], y = rim[top + 1] - dist;
  for (let k = 0; k < 700; k++) {
    let best = 1e9, bx = 0, by = 0;
    for (let i = 0; i < rim.length; i += 2) {
      const q = (rim[i] - x) ** 2 + (rim[i + 1] - y) ** 2;
      if (q < best) { best = q; bx = rim[i]; by = rim[i + 1]; }
    }
    const l = Math.sqrt(best) || 1, nx = (x - bx) / l, ny = (y - by) / l;
    x = bx + nx * dist;
    y = by + ny * dist;
    if (k > 12 && Math.hypot(x - out[0].x, y - out[0].y) < step) break;
    out.push({ x, y, nx, ny });
    x -= ny * step;
    y += nx * step;
  }
  return out;
}
const jitter = (i: number): number => ((Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1 + 1) % 1;

/** danger: a torn, spiky star around the thing */
function jag(to: G, art: G, size: number, k: number): void {
  const path = skirt(art, size, 3 * k, 0.8 * k);
  if (!path.length) return;
  const n = Math.max(9, Math.round((path.length * 0.8) / 5.4));
  to.beginPath();
  for (let i = 0; i < n; i++) {
    for (const tip of [0, 1]) {
      const p = path[Math.floor(((i + tip * 0.5 + (jitter(i * 2 + tip) - 0.5) * 0.22) / n) * path.length + path.length) % path.length];
      const o = (tip ? 2.6 + jitter(i + 9) * 1.2 : -0.7) * k;
      const x = p.x + p.nx * o, y = p.y + p.ny * o;
      if (i + tip) to.lineTo(x, y);
      else to.moveTo(x, y);
    }
  }
  to.closePath();
  to.lineJoin = 'miter';
  to.miterLimit = 3;
  to.lineWidth = 1.5 * k;
  to.strokeStyle = INK;
  to.stroke();
  to.fillStyle = WHITE;
  to.fill();
}
/** special dinner: little rays outside the second ring */
function rays(to: G, art: G, size: number, k: number): void {
  const path = skirt(art, size, 4.4 * k, 0.8 * k);
  if (!path.length) return;
  const n = Math.max(8, Math.round((path.length * 0.8) / 7.2));
  to.beginPath();
  for (let i = 0; i < n; i++) {
    const p = path[Math.floor((i / n) * path.length)];
    const l = (i & 1 ? 1.5 : 2.5) * k, w = 0.95 * k;
    to.moveTo(p.x - p.ny * w, p.y + p.nx * w);
    to.lineTo(p.x + p.nx * l - p.ny * w * 0.55, p.y + p.ny * l + p.nx * w * 0.55);
    to.lineTo(p.x + p.nx * l + p.ny * w * 0.55, p.y + p.ny * l - p.nx * w * 0.55);
    to.lineTo(p.x + p.ny * w, p.y - p.nx * w);
    to.closePath();
  }
  to.lineJoin = 'round';
  to.lineWidth = 1.2 * k;
  to.strokeStyle = INK;
  to.stroke();
  to.fillStyle = GOLD;
  to.fill();
}

function print(p: Picture, g: G, state: number, k: number, size: number): void {
  g.setTransform(k, 0, 0, k, size / 2, size / 2);
  seed(p.id);
  p.draw(g, Math.max(0, Math.min(p.states - 1, state)));
}

/** One picture with its sticker edge, on its own canvas, at the given density. */
export function bake(id: string, state: number, pxPerUnit: number): HTMLCanvasElement {
  const p = ART[id];
  const size = Math.max(1, Math.ceil((p ? p.box : 10) * 2 * pxPerUnit));
  const out = sheet(size);
  if (!p) return out.c;
  if (p.edge === 'none') {
    print(p, out.g, state, pxPerUnit, size);
    return out.c;
  }
  const art = work(0, size);
  print(p, art.g, state, pxPerUnit, size);
  const k = pxPerUnit;
  if (p.edge === 'white') jag(out.g, art.g, size, k);
  else {
    if (p.edge === 'loud') rays(out.g, art.g, size, k);
    // gold border, a touch fatter at the bottom right, inside a dark keyline so it still reads on a tooth
    const rim = work(1, size);
    grow(rim.g, art.c, 2.45 * k, 0.2 * k);
    dye(rim.g, size, INK);
    grow(out.g, rim.c, (p.edge === 'loud' ? 1.35 : 0.65) * k);
    dye(rim.g, size, GOLD);
    out.g.drawImage(rim.c, 0, 0);
  }
  out.g.drawImage(art.c, 0, 0);
  return out.c;
}

/** For the codex: fit the picture into the canvas, as a flat silhouette if it is still unknown. */
export function drawPicture(id: string, canvas: HTMLCanvasElement, silhouette: boolean): void {
  const p = ART[id];
  const g = canvas.getContext('2d')!;
  const w = canvas.width, h = canvas.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  if (!p) return;
  const size = Math.min(w, h), k = size / (p.box * 2);
  const at = (c: HTMLCanvasElement): void => g.drawImage(c, Math.round((w - c.width) / 2), Math.round((h - c.height) / 2));
  if (!silhouette) {
    at(bake(id, 0, k));
    return;
  }
  const art = sheet(size);
  print(p, art.g, 0, k, size);
  dye(art.g, size, INK);
  // a question printed in the same dark tin, one shade up, only where there is something to ask about
  art.g.setTransform(k, 0, 0, k, size / 2, size / 2);
  art.g.globalCompositeOperation = 'source-atop';
  word(art.g, '?', 0, p.box * 0.06, p.box * 1.05, '#43315f', -0.12, '', 'Modak');
  const rim = work(1, size);
  grow(rim.g, art.c, 1.1 * k);
  dye(rim.g, size, INK);
  at(rim.c);
  at(art.c);
}
