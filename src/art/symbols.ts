/** Thirteen flavour marks, used on the drops that fall and on the stamps in the corner of the screen. */
import type { FlavourId } from '../sim/foods.ts';
import type { Picture } from './index.ts';
import { INK, MINT } from './palette.ts';
import * as I from './inks.ts';
import { body, brush, ell, flat, op, place, polar, sh, solid, spot, stroke, type G } from './ink.ts';

type Mark = (g: G, fg: string, bg: string) => void;
/** every mark fits a circle of radius 7 */
const MARK: Record<FlavourId, Mark> = {
  hot(g, fg, bg) {
    solid(g, sh('1,-8* 4.4,-3 6,1.4 4.4,5.6 0,7.2 -4.6,5.6 -6,1.4 -4.8,-3.4* -2.4,-1.4 -1.4,-4.4', 0.1), fg);
    solid(g, sh('0.6,-0.6* 2.8,3 1.6,5.6 -1.4,5.6 -2.6,3.2 -0.6,1.8', 0), bg);
  },
  sour(g, fg, bg) {
    place(0, -0.6, -0.35, 1, () => {
      solid(g, sh('-7.8,-2.6* 7.8,-2.6* 6,3.4 0,6.4 -6,3.4', 0), fg);
      for (const a of [0.42, 1.18, 1.95, 2.72]) {
        const w = 0.29, r = 6;
        solid(g, sh(`${Math.cos(a) * 1.3},${-1.4 + Math.sin(a) * 0.9}* ${Math.cos(a - w) * r},${-1.7 + Math.sin(a - w) * r * 0.98} ${Math.cos(a + w) * r},${-1.7 + Math.sin(a + w) * r * 0.98}`, 0), bg);
      }
    });
  },
  cold(g, fg) {
    for (let i = 0; i < 6; i++) place(0, 0, (i * Math.PI) / 3 + 0.2, 1, () => {
      brush(g, op('0,0 0,-7.4', 0), 2, fg, 0);
      brush(g, op('-2.6,-6.4* 0,-3.8* 2.6,-6.4*', 0), 1.5, fg, 0);
    });
  },
  fizz(g, fg, bg) {
    solid(g, ell(-1.8, 2.2, 4.8, 4.7, 0, 0), fg);
    solid(g, ell(-1.8, 2.2, 3.1, 3, 0, 0), bg);
    solid(g, sh('-4.2,1.6 -3,0 -1.4,-0.2 -2.8,1.8', 0), fg);
    solid(g, ell(4, -2.4, 2.5, 2.5, 0, 0), fg);
    solid(g, ell(-1.6, -5.4, 1.7, 1.7, 0, 0), fg);
    solid(g, ell(5.2, 3.4, 1.2, 1.2, 0, 0), fg);
  },
  sweet(g, fg, bg) {
    solid(g, sh('2,2 2.2,6 3.6,8 5,6 5,1', 0), fg);
    solid(g, polar(-0.4, -1, 6, () => 6.8, 1, Math.PI / 6), fg);
    solid(g, polar(-0.4, -1, 6, () => 4.4, 1, Math.PI / 6), bg);
    solid(g, sh('-3,-2 -1.4,-4 0.4,-3.8 -1.6,-1.2', 0), fg);
  },
  bitter(g, fg, bg) {
    // the ring under every cup
    solid(g, polar(-0.4, 0, 30, (a) => 6.1 + Math.sin(a * 3) * 0.5 + Math.sin(a * 7 + 1) * 0.2), fg);
    solid(g, polar(-0.1, 0.3, 30, (a) => 4 + Math.sin(a * 2 + 1) * 0.45), bg);
    solid(g, sh('3,-1* 8,-2.4* 8,-0.6* 3.4,0.6*', 0), bg);
    spot(g, 6.4, -5.4, 1.2, fg);
    spot(g, 6.8, 4.6, 0.9, fg);
  },
  funk(g, fg, bg) {
    // a wedge with a vein in it, and an opinion
    solid(g, sh('-7.6,1.4* 3.4,-4.4 6,-3.8 7.4,-1* 7.4,6* -7.4,7*', 0.1), fg);
    brush(g, op('-7.6,1.8* 7.4,-0.6*', 0), 0.9, bg, 0);
    solid(g, sh('-4.6,3.6 -2,2.2 0.2,3.6 2.6,1.6 5.6,2 4,3.6 5.4,5 2,4.6 0,6 -1.6,4.8', 0), bg);
    stroke(g, '-4.4,-1.8 -5.8,-3.6 -4,-5.4 -5.2,-7.4', 1.4, fg, 0.4);
    stroke(g, '-0.6,-3.8 -2,-5.4 -0.4,-7 -1.4,-8.4', 1.4, fg, 0.4);
  },
  mint(g, fg, bg) {
    place(0, 0, -0.75, 1, () => {
      solid(g, sh('-6.6,0 -4,-3.4 -1.6,-3.6* -0.6,-4.6 2.4,-3.8* 3.6,-4 5,-2* 8.4,0* 5,2* 3.6,4 2.4,3.8* -0.6,4.6 -1.6,3.6* -4,3.4', 0), fg);
      brush(g, op('-9,0.6 -2,-0.2 6,0', 0), 1.2, bg, 0.5);
      for (const x of [-3, 0, 3]) { brush(g, op(`${x},0 ${x + 1.8},-2.4`, 0), 0.9, bg, 0.6); brush(g, op(`${x},0 ${x + 1.8},2.4`, 0), 0.9, bg, 0.6); }
      brush(g, op('-9,0.6 -6,0.1', 0), 1.6, fg, 0);
    });
  },
  booze(g, fg, bg) {
    place(0.6, 0.4, 0.34, 1, () => {
      solid(g, sh('-5,-6.4* 5,-6.4* 3.8,6.4* -3.8,6.4*', 0.1), fg);
      solid(g, sh('-3.5,-5.2* 3.5,-5.2* 3.1,-0.6* -3.4,-3*', 0), bg);
      solid(g, sh('-1.8,0.6* 1.2,1.4* 0.6,4* -2,3.4*', 0), bg);
    });
    stroke(g, '-7.2,-1.4 -7.8,1.4 -6.4,4', 1.3, fg);
    stroke(g, '7.6,-3 8.2,-0.4 7.2,2', 1.3, fg);
  },
  garlic(g, fg, bg) {
    solid(g, sh('-0.8,-8* 1.4,-7.6* 1.4,-4 5.6,-0.4 6.6,3.4 4,6.6 0,6.4 -4,6.6 -6.6,3.4 -5.6,-0.4 -1.4,-4', 0), fg);
    brush(g, op('-0.7,-2.8 -2.7,1 -1.7,5.4', 0), 1.2, bg, 0.5);
    brush(g, op('0.7,-2.8 2.7,1 1.7,5.4', 0), 1.2, bg, 0.5);
  },
  metal(g, fg) {
    solid(g, sh('2.6,-8* -4.6,1.2* -0.6,1* -2.8,8* 4.8,-1.8* 0.8,-1.4*', 0), fg);
  },
  numb(g, fg, bg) {
    solid(g, ell(0, 0, 6.8, 6.6, 0, 0.1), fg);
    for (const x of [-2.7, 2.7]) {
      brush(g, op(`${x - 1.4},-2.6 ${x + 1.4},0.2`, 0), 1.3, bg, 0);
      brush(g, op(`${x + 1.4},-2.6 ${x - 1.4},0.2`, 0), 1.3, bg, 0);
    }
    brush(g, op('-3,3.2 3,3.2', 0), 1.3, bg, 0);
    solid(g, sh('0.4,3* 2.8,3* 2.6,5.4 0.8,5.4', 0), bg);
  },
  gum(g, fg, bg) {
    // blown, about to be regretted
    solid(g, ell(0, -2.4, 5.7, 5.5, 0, 0.1), fg);
    brush(g, op('-3.8,-2.6 -3,-5.4 -0.6,-6.4', 0), 1.4, bg, 0.4);
    solid(g, sh('-6.2,5 -3,2.8 0,4 3,2.8 6.2,5 3,7.6 0,8 -3,7.6', 0), bg);
    solid(g, sh('-5.4,5.1 -2.6,3.6 0,4.7 2.6,3.6 5.4,5.1 2.6,7.1 0,7.4 -2.6,7.1', 0), fg);
    solid(g, ell(0, 5.4, 1.7, 0.8, 0, 0), bg);
  },
};

