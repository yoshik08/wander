/** Things that hurt. The torn white edge is added when they are baked; these are just the culprits. */
import type { Picture } from './index.ts';
import { INK } from './palette.ts';
import * as I from './inks.ts';
import { body, brush, chomped, ell, eye, flat, op, place, screen, sh, slope, solid, spot, star4, stroke, without, bite, type G } from './ink.ts';

const nasty = (id: string, r: number, states: number, draw: (g: G, state: number) => void, k = 1, dx = 0, dy = 0): Picture =>
  ({ id, box: r + 9, states, edge: 'white', draw: (g, state) => place(dx, dy, 0, k, () => draw(g, state)) });

export const HAZARDS: Picture[] = [
  nasty('stone', 9, 2, (g, state) => place(0, 0, 0.5, 1, () => {
    const p = sh('0,-11* 5,-6.4 7.4,0 5.6,6.6 0,10.4* -5.6,6.6 -7.4,0 -5,-6.4', 0.35);
    const whole = (): void => {
      body(g, p, I.TAN, I.BROWN, () => flat(g, sh('-5.4,-0.6 -4,-5 -1.6,-7.4 -2.4,-3 -3.4,1', 0.1), I.BUTTER));
      for (const l of ['0.4,-8 1.6,-3 0,1 1,7.4', '-2.4,-2 -3.4,3 -1.6,6', '4,-4.6 4.6,0 3.4,4.4']) stroke(g, l, 1.5, INK, 0.8);
    };
    if (!state) whole();
    else {
      chomped(g, p, bite(8, -8, 9.4, 5, 0.4), I.BUTTER, I.TAN, whole, 2.2);
      stroke(g, '-6,2* -2.4,0.4* -1,3.4* 3,2.4*', 1.7, INK, 0.3);
    }
  }), 0.95),

  nasty('bone', 14, 2, (g, state) => place(0, 0, -0.34, 1, () => {
    // what is left of the fish, printed on the fish
    const shade = sh('-15,0 -10,-7.4 0,-8.4 8,-4 11.4,-2 17,-7.6* 16,0 17,7.6* 11.4,2 8,4 0,8.4 -10,7.4');
    const all = (): void => {
      solid(g, shade);
      const s = op('-6,0 2,-0.6 13,0', 0.1);
      brush(g, s, 2.8, I.CREAM, 0);
      for (const [x, l] of [[-2, 6.4], [1.8, 5.8], [5.6, 4.2], [9, 2.6]]) {
        stroke(g, `${x},0 ${x + 1.2},${-l * 0.6} ${x + 3},${-l}`, 2, I.CREAM, 0.35);
        stroke(g, `${x},0 ${x + 1.2},${l * 0.6} ${x + 3},${l}`, 2, I.CREAM, 0.35);
      }
      solid(g, sh('12,0 15.6,-5.6* 14.8,0 15.6,5.6*', 0), I.CREAM);
      const h = sh('-16.4,1.4 -13.4,-5 -8,-7 -4.4,-4.4 -4,0 -4.6,4.8 -8.4,6.8 -12.4,5.4* -11.4,3*', 0.2);
      body(g, h, I.CREAM, I.SAND, undefined, 0.8);
      stroke(g, '-11,-3.6 -7.6,-0.4', 1.6, INK, 0.2);
      stroke(g, '-7.6,-3.8 -11,-0.2', 1.6, INK, 0.2);
    };
    if (state) {
      const gap = sh('3.4,-14* 1.6,-4* 5,-1* 2.6,3* 4.4,14* 30,14* 30,-14*', 0);
      without(g, gap, all);
    } else all();
  }), 0.9, -1.6, 0),

  nasty('wasp', 12, 1, (g) => place(0, 0, -0.1, 1, () => {
    const wing = (spec: string): void => body(g, sh(spec), I.ICE, I.SKY, undefined, 0.85);
    wing('0,-4* -9,-9 -13.4,-15.4 -8,-17.4 -1.4,-12 2.4,-5*');
    wing('1,-4* -1.4,-11 1.4,-18.4 6.4,-17 6.4,-10 4,-4*');
    // the pointed end
    stroke(g, '-13,8 -17.6,13.4', 2.6, INK, 0.7);
    const ab = sh('1,-4 -5,-5.4 -11,-1.6 -14.4,4.4 -15,10* -9,9.6 -3,7 1.6,3');
    body(g, ab, I.LEMON, I.YOLK, () => {
      for (const l of ['-3,-8 -1.4,0 -2.4,10', '-8,-6 -6.4,1.6 -7,11', '-13,-2 -11,4.4 -11.4,12']) stroke(g, l, 2.9, INK, 0);
    });
    for (const l of ['2,3 0.4,9 3,12.4', '5,3.4 5.4,9 8.6,11.4']) stroke(g, l, 1.7, INK, 0.3);
    body(g, ell(4, -0.4, 4.8, 4.4), I.NIGHT, INK, undefined, 0.9);
    body(g, ell(10.4, -1, 5.4, 5.2), I.LEMON, I.YOLK, undefined, 1);
    stroke(g, '11.4,-5.4 13,-10.4 16.4,-11.4', 1.6, INK, 0.2);
    stroke(g, '8.8,-5.6 9.4,-10.6 12,-13.6', 1.6, INK, 0.2);
    eye(g, 11.8, -1.4, 3, 0.4, 0.3);
    stroke(g, '7.6,-4.6 14.6,-2.2', 2.1, INK, 0.3);
  }), 0.82, -0.6, 1.2),

  nasty('coal', 13, 1, (g) => {
    const f = sh('-10,-5 -11.4,-11 -8.4,-15* -5.4,-11.4 -2,-19* 2.4,-12.4 6,-16.4* 9,-10 9.4,-4', 0.2);
    body(g, f, I.ORANGE, I.RED, () => { flat(g, sh('-7,-5 -6.4,-9.4* -3.6,-7.4 -1,-13* 2,-7.6 4.6,-10* 6.4,-5', 0), I.BUTTER); }, 0.9);
    const p = sh('-6,-8.4* 3,-9.6* 10,-5.4* 13.6,2.4* 9.4,10.4* 1,12.6* -8,11* -13.4,4.6* -12.4,-3.4*', 0.4);
    body(g, p, I.NIGHT, INK, () => {
      flat(g, sh('-6,-9* 3,-10* 0,-3* -8,-1* -12.4,-4*', 0), I.SLATE);
      flat(g, sh('3,-10* 10,-6* 6,1* 0,-3*', 0), '#4a4768');
      for (const l of ['-13,2* -7,1* -4.4,5.4* 1,3.4* 4,8* 9,6* 13,3*', '1,3.4* 0,-3* 3,-9*', '-4.4,5.4* -5.4,12*', '4,8* 3.4,13*']) {
        stroke(g, l, 3.4, I.RED, 0.2);
        stroke(g, l, 1.7, I.YOLK, 0.2);
      }
    }, 1.1);
  }, 0.86, 0, 1),

  nasty('banger', 14, 1, (g) => {
    // dressed as fruit
    const fuse = '2.4,-9 4.4,-15 11,-14.4';
    stroke(g, fuse, 4.2, INK, 0.05);
    stroke(g, fuse, 2, I.LEAF, 0.05);
    body(g, star4(12.6, -14, 7, 0.42, 0.35), I.YOLK, undefined, () => flat(g, star4(12.6, -14, 3.6, 0.5, 0.35), I.CREAM), 0.8);
    body(g, ell(-1.6, 2, 13, 12.4, 0, 0.3), I.RED, I.DEEP, () => flat(g, sh('-11.4,0 -9.6,-6 -5,-9 -7,-4 -8.4,1.4', 0.1), I.SALMON), 1.15);
    body(g, sh('-3.4,-10* 6,-11.4* 7,-7.4* -2.6,-6*', 0.15), I.SLATE, undefined, undefined, 0.85);
    // not a cherry
    body(g, sh('-9,-2.4* -2.8,0.6* -4.4,3 -7.4,2.4', 0), '#fdf0d2', undefined, () => spot(g, -4.6, 1.2, 1.2), 0.6);
    body(g, sh('6.4,-2.4* 0.6,0.6* 2,3 5,2.4', 0), '#fdf0d2', undefined, () => spot(g, 2.4, 1.2, 1.2), 0.6);
    body(g, sh('-9,5* -1.4,7.4 6.4,5* 4,10 -1.4,11.4 -6.6,10', 0), '#fdf0d2', undefined, () => { for (const x of [-6, -3, 0, 3]) stroke(g, `${x},4 ${x},13`, 0.9, INK, 0); stroke(g, '-9,7.8 -1.4,9.4 6.4,7.8', 0.8, INK, 0); }, 0.65);
  }, 0.86, -1, 0.6),

  nasty('tooth', 12, 2, (g, state) => place(0, 0, 0.22, 1, () => {
    const p = sh('-10.4,-5 -9,-10.6 -4.4,-12 0,-9.6 4.4,-12 9,-10.6 10.4,-5 9,1 7.6,6.4 7,13.4 4.2,14.4 2.4,9 0.4,3.8 -1.8,9 -3.6,14 -6.6,13.4 -7.4,6.4 -9,1', 0.25);
    const whole = (): void => {
      body(g, p, I.CREAM, I.SAND, () => {
        const root = sh('-14,6 -7,4.4 0,7 7,4.4 14,6* 14,20* -14,20*');
        flat(g, root, I.CORAL);
        screen(g, root, I.DEEP, slope(1.57, -0.8, 0.8, 0.9));
        flat(g, sh('-8.4,-4 -7.4,-8.4 -4.6,-9.8 -6,-6 -6.4,-2.4', 0.1), '#fffaf0');
        flat(g, sh('3,-11 8,-11 8.4,-7.4 5,-6 2.8,-8', 0.2), I.BROWN);
      }, 1.05);
      spot(g, -3.6, -2.8, 1.3);
      spot(g, 3, -2.8, 1.3);
      spot(g, -0.2, 0.8, 1.2, INK, 1.5);
    };
    if (!state) whole();
    else {
      chomped(g, p, bite(9.4, -10.6, 9, 5, 0.3), I.SAND, I.TAN, whole, 2);
      stroke(g, '0.6,-9.6* -2,-5* 1,-1* -2.4,3.6*', 1.8, INK, 0.2);
    }
  }), 0.84, 0, -1.4),
];
