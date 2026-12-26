/** The odd dishes: the ones that are not on the printed menu. */
import type { Picture } from './index.ts';
import { INK, WHITE } from './palette.ts';
import * as I from './inks.ts';
import { bite, body, chomped, ell, eye, flat, op, place, polar, sh, spot, stroke, brush, type G } from './ink.ts';

const odd = (id: string, r: number, draw: (g: G, state: number) => void, states = 1, edge: Picture['edge'] = 'gold', k = 1): Picture =>
  ({ id, box: r + (edge === 'white' ? 9 : 7), states, edge, draw: (g, state) => place(0, 0, 0, k, () => draw(g, state)) });

/** pasta letters: a fat cut of dough with the shape drawn as noodle */
const LETTER: Record<string, string[]> = {
  A: ['-7,10* 0,-10* 7,10*', '-4,3* 4,3*'],
  B: ['-6,10* -6,-10* 2,-10 6,-5.5 1,-1* -6,-1*', '1,-1 7,4 3,10 -6,10*'],
  C: ['7,-7 0,-10 -7,0 0,10 7,7'],
  D: ['-6,10* -6,-10* 2,-9 8,0 2,9 -6,10*'],
  E: ['6,-10* -6,-10* -6,10* 6,10*', '-6,0* 4,0*'],
  G: ['7,-7 0,-10 -7,0 0,10 7,6 7,1* 1,1*'],
  H: ['-6,-10* -6,10*', '6,-10* 6,10*', '-6,0* 6,0*'],
  I: ['0,-10* 0,10*', '-5,-10* 5,-10*', '-5,10* 5,10*'],
  L: ['-5,-10* -5,10* 7,10*'],
  M: ['-8,10* -7,-10* 0,3* 7,-10* 8,10*'],
  N: ['-6,10* -6,-10* 6,10* 6,-10*'],
  O: ['0,-10 7,0 0,10 -7,0 0,-10'],
  P: ['-5,10* -5,-10* 3,-10 7,-5 3,0 -5,0*'],
  R: ['-5,10* -5,-10* 3,-10 7,-5 3,0 -5,0*', '0,0* 7,10*'],
  T: ['-7,-10* 7,-10*', '0,-10* 0,10*'],
};

