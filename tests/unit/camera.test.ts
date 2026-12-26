import { describe, expect, it } from 'vitest';
import { BOX, fitCamera, makeCamera, toWorldX, toWorldY } from '../../src/game/camera.ts';

const SCREENS = [[320, 568], [360, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [568, 320], [844, 390], [1280, 720], [1920, 1080], [2560, 1080], [3440, 1440], [600, 600]];
const INSETS = [{ top: 0, right: 0, bottom: 0, left: 0 }, { top: 47, right: 0, bottom: 34, left: 0 }, { top: 0, right: 44, bottom: 21, left: 44 }];

describe('camera fit', () => {
  it.each(SCREENS)('keeps the whole arena visible on %i x %i', (w, h) => {
    for (const i of INSETS) {
      const c = makeCamera();
      fitCamera(c, w, h, i);
      expect(c.s).toBeGreaterThan(0);
      // the arena box stays on screen, inside the insets (portrait lets it use the bottom inset's side of the screen)
      expect(toWorldX(c, i.left)).toBeLessThanOrEqual(-BOX.x + 1e-6);
      expect(toWorldX(c, w - i.right)).toBeGreaterThanOrEqual(BOX.x - 1e-6);
      expect(toWorldY(c, i.top)).toBeLessThanOrEqual(BOX.top + 1e-6);
      expect(toWorldY(c, h - (c.portrait ? 0 : i.bottom))).toBeGreaterThanOrEqual(BOX.bottom - 1e-6);
    }
  });
});
