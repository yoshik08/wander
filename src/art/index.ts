/** STUB. The art track replaces the drawings; the shape of this module is frozen. */
import { FOOD_LIST } from '../sim/foods.ts';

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
for (const f of FOOD_LIST) {
  ART[f.id] = {
    id: f.id, box: f.r + 6, states: 1, edge: f.cls === 'hazard' ? 'white' : f.cls === 'loud' ? 'loud' : 'gold',
    draw(g) {
      g.fillStyle = '#b5652a';
      g.beginPath();
      g.arc(0, 0, f.r, 0, 7);
      g.fill();
    },
  };
}
/** One picture with its sticker edge, on its own canvas, at the given density. */
export function bake(id: string, state: number, pxPerUnit: number): HTMLCanvasElement {
  const p = ART[id];
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil((p ? p.box : 10) * 2 * pxPerUnit);
  const g = c.getContext('2d')!;
  g.scale(pxPerUnit, pxPerUnit);
  if (p) {
    g.translate(p.box, p.box);
    p.draw(g, state);
  }
  return c;
}
/** For the codex: fit the picture into the canvas, as a flat silhouette if it is still unknown. */
export function drawPicture(id: string, canvas: HTMLCanvasElement, silhouette: boolean): void {
  const p = ART[id];
  const g = canvas.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (!p) return;
  const c = bake(id, 0, canvas.width / (p.box * 2));
  g.drawImage(c, 0, 0, canvas.width, canvas.height);
  if (silhouette) {
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#1d1330';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = 'source-over';
  }
}