export const ODD: Picture[] = [
  ...Object.entries(LETTER).map(([l, strokes]) => odd('letter:' + l, 14, (g) => place(0, 0, 0.08, 1, () => {
    for (const s of strokes) stroke(g, s, 8.6, INK, 0);
    for (const s of strokes) stroke(g, s, 5.4, I.BUTTER, 0);
    for (const s of strokes) stroke(g, s, 1.1, I.YOLK, 0.5);
  }))),
  odd('pizza', 16, (g) => {
    body(g, sh('-16,-9* 0,-14 16,-9* 1,17*'), I.BUTTER, I.YOLK);
    body(g, sh('-17,-9 -9,-15 0,-16.5 9,-15 17,-9 14,-6.5 0,-11 -14,-6.5'), I.CRUST, I.BROWN);
    for (const [x, y] of [[-6, -5], [6, -4], [0, 5]]) body(g, ell(x, y, 3.8), I.RED, I.DEEP, undefined, 0.6);
    stroke(g, '2,-6 4,-8', 2, I.LEAF);
  }),
  odd('cookie', 14, (g) => {
    body(g, polar(0, 0, 48, (a) => 14 + Math.sin(a * 5) * 0.7), I.TAN, I.CRUST);
    for (const [x, y] of [[-6, -5], [5, -7], [7, 3], [-7, 5], [0, 8]]) body(g, ell(x, y, 2.4, 2), I.CHOC, undefined, undefined, 0.4);
    eye(g, -3, -1, 2.3, 0.3, 0.2); eye(g, 3, -1, 2.3, 0.3, 0.2);
  }),
  odd('pearl', 10, (g) => {
    body(g, ell(0, 0, 10), I.ICE, I.LILAC, () => flat(g, ell(-3.6, -3.8, 3, 2.2, -0.7), WHITE));
  }),
  odd('heart', 14, (g) => {
    body(g, sh('0,-7 6,-13 13,-10 14,-2 8,7 0,15* -8,7 -14,-2 -13,-10 -6,-13'), I.RED, I.DEEP, () => flat(g, ell(-7.4, -6, 3, 2, -0.6), I.SALMON));
    stroke(g, '0,-8 -1,-13 2,-16', 4, I.PLUM, 0.2); stroke(g, '2,-9 7,-14', 3, I.SKY, 0.2);
  }),
  odd('choccyegg', 15, (g) => {
    const e = sh('0,-16 7,-12.6 12,-2 11,9 0,15.6 -11,9 -12,-2 -7,-12.6');
    body(g, e, I.BROWN, I.CHOC, () => {
      flat(g, ell(-5, -7, 2.4, 4.4, 0.5), I.TAN);
      flat(g, sh('-14,-1* -7,2.6* -2,-1* 4,2.6* 9,-1* 14,2* 14,7* 9,4* 4,7.6* -2,4* -7,7.6* -14,4*', 0), I.BUTTER);
    });
  }),
  odd('eyeball', 14, (g) => {
    body(g, ell(0, 0, 14), WHITE, I.LILAC);
    for (const l of ['-13,3 -8,2 -5,5', '10,-9 6,-6 7,-2', '8,11 5,7']) stroke(g, l, 1.1, I.RED);
    body(g, ell(2, -1, 6.6), I.JADE, I.MOSS, undefined, 0.8);
    spot(g, 2.4, -0.8, 3.2); spot(g, 0.4, -3.2, 1.3, WHITE);
  }),
  odd('sprout', 13, (g) => {
    body(g, ell(0, 0, 12.6, 13), I.LEAF, I.MOSS, () => {
      for (const l of ['-13,-2 -5,0 -2,13', '13,-3 4,0 3,13', '-7,-12 0,-7 7,-12']) stroke(g, l, 1.6, I.LIME);
    });
    eye(g, -3.6, -1, 2.4, 0, 0.3, 0.4, I.LEAF); eye(g, 3.6, -1, 2.4, 0, 0.3, 0.4, I.LEAF);
    stroke(g, '-3,6 0,4.6 3,6', 1.4);
  }),
  odd('flycube', 14, (g) => {
    body(g, sh('-12,-8* 1,-14* 13,-7* 12,8* -1,14* -13,7*'), I.ICE, I.SKY, () => flat(g, sh('-13,-8* 1,-15* 14,-7* 0,-1*', 0), WHITE));
    stroke(g, '-12,-8 0,-1 13,-7', 1); stroke(g, '0,-1 -1,13', 1);
    body(g, ell(-1, 1, 3, 4.6, 0.6), WHITE, undefined, undefined, 0.5);
    body(g, ell(7, 1, 3, 4.6, -0.6), WHITE, undefined, undefined, 0.5);
    spot(g, 3, 4, 3.4, INK, 4.4); spot(g, 3, -0.6, 2.2);
    spot(g, 2, -1, 0.8, I.RED); spot(g, 4, -1, 0.8, I.RED);
  }),
  odd('duck', 16, (g) => {
    body(g, sh('-15,0* -9,-4 0,0 6,-2 13,3 9,12 -2,14 -12,10'), I.BUTTER, I.YOLK, () => stroke(g, '-7,6 0,9 6,5', 1.4, I.ORANGE));
    body(g, ell(6, -7, 8, 8), I.BUTTER, I.YOLK);
    body(g, sh('12,-8* 19,-6 12,-3*'), I.ORANGE, I.RUST);
    eye(g, 7, -9, 2.4, 0.3, 0, 0.3, I.BUTTER);
  }, 1, 'gold'),
  odd('fork', 18, (g) => place(0, 0, -0.5, 1, () => {
    stroke(g, '0,-20 0,0', 6, INK, 0); stroke(g, '0,-20 0,0', 3.6, I.STEEL, 0);
    body(g, sh('-10,0* 10,0* 9,6 7,17* 5,7* 2,7* 1,18* -1,18* -2,7* -5,7* -7,17* -9,6', 0.2), I.STEEL, I.SLATE);
  }), 1, 'none'),
  odd('balloon', 17, (g) => {
    body(g, ell(0, -3, 13, 15), I.LILAC, I.PLUM, () => flat(g, ell(-5, -9, 3, 5, 0.5), WHITE));
    body(g, sh('-3,14* 0,11* 3,14*', 0), I.LILAC, I.PLUM);
    stroke(g, '0,14 -3,18 2,21', 1.2);
  }, 1, 'none'),
  odd('knot', 14, (g) => {
    stroke(g, '-12,10 -2,2 5,-7 0,-11 -5,-6 3,1 12,10', 5, INK, 0.5);
    stroke(g, '-12,10 -2,2 5,-7 0,-11 -5,-6 3,1 12,10', 2.6, I.LEAF, 0.5);
    body(g, ell(-12, 10, 2.6), I.MOSS);
  }, 1, 'none'),
  odd('waiter', 22, (g) => {
    stroke(g, '-18,12 18,12', 5, INK, 0); stroke(g, '-18,12 18,12', 2.6, I.STEEL, 0);
    body(g, sh('-17,10* -15,-2 -7,-10 0,-12 7,-10 15,-2 17,10*'), I.STEEL, I.SLATE, () => flat(g, ell(-8, -3, 2.4, 5, 0.6), WHITE));
    body(g, ell(0, -14, 3.4), I.STEEL, I.SLATE);
  }, 1, 'none'),
  odd('kebab', 29, (g, state) => {
    stroke(g, '-31,20 0,0 31,-20', 4.4, INK, 0); stroke(g, '-30.6,19.8 0,0 30.6,-19.8', 2.2, I.STEEL, 0);
    body(g, ell(-30, 19.4, 4, 4), I.STEEL, I.SLATE);
    const chunk = (x: number, y: number, r: number, c: string, s: string): void => body(g, sh(`${x - r},${y - r * 0.6} ${x},${y - r} ${x + r},${y - r * 0.5} ${x + r * 0.9},${y + r * 0.8} ${x - r * 0.2},${y + r} ${x - r},${y + r * 0.5}`, 0.5), c, s, () => stroke(g, `${x - r * 0.6},${y} ${x + r * 0.5},${y - r * 0.4}`, 1.6, I.CHOC));
    if (state < 2) chunk(-17, 11, 9, I.LEAF, I.MOSS);
    chunk(-4, 3, 11, I.CRUST, I.CHOC);
    if (state < 1) { chunk(10, -6, 11, I.RED, I.DEEP); chunk(21, -14, 8, I.LILAC, I.PLUM); }
    else if (state < 2) chomped(g, ell(10, -6, 11), bite(18, -14, 11), I.SALMON, I.RUST, () => chunk(10, -6, 11, I.RED, I.DEEP), 2.5);
  }, 3, 'gold', 0.97),
  odd('queen', 19, (g) => {
    for (const s of [-1, 1]) body(g, ell(s * 13, -5, 10, 6, s * -0.6), I.ICE, I.SKY, undefined, 0.8);
    const b = sh('0,-7 8,-4 11,6 7,14 0,21* -7,14 -11,6 -8,-4');
    body(g, b, I.YOLK, I.ORANGE, () => { for (const y of [3, 11]) stroke(g, `-13,${y} 0,${y + 3} 13,${y}`, 4, INK, 0.1); });
    body(g, ell(0, -8, 7, 6), I.NIGHT, INK);
    eye(g, -3, -8, 2.6, 0, 0.3, 0.35, I.NIGHT); eye(g, 3, -8, 2.6, 0, 0.3, 0.35, I.NIGHT);
    body(g, sh('-7,-13* -9,-21* -3.5,-17* 0,-23* 3.5,-17* 9,-21* 7,-13*', 0), I.BUTTER, I.YOLK, undefined, 0.8);
  }, 1, 'white', 0.95),
  odd('wafer', 13, (g) => place(0, 0, -0.3, 1, () => {
    body(g, sh('-14,-6* 14,-7* 14,6* -14,7*', 0.2), I.SAND, I.TAN);
    for (const x of [-9, -3, 3, 9]) brush(g, op(`${x - 3},-6 ${x + 3},6`, 0), 0.9, I.CRUST, 0);
    for (const x of [-9, -3, 3, 9]) brush(g, op(`${x + 3},-6 ${x - 3},6`, 0), 0.9, I.CRUST, 0);
  })),
];
