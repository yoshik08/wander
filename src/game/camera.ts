import type { Camera } from '../contracts.ts';

/** The arena that must always be visible, in world units. */
export const BOX = { x: 180, top: -345, bottom: 235 };

export function makeCamera(): Camera {
  return { w: 1, h: 1, s: 1, cx: 0, cy: 0, top: 0, right: 0, bottom: 0, left: 0, portrait: true };
}

/**
 * Portrait: the arena sits high and everything left over goes under it, to the thumb.
 * Landscape: the arena is as tall as the screen and the face fills the sides.
 */
export function fitCamera(c: Camera, w: number, h: number, inset: { top: number; right: number; bottom: number; left: number }): void {
  c.w = w;
  c.h = h;
  c.top = inset.top;
  c.right = inset.right;
  c.bottom = inset.bottom;
  c.left = inset.left;
  c.portrait = h > w * 1.05;
  const aw = w - inset.left - inset.right;
  const ah = h - inset.top - (c.portrait ? 0 : inset.bottom);
  const bh = BOX.bottom - BOX.top;
  c.s = Math.min(aw / (BOX.x * 2), ah / bh);
  const spare = ah - bh * c.s;
  c.cx = inset.left + aw / 2;
  c.cy = inset.top + Math.min(spare * 0.24, 64) - BOX.top * c.s;
}
export const toWorldX = (c: Camera, px: number): number => (px - c.cx) / c.s;
export const toWorldY = (c: Camera, py: number): number => (py - c.cy) / c.s;