const TINT: Record<FlavourId, [string, string, string]> = {
  hot: [I.RED, I.DEEP, I.BUTTER],
  sour: [I.LEMON, I.LIME, INK],
  cold: [I.ICE, I.SKY, INK],
  fizz: [I.BLUE, I.PLUM, I.CREAM],
  sweet: [I.YOLK, I.ORANGE, INK],
  bitter: [I.BROWN, I.CHOC, I.CREAM],
  funk: [I.CREAM, I.STEEL, I.BLUE],
  mint: [I.JADE, I.MOSS, I.CREAM],
  booze: [I.PLUM, I.NIGHT, I.BUTTER],
  garlic: ['#efe3ea', I.LILAC, I.PLUM],
  metal: [I.STEEL, I.SLATE, INK],
  numb: [I.SLATE, I.NIGHT, I.CREAM],
  gum: [I.AQUA, I.BLUE, I.CREAM],
};

function drop(id: string, tint: [string, string, string], mark?: Mark): Picture {
  return {
    id, box: 21, states: 1, edge: 'loud',
    draw: (g) => place(0, 0.2, 0, 0.94, () => {
      place(0, 0.8, 0.12, 1, () => {
        body(g, sh('0.6,-14.4* 4.4,-8 9.4,-2.4 11,3.6 8.4,9.4 2.6,12 -3,12 -8.6,9.4 -11,3.6 -9.2,-2.4 -4,-8', 0.3), tint[0], tint[1]);
      });
      if (mark) place(-0.4, 2.8, 0, 0.94, () => mark(g, tint[2], tint[0]));
      else {
        flat(g, sh('-7.4,3 -6,-1.4 -2.6,-5 -4,-0.4 -4.4,4.6 -6.4,6', 0.1), '#fffaf0');
        stroke(g, '5,7.4 1.6,8.6 -1.4,7.6', 1.5, INK);
      }
    }),
  };
}
const IDS = Object.keys(MARK) as FlavourId[];
export const DROPS: Picture[] = [drop('drop', [I.CREAM, I.SAND, INK]), ...IDS.map((id) => drop(`drop:${id}`, TINT[id], MARK[id]))];

/** a round rubber stamp, a bit under-inked at the rim */
export function stamp(g: G, r: number, ring: string): void {
  solid(g, polar(0, 0, 64, (a) => r + Math.sin(a * 5 + 1) * 0.18 + Math.sin(a * 11) * 0.12), INK);
  solid(g, polar(0, 0, 60, (a) => r * 0.89 + Math.sin(a * 4) * 0.12), ring);
  solid(g, polar(0, 0, 60, (a) => r * 0.81 + Math.sin(a * 3 + 2) * 0.13), INK);
}
export const STAMPS: Picture[] = IDS.map((id): Picture => ({
  id: `flavour:${id}`, box: 11, states: 1, edge: 'none',
  draw(g) {
    stamp(g, 10.6, MINT);
    place(0, 0, 0, 0.9, () => MARK[id](g, MINT, INK));
  },
}));
