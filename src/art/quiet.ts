/** Ordinary dinner. */
import { GOLD } from './palette.ts';
import type { Picture } from './index.ts';
import { INK } from './palette.ts';
import * as I from './inks.ts';
import {
  bite, body, brush, chomped, ell, eye, flat, ink, op, place, polar, rnd, round, scale, screen, sh, slope, solid, spot, stroke, tube, within, without, word, type G,
} from './ink.ts';

type Draw = (g: G, state: number) => void;
/** r is the size the game thinks it is; dx, dy, k settle a sprawling drawing inside its box */
const gold = (id: string, r: number, states: number, draw: Draw, k = 1, dx = 0, dy = 0): Picture =>
  ({ id, box: r + 7, states, edge: 'gold', draw: (g, state) => place(dx, dy, 0, k, () => draw(g, state)) });

export const QUIET: Picture[] = [
  gold('toast', 15, 1, (g) => place(0, 0, 0.2, 1, () => {
    // a soldier: slab, crust, bearskin of yolk
    const slab = sh('-7.5,-16 0,-18 7.5,-16 8,0 7.5,16* 0,16.8 -8,16* -8,0');
    body(g, slab, I.CRUST, undefined, () => {
      flat(g, sh('-4.6,-15 4.8,-15 5.3,0 5,14.5* -5,14.5* -5.2,0'), I.CREAM);
      screen(g, sh('-4.6,-15 4.8,-15 5.3,0 5,14.5* -5,14.5* -5.2,0'), I.SAND, slope(0.9, -0.1, 1.1, 0.7));
    });
    const dip = sh('-9.4,-14 -7,-20 0,-21.5 7,-20 9.4,-14 9.2,-7 7.4,-3.2 5.6,-7 3.4,-6.4 1.8,0.4 -0.6,0.6 -1.8,-5.6 -5,-6.6 -6.6,-1.6 -9,-4');
    body(g, dip, I.YOLK, I.ORANGE, () => flat(g, sh('-6.4,-14.5 -4.5,-18 -1,-19.2 -3.4,-15.6 -5,-11.4'), I.BUTTER));
    eye(g, -2.9, 4.4, 2.1, 0.5, -0.1);
    eye(g, 2.9, 4.4, 2.1, 0.5, -0.1);
    stroke(g, '-5.6,1.4 -1.2,2.3', 1.3);
    stroke(g, '5.6,1.4 1.2,2.3', 1.3);
    stroke(g, '-2.6,9.7 0,9.2 2.6,9.7', 1.4);
  }), 0.9, 1, 1.6),

  gold('grape', 12, 1, (g) => {
    stroke(g, '0.5,-4 1.4,-9 -0.6,-14.4', 3.4, INK, 0.2);
    stroke(g, '0.5,-4 1.4,-9 -0.4,-13.6', 1.6, I.LEAF, 0.2);
    const leaf = sh('1,-9.5 4.5,-14.6* 6.6,-12 11,-13.4* 10.4,-9.4 12.6,-6.2* 7.4,-5.8');
    body(g, leaf, I.LEAF, I.MOSS);
    const one = (x: number, y: number, r: number): void => {
      body(g, ell(x, y, r, r * 1.12, 0.2), I.GRAPE, I.PLUM, () => flat(g, sh(`${x - r * 0.62},${y - r * 0.1} ${x - r * 0.3},${y - r * 0.72} ${x + r * 0.2},${y - r * 0.72} ${x - r * 0.2},${y - r * 0.32}`, 0.1), I.LILAC));
    };
    one(-5.8, -2.4, 6.4);
    one(6, -1.4, 6.2);
    one(0, 7.4, 6.8);
  }, 0.97, 0.4, -0.5),

  gold('tomato', 13, 1, (g) => {
    body(g, sh('0,-9.5 7,-11.5 13,-6 14,2 10.5,10 3,13.2 -5,13 -11.5,9 -14,1 -12.6,-6.6 -7,-11.5'), I.RED, I.DEEP, () => {
      flat(g, sh('-10.6,1 -9,-5 -5.4,-6.4 -7,-1.4 -7.4,4.6 -9.4,5.4', 0.15), I.SALMON);
    });
    const star = sh('0,-7.4 3,-3* 3.4,-8.4 10.4,-6.2* 5,-10.8 9.8,-15.4* 3,-12.8 0.4,-13 -4.6,-17* -4,-11.8 -11.4,-10.4* -4,-8.6 -4.4,-2.2*');
    body(g, star, I.LEAF, I.MOSS, undefined, 0.85);
    stroke(g, '0,-10 1.4,-14 5.4,-17.4', 3.6, INK, 0.1);
    stroke(g, '0,-10.2 1.4,-14 5,-17', 1.7, I.LIME, 0.1);
  }, 0.96, 0, 1),

  gold('olive', 12, 1, (g) => {
    // the stick goes in one side and out the other
    stroke(g, '-15.6,13.4 0,0 15.4,-13', 3.4, INK, 0);
    stroke(g, '-15.4,13.2 0,0 15.2,-12.8', 1.7, I.SAND, 0);
    const o = ell(0, 0, 13, 10, 0.72);
    body(g, o, I.LIME, I.MOSS, () => {
      flat(g, sh('-8.4,-3.4 -5.4,-8.4 0,-9.4 -3.4,-6 -5.4,-1.6 -7.4,0', 0.1), '#e6f08c');
    }, 1, round(0.75, 0.7, 1.6));
    const hole = ell(5.6, 5, 4.9, 4.2, 0.72);
    body(g, hole, I.RED, I.DEEP, undefined, 0.8);
    spot(g, 5.9, 5.3, 1.9);
    // frill
    const f = sh('15,-12.4 12.2,-17* 15,-16 16.6,-18.4* 17.4,-15.2 19.4,-14* 17.4,-12.6 17.6,-9.4*', 0.1);
    body(g, f, I.RED, undefined, undefined, 0.7);
  }, 0.88, -1.8, 1.6),

  gold('cherry', 13, 1, (g) => {
    stroke(g, '-7,2 -5.4,-7 2.4,-15.6', 3.3, INK, 0.1);
    stroke(g, '7.4,4 7.6,-6 2.4,-15.6', 3.3, INK, 0.1);
    stroke(g, '-7,2 -5.4,-7 2.4,-15.4', 1.5, I.LEAF, 0.1);
    stroke(g, '7.4,4 7.6,-6 2.4,-15.4', 1.5, I.LEAF, 0.1);
    body(g, sh('2.4,-15.6* 6,-19.4 13,-18.4 17.4,-13* 11.4,-11.4 5.6,-12.4'), I.LEAF, I.MOSS, () => stroke(g, '3.6,-15.4 9,-15.4 15,-13.6', 0.9, I.MOSS));
    const one = (x: number, y: number, r: number): void => {
      body(g, sh(`${x},${y - r * 0.72} ${x + r * 0.6},${y - r} ${x + r},${y - r * 0.1} ${x + r * 0.55},${y + r * 0.86} ${x - r * 0.4},${y + r * 0.92} ${x - r},${y} ${x - r * 0.62},${y - r}`), I.RED, I.DEEP, () => {
        flat(g, ell(x - r * 0.42, y - r * 0.34, r * 0.3, r * 0.17, -0.8, 0.1), I.CREAM);
      }, 1, round(0.9, 0.62, 1.4));
    };
    one(8.2, 7.6, 7.4);
    one(-7, 5, 7.9);
  }, 0.9, -1.6, 1.4),

  gold('cheese', 13, 1, (g) => {
    // a cube with the hole the stick left
    const all = sh('-13,-6.4* 1.4,-14.6* 13.8,-8* 13,6.6* -1,14.4* -13.4,7.4*', 0.35);
    body(g, all, I.YOLK, undefined, () => {
      flat(g, sh('-14,-6.4* 1.4,-15.6* 15,-8* 0.4,0.6*', 0.2), I.BUTTER);
      const side = sh('0.4,0.6* 15,-8.6* 14,8* -0.6,16*', 0.2);
      flat(g, side, I.ORANGE);
      screen(g, side, I.RUST, slope(0.9, -0.6, 1.4, 0.55));
      flat(g, ell(-7.4, 1.4, 3, 3.7, 0.2), I.RUST);
      flat(g, ell(-3.4, 8.6, 1.8, 2.2, 0.2), I.RUST);
      flat(g, ell(7.2, 2.2, 2.1, 3, -0.2), I.DEEP);
      flat(g, ell(-12.8, 6, 2.2, 3, 0.2), I.RUST);
      flat(g, ell(-3, -9, 2.6, 1.3, -0.2, 0.1), I.ORANGE);
    });
    stroke(g, '-13,-6.4 0.4,0.6 13.8,-8', 1.3, INK, 0.2);
    stroke(g, '0.4,0.6 -1,14', 1.3, INK, 0.2);
    spot(g, 2.6, -7.6, 1.9, INK, 1.2);
  }),

  gold('prawn', 14, 1, (g) => {
    // whiskers first
    stroke(g, '7.4,-10 13,-16.6 17.4,-13.4', 1.5);
    stroke(g, '8.4,-9.4 15,-10.4 18,-4.6', 1.5);
    // legs
    for (const [a, b, c, d] of [[4, -1, 6.4, 4], [1, 1.4, 4.4, 6], [-2, 1.4, 0.4, 7.2]]) stroke(g, `${a},${b} ${c},${d}`, 2.2, I.RUST, 0.3);
    const tail = sh('0,11.4* 6.4,8 12.8,9.8* 10,12.8 13.6,16.4* 6,16.4 -1,15.4*');
    body(g, tail, I.RUST, I.DEEP, () => { stroke(g, '3,12 11,10.6', 0.9, I.SALMON); stroke(g, '3,13.4 11.4,15.2', 0.9, I.SALMON); }, 0.9);
    const c = sh('11.6,-8.4* 8.4,-13.6 1,-15.4 -7.4,-13 -13,-5.6 -13.4,3.4 -9,11.4 -1.4,15.6 3.6,14.4* 3,10.4* -2.4,8 -5.6,3.4 -5,-1 -1,-3 4.6,-3.2 9,-4.8');
    body(g, c, I.SALMON, I.CORAL, () => {
      for (const l of ['-4,-16 -1.4,-9 -3.4,-2', '-10.4,-11.4 -6,-6 -4.8,0', '-14.6,-3 -9,-1 -5,2', '-13.6,6.4 -8.4,4 -4,5', '-7.4,14 -4.8,9.6 -1,8.4']) stroke(g, l, 2.4, I.CORAL, 0.3);
      flat(g, sh('-7,-9.6 -2,-13 3,-13.2 -1,-11 -5.4,-7.4', 0.1), I.CREAM);
    });
    for (const l of ['-4,-15.2 -1.4,-9 -3.2,-2.8', '-10.6,-9.8 -6,-6 -4.8,-0.6', '-13.8,-1 -9,-0.6 -5.4,2', '-11.6,7.4 -8.2,4.8 -4.6,5', '-5.4,14 -4.4,10.4 -1.4,8.6']) stroke(g, l, 1.1, INK, 0.5);
    eye(g, 5, -8.6, 2.9, 0.7, 0.1, 0.42, I.SALMON, 0.5);
    stroke(g, '1.4,-13 5,-12.4 8.8,-10.4', 1.8);
  }, 0.96, -0.8, -0.5),

  gold('egg', 14, 1, (g) => {
    const e = sh('0,-16 6.6,-13.4 11,-5 12.4,3.4 9,11.4 0,15.2 -9,11.4 -12.4,3.4 -11,-5 -6.6,-13.4', 0.2);
    const shell = sh('-16,1.4* -9.6,3.8* -7,-0.6* -3.4,3.6* 0.4,0.4* 3.6,4.4* 7,0* 9.6,3.4* 16,1* 16,20* -16,20*', 0);
    body(g, e, I.CREAM, I.SAND, () => {
      flat(g, sh('-7.6,-5 -5,-10.4 -1.4,-13 -3.4,-8.4 -5.4,-3.4', 0.1), '#fffaf0');
      flat(g, shell, I.TAN);
      screen(g, shell, I.CRUST, slope(0.7, -0.4, 0.7, 0.7));
      for (const [x, y] of [[-6.6, 6.6], [-1.6, 9.4], [3.6, 7.8], [-3.6, 12.4], [7.2, 6]]) spot(g, x, y, 0.8, I.CRUST);
    }, 1, slope(0.3, 0.1, 1.2, 0.6));
    within(g, e, () => stroke(g, '-16,1.4* -9.6,3.8* -7,-0.6* -3.4,3.6* 0.4,0.4* 3.6,4.4* 7,0* 9.6,3.4* 16,1*', 1.5, INK, 0));
    // resigned
    eye(g, -4, -5.4, 2.7, 0, 0.6, 0.5, I.CREAM);
    eye(g, 4, -5.4, 2.7, 0, 0.6, 0.5, I.CREAM);
    stroke(g, '-6.8,-8.6 -2.2,-10', 1.3);
    stroke(g, '6.8,-8.6 2.2,-10', 1.3);
    stroke(g, '-2,-0.6 0,-1.4 2,-0.6', 1.3);
  }),

  gold('sushi', 14, 1, (g) => place(0, 0.4, -0.2, 0.92, () => {
    const rice = sh('-14.6,2 -14,11 -9,14 0,13 9,14.4 14,11.4 15,2 8,-4 -8,-4', 0.5);
    body(g, rice, I.CREAM, I.SAND, () => {
      for (let i = 0; i < 16; i++) stroke(g, `${-13 + i * 1.7},${4 + rnd() * 6} ${-12 + i * 1.7},${6 + rnd() * 6}`, 1.1, I.TAN);
    });
    const fish = sh('-18,1.4 -17,-6 -10.6,-11.6 0,-13.4 10,-12 17,-6.4 18.4,0.4 14.4,2.6 7,-1.4 -6,-1.4 -13.6,3.6');
    body(g, fish, I.ORANGE, I.RUST, () => {
      for (const x of [-11.4, -4.6, 2.6, 9.8]) stroke(g, `${x + 5.4},-15 ${x + 2},-7 ${x - 3},2.6`, 2.3, I.CREAM, 0.4);
    });
    const belt = sh('-3.4,-14.4* 3.4,-14.6* 4,-1 3.6,14.2* -3.4,14* -3.8,-1', 0.2);
    body(g, belt, I.NIGHT, undefined, () => { stroke(g, '-1.6,-13 -1.8,0 -1.4,12', 1, I.MOSS); stroke(g, '1.6,-13 1.9,0 1.4,12', 1, I.MOSS); }, 0.8);
  }), 0.97, 0, 0),

  gold('carrot', 14, 2, (g, state) => place(-0.6, 1.4, 0.42, 1, () => {
    // forked, and going somewhere
    for (const [p, c] of [['-1,-9 -7.4,-13 -8.4,-19.6* -4,-16.4 -3.4,-20 -1.6,-16.6', I.MOSS], ['1,-9 7.6,-12 9.6,-18* 5,-16 4.6,-19.6 2,-16', I.MOSS], ['-2.4,-8.6 -3.6,-15 0,-22* 3.4,-15 2.4,-8.6', I.LEAF]] as const) body(g, sh(p), c, undefined, undefined, 0.85);
    const c = sh('0,-10.4 6.4,-9.4 8.6,-4 7.6,2 7,8 9.6,14 13.4,17.4* 6.6,16.4 2,10 -0.4,4.8* -2,10.4 -6.4,16 -10.6,18.4* -9.4,12 -7.4,6 -8.4,0 -8.6,-5 -6,-9.6');
    const whole = (): void => {
      body(g, c, I.ORANGE, I.RUST, () => flat(g, sh('-6.4,-4 -4.4,-7.6 -2,-8 -4,-3.4 -4.4,1.4 -6,1.6', 0.1), I.BUTTER));
      for (const l of ['-8,-2.6 -4,-2', '8.4,-5 3.6,-4.2', '7.6,2 4.4,2.4', '-7.4,5 -4.4,5.4', '7,9 4.4,8.6']) stroke(g, l, 1.4, INK, 0.9);
    };
    if (!state) whole();
    else chomped(g, c, bite(1, 19, 18, 9, 0.2), I.BUTTER, I.ORANGE, whole, 3.4);
  }), 0.8, 0, -1.4),

  gold('potato', 16, 2, (g, state) => {
    const p = sh('-6,-14* 3,-15.4 9.4,-11* 15.4,-6 16.6,3* 13.6,11 5,13.6* -4,15.4 -12,11.4* -16.6,4 -15.4,-6*', 0.6);
    const whole = (): void => {
      body(g, p, I.YOLK, I.TAN, () => {
        flat(g, sh('-6,-15* 3,-16.4 9.4,-11* 2,-5 -8,-4* -16.4,-6*', 0.4), I.BUTTER);
        const under = sh('17.6,3* 13.6,13 5,15* -4,16.4 -13,12.4* -8,8.4* 4,9* 11,4*', 0.4);
        flat(g, under, I.TAN);
        screen(g, under, I.CRUST, slope(0.8, -0.8, 1, 0.8));
        for (const l of ['-15,-1 -12.6,3 -13.4,6', '10,-10.4 13.4,-6.6 14.4,-2']) stroke(g, l, 2.4, I.CRUST);
      });
      stroke(g, '-15,-5.8 -8,-4 2,-5 9,-10.8', 1.1, INK, 0.6);
      stroke(g, '-12,11 -8,8.4 4,9 11,4.4 16,3', 1.1, INK, 0.6);
      // potatoes have eyes
      eye(g, -7.4, 1.6, 3.2, -0.7, 0.2);
      eye(g, 2.6, 2.4, 2.2, 0.8, -0.3);
      eye(g, 2, -9.6, 2.1, 0.2, -0.8);
      eye(g, 8.8, -2.6, 2.7, 0.7, 0.6);
    };
    if (!state) whole();
    else chomped(g, p, bite(13, -9, 14.6, 8, 0.4), I.CREAM, I.SAND, whole);
  }),

  gold('sausage', 16, 2, (g, state) => {
    const line = '-14,-5.4 -7,3.4 2,5.4 10,1.4 14.4,-7';
    const s = tube(op(line, 0), (t) => 7.4 + Math.sin(t * Math.PI) * 1.2);
    const knot = (spec: string): void => body(g, sh(spec), I.RUST, I.DEEP, undefined, 0.9);
    const whole = (): void => {
      knot('-18.6,-8* -21,-15.4* -17,-13.6 -14,-17.4* -12.4,-8*');
      if (!state) knot('13,-9* 13,-18.4* 16.8,-15 21.4,-17.4* 19.4,-9*');
      body(g, s, I.CORAL, I.DEEP, () => {
        for (const x of [-11, -3.4, 4.4, 11.4]) stroke(g, `${x - 3.4},12 ${x + 0.4},4 ${x + 3},-6`, 2.2, I.CHOC, 0.4);
        flat(g, sh('-15.4,-8 -11,-8.4 -6.6,-3 -9,-2.4 -13.4,-5', 0.15), I.SALMON);
      });
      const m = op('-14.4,-5.4 -11.4,-1.4 -8,-2 -7,3.6 -2.4,1 0,6.6 3.6,1.4 8,4 9,-1.8 13.4,-2.4 14,-7', 0);
      brush(g, m, 4.6, INK, 0.1);
      brush(g, m, 2.7, I.BUTTER, 0.1);
    };
    if (!state) whole();
    else chomped(g, s, bite(13, -7, 13.4, 7, 0.4), I.SALMON, I.CORAL, whole, 3.8);
  }, 0.86, -0.6, 0),

  gold('meatball', 15, 2, (g, state) => {
    // enthroned
    const noodle = (spec: string): void => {
      const l = op(spec);
      brush(g, l, 6.2, INK, 0);
      brush(g, l, 3.7, I.BUTTER, 0);
      brush(g, l.map((v) => v - 0.6), 1, I.CREAM, 0.6);
    };
    noodle('-17,6 -19,12 -14,16 -6,13 0,17 8,16 14,17.4 19,13 17,6');
    noodle('-13,2 -18,6 -15,11 -7,9');
    noodle('13,2 18.4,5 16,11 7,9');
    const b = polar(0, -2.4, 66, (a, i) => 13.6 + Math.sin(a * 5) * 0.5 + (i % 5 < 2 ? 0.5 : -0.3));
    const whole = (): void => {
      body(g, b, I.CRUST, I.CHOC, () => {
        for (const [x, y, r] of [[-8.4, 3, 1.8], [5.4, 7.4, 1.7], [10, 1.4, 1.8], [-2, 8, 1.4]]) flat(g, ell(x, y, r, r * 0.8), I.SAND);
      });
      body(g, sh('-13,-6 -9.4,-13 -2,-17 6,-16 12,-10.4 13,-4.4 10.4,-1.4 8.6,-5 5,-5 3.8,2 1,2.4 -0.6,-4 -4,-5 -6.4,-0.6 -9.4,-1'), I.RED, I.DEEP, () => flat(g, sh('-9,-8 -5.6,-12.8 -0.6,-14.4 -4,-11 -6.4,-6.6', 0.1), I.SALMON), 0.95);
    };
    if (!state) whole();
    else chomped(g, b, bite(12.6, -11, 13, 7, 0.1), I.CORAL, I.DEEP, whole);
    noodle('-10,9.4 -5,12.6 0,9.6 5,12.8 10.6,9.4');
  }, 0.88, 0, 0.2),

  gold('broccoli', 15, 2, (g, state) => {
    const trunk = sh('-7.6,-2 -7.4,8 -8.6,15.4* 0,17.4 8.4,15.4* 7.4,8 8,-2');
    const top = polar(0, -6.6, 90, (a) => 13.4 + 2.6 * Math.abs(Math.sin(a * 4.5 + 0.3)) - (Math.sin(a) > 0.5 ? 4 : 0), 0.78);
    const whole = (): void => {
      body(g, trunk, I.LIME, I.LEAF);
      body(g, top, I.LEAF, I.MOSS, () => {
        for (const [x, y, r] of [[-8, -10, 3.2], [-1, -13, 3], [-10.4, -3.6, 2.4], [5.4, -9.4, 2.7]]) flat(g, polar(x, y, 10, (_, i) => (i & 1 ? r : r * 0.7)), I.LIME);
      }, 1, round(0.95, 0.65, 1.5));
      // smug
      stroke(g, '-5.4,5.4 -3.4,7 -1.2,5.6', 1.7);
      stroke(g, '1.2,5.6 3.4,7 5.4,5.4', 1.7);
      stroke(g, '-2.6,10.6 0.6,11.8 4,9.4', 1.7);
    };
    if (!state) whole();
    else chomped(g, top, bite(9.4, -13, 11.6, 7), I.LIME, I.LEAF, whole, 3.4);
  }, 0.96, 0, 0),

  gold('pretzel', 15, 2, (g, state) => {
    const loop = op('-6.8,15 0.4,6 9,-1.6 14.4,-6.4 12.4,-13 6,-13.8 0,-6.6 -6,-13.8 -12.4,-13 -14.4,-6.4 -9,-1.6 -0.4,6 6.8,15', 0.2);
    const base = op('-13.6,-5 -13.2,5 -6.8,12.4 0,14 6.8,12.4 13.2,5 13.6,-5', 0.2);
    const whole = (): void => {
      for (const l of [base, loop]) {
        brush(g, l, 9.4, INK, 0);
        brush(g, l, 5.7, I.CRUST, 0);
        brush(g, l.map((v, i) => v + (i & 1 ? -1.1 : -1)), 2.4, I.TAN, 0.4);
      }
      for (const [x, y] of [[-13.2, -9], [-7, -12.8], [6, -13], [12.8, -10], [9, -1.2], [-9.4, -1.4], [-12.8, 4], [11.8, 6.4], [0, 13.6], [-5.6, 11.6], [0, 5]]) {
        solid(g, polar(x, y, 4, () => 1.75, 1, rnd() * 3), INK);
        solid(g, polar(x - 0.2, y - 0.2, 4, () => 1.2, 1, rnd() * 3), I.CREAM);
      }
    };
    if (!state) whole();
    else {
      const hole = bite(13.6, -11, 11.6, 6, 0.3);
      without(g, hole, whole);
      for (const [x, y, r] of [[1.9, -10.4, 0.5], [13.4, 1.6, -0.1]]) body(g, ell(x, y, 3.8, 2, r + 1.2, 0.1), I.CREAM, undefined, undefined, 0.7);
    }
  }, 0.95, -0.4, 0),

  gold('steak', 20, 3, (g, state) => {
    const p = sh('-18,-7.4 -12,-16 -2,-17.6 5,-13 12,-15.4 19,-10 20.4,-1 15.4,8 7,13.4 0,19.4* -5,17 -12,14.4 -18,7.4 -20.4,0', 0.45);
    const meat = sh('-15,-6.4 -10.4,-12.8 -2,-14.4 5,-9.6 12,-12 16.4,-8 17,-1 12.6,5.6 5,10.4 -0.6,14.4 -10,11.4 -15,6 -17,0', 0.3);
    const tee = (): void => {
      body(g, sh('-10.4,-9 -7.4,-10 -1.6,-5.4 4.4,-8.4 8.6,-7.6 8,-2.4 2.8,-1.4 2.2,5 4.6,11.4 2.4,14.4 -1.4,14 -2.8,5 -4,-0.4 -9.4,-2.4 -12,-5.4'), I.CREAM, I.SAND, undefined, 0.95);
      spot(g, 0.4, -2.4, 1.2, I.TAN);
    };
    const whole = (): void => {
      body(g, p, I.SAND, I.TAN, () => {
        flat(g, meat, I.CORAL);
        screen(g, meat, I.DEEP, round(0.95, 0.75, 1.5));
        for (const x of [-15, -8, 13, 20]) stroke(g, `${x + 5},-16 ${x - 1},0 ${x - 7},16`, 2.3, I.CHOC, 0.3);
      }, 1.15);
      ink(g, meat, 0.7);
      if (state < 2) tee();
      flat(g, sh('-13.6,-5 -10.6,-9.6 -6.4,-11.4 -9.4,-7.4 -11.6,-2.6', 0.1), I.SALMON);
    };
    if (!state) whole();
    else {
      const holes = state === 1 ? [bite(17, -11, 15.4, 9, 0.3)] : [bite(16, -6, 21, 11, 0.3), bite(-17, 13, 17, 9, 0.8)];
      const cut = (i: number): void => (i < 0 ? whole() : chomped(g, p, holes[i], I.SALMON, I.RED, () => cut(i - 1), 4.4));
      cut(holes.length - 1);
      if (state === 2) tee();
    }
  }),

  gold('dumpling', 15, 1, (g) => place(0, 0, -0.12, 0.94, () => {
    stroke(g, '-4,-12 -6.4,-15.6 -3.6,-19.4', 2, I.CREAM);
    stroke(g, '3.6,-12.6 1.4,-16 4,-20', 2, I.CREAM);
    // a gyoza: frilled along the top, burnt along the bottom
    const d = sh('-19,6* -17.4,-1 -14.8,-3.6* -13.4,-7 -10,-7.6* -8,-11 -4.4,-10* -1.4,-13 2,-10.8* 5.4,-12.4 8,-8.8* 11.4,-9 13,-5* 16.4,-3 17,1* 19.6,4 18.6,8.4 12,11.6 0,13 -12,11.6', 0.25);
    body(g, d, I.CREAM, I.SAND, () => {
      const burn = sh('-22,6 -12,8.4 0,9.4 12,8.4 22,5.4 22,18* -22,18*');
      flat(g, burn, I.TAN);
      screen(g, burn, I.CRUST, slope(1.57, -0.9, 0.4, 0.8));
      flat(g, sh('-14.4,3.4 -13,-0.6 -9.4,-3.4 -11,0.4 -12,4', 0.1), '#fffaf0');
    });
    for (const l of ['-14.6,-3 -11.4,1 -11,4.4', '-9.8,-7 -6.4,-2 -6.2,3', '-4.2,-9.4 -1.4,-4 -1.4,2', '2,-10 4,-4.4 3.4,2', '8,-8 8.8,-3 7.8,2.4', '13,-4.4 12.6,0 11.4,3.4']) stroke(g, l, 1.7, INK, 0.9);
    // lava
    body(g, sh('9,3 13.4,3.4 15.6,7 14.4,11.4 15.4,15.6 13,17.6 11.2,14.8 11,11.4 8.4,10.4 7,13.4 5.4,12 6,7'), I.ORANGE, I.RED, () => flat(g, sh('8.4,5 12,4.8 10.6,7.4 8,8.4', 0.1), I.BUTTER), 0.85);
  }), 0.96, -1.4, 0),

  gold('oyster', 14, 1, (g) => {
    // half a shell and a tenant with somewhere else to be
    const shell = sh('-9,-15.4 -3,-17.4 1.4,-14.6 7,-15 10.4,-11 14.6,-8 14,-2 16.6,3 13,7.6 11.4,12.4 5,13 0,16.4 -6,13.6 -11.6,12.4 -13,6.6 -16.6,2.4 -14.4,-3.4 -14.8,-9 -11.4,-11', 0.3);
    body(g, shell, I.SLATE, I.NIGHT, () => {
      brush(g, scale(shell, 0.9), 1.4, I.STEEL, 0);
      brush(g, scale(shell, 0.8), 1.1, I.NIGHT, 0);
    });
    body(g, scale(shell, 0.74), I.ICE, I.SKY, undefined, 0.8, slope(2.4, -0.6, 1, 0.9));
    const blob = sh('-8.4,-3.4 -4,-8 2,-8.4 8.6,-5.4 14,-2 19,0.6 20,6 17,11.4 13.4,12.4 12.4,8.4 7,8.6 1,9.4 -5.4,8 -9,3');
    body(g, blob, I.CREAM, I.TAN, () => {
      // the frilly bit nobody discusses
      const f = op('-10,4 -7,7 -4,5.4 -1,8.2 2.4,6.4 6,8 9.4,5.8 13,7.6 14.4,12', 0);
      brush(g, f, 4.4, I.SLATE, 0);
      brush(g, f, 1.6, INK, 0);
    }, 1);
    stroke(g, '9,1.6 13,2.4 17.4,5.4', 1.5);
    eye(g, 6.4, -4.4, 3.1, 0.8, 0);
    eye(g, 12.4, -2.6, 2.7, 0.8, 0);
  }, 0.95, -1, 0.4),

  gold('doughnut', 17, 2, (g, state) => {
    const outer = ell(0, 0, 17, 15.4, 0, 0.5);
    const hole = ell(0.4, -0.6, 5, 4.2, 0, 0.2);
    const icing = polar(0, -1, 70, (a) => 14.2 + Math.sin(a * 6 + 1) * 0.9 + Math.sin(a * 11) * 0.7, 0.9);
    const whole = (): void => without(g, hole, () => {
      body(g, outer, I.TAN, I.CRUST);
      body(g, icing, I.LILAC, I.GRAPE, () => {
        flat(g, sh('-11,-3 -8,-8.4 -2,-10.8 -5.4,-7.4 -8,-2', 0.1), I.CREAM);
        const cs = [I.RED, I.YOLK, I.BLUE, I.CREAM, I.LEAF];
        for (let i = 0; i < 15; i++) {
          const a = (i / 15) * 6.283 + rnd() * 0.3, r = 8 + rnd() * 3.6, q = rnd() * 3;
          const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.88 - 0.6;
          solid(g, tube([x - Math.cos(q) * 1.5, y - Math.sin(q) * 1.5, x + Math.cos(q) * 1.5, y + Math.sin(q) * 1.5], 0.95), cs[i % 5]);
        }
      }, 0.8);
    });
    const rim = (): void => { ink(g, hole, 0.9); };
    if (!state) { whole(); rim(); } else {
      const h = bite(14.4, -9, 13, 7, 0.2);
      chomped(g, outer, h, I.BUTTER, I.TAN, () => { whole(); rim(); }, 3.6);
    }
  }),

  gold('cake', 17, 1, (g) => {
    // somebody else's candle
    body(g, sh('-2.4,-10 -2.2,-19 1.6,-19.2 2,-10', 0.1), I.SKY, undefined, () => { stroke(g, '-3,-12 2.4,-14.4', 1.4, I.CREAM); stroke(g, '-3,-15.6 2.4,-18', 1.4, I.CREAM); }, 0.8);
    body(g, sh('-0.2,-26* 3,-21.6 1.6,-18.6 -1.8,-18.6 -3,-21.6', 0.1), I.ORANGE, undefined, () => flat(g, sh('0.4,-22.6* 1.4,-20.4 0.6,-19 -0.4,-20.4', 0), I.BUTTER), 0.8);
    const side = sh('-17,-3.4* 17.4,-7* 16.4,11.6* -15.4,14.6*', 0.4);
    body(g, side, I.BUTTER, I.YOLK, () => {
      for (const [y, c] of [[2.4, I.RED], [8.8, I.CREAM]] as const) stroke(g, `-18,${y + 1.4} 0,${y - 0.8} 18,${y - 2.4}`, 2.8, c, 0);
      for (let i = 0; i < 9; i++) spot(g, -13 + i * 3.4, 6 + (i % 3) * 3 - i * 0.3, 0.6, I.TAN);
    });
    const top = sh('-17.6,-3 -6,-10.6 4,-14 14.4,-12.8 18.6,-8.4 18,-3 15.4,1 12.6,-3.6 9.4,-2.8 7,3 4,-2 0.4,-1.4 -2,3.6 -5,-0.6 -8.4,0 -10.6,4.4 -13.4,0.6 -16.4,1.4');
    body(g, top, I.CREAM, I.SAND, undefined, 1, slope(1.2, 0, 1.2, 0.7));
    body(g, ell(9.4, -13.6, 4, 3.8), I.RED, I.DEEP, () => flat(g, ell(8, -14.8, 1.2, 0.8), I.CREAM), 0.85);
  }, 0.94, 0, 4),

  gold('biscuit', 14, 1, (g) => place(-0.4, -1.8, -0.14, 0.9, () => {
    // scalloped, dunked, drooping
    const pts: number[] = [];
    const edge = (x0: number, y0: number, x1: number, y1: number, n: number, nx: number, ny: number): void => {
      for (let i = 0; i < n * 6; i++) {
        const t = i / (n * 6), b = Math.abs(Math.sin(t * n * Math.PI)) * 2.3;
        pts.push(x0 + (x1 - x0) * t + nx * b, y0 + (y1 - y0) * t + ny * b);
      }
    };
    edge(-14.4, -10, 14.4, -10, 7, 0, -1);
    edge(14.4, -10, 15, 7, 4, 1, 0);
    pts.push(15.4, 9, 14, 13.4, 12.4, 17.4, 10, 18.6, 8.4, 15.4, 5.4, 12.4, 1, 12.6, -1.6, 15.4, -4.4, 14.4, -6, 11, -11, 11);
    edge(-14.6, 9, -14.4, -10, 5, -1, 0);
    const spec = pts.reduce<string[]>((a, v, i) => { if (i & 1) a[a.length - 1] += `,${v}`; else a.push(`${v}`); return a; }, []).join(' ');
    const p = sh(spec, 0.1);
    body(g, p, I.SAND, I.TAN, () => {
      const wet = sh('-20,5.6 -12,3 -5,5.6 2,2.8 9,5 20,2 20,22* -20,22*');
      flat(g, wet, I.CRUST);
      screen(g, wet, I.BROWN, slope(1.5, -0.9, 0.6, 0.6));
      for (const x of [-9.4, -3.2, 3, 9.2]) spot(g, x, -7.4, 0.9, I.CRUST);
    });
    word(g, 'NICE', 0, -0.6, 10.4, INK);
    body(g, sh('9,20 10.6,22.4 9.4,24.4 7.4,23.4 7.6,21.6', 0), I.CRUST, undefined, undefined, 0.6);
  }), 0.96, 0, -2.2),

  gold('toffee', 13, 2, (g, state) => place(0, 0, -0.35, 1, () => {
    const l = sh('-8,-1 -13,-9 -18.4,-8.4* -16.4,-3.4 -20,0* -16.4,3 -18,8.6* -13,8 -8,2');
    const r = sh('8,-1 12.4,-8.4 18,-9* 16.6,-4 20,-1* 16.8,3 18.4,8* 13,9 8,2');
    const wing = (p: number[]): void => body(g, p, I.ORANGE, I.RUST, undefined, 0.95);
    const m = sh('-9.4,-8 0,-9.8 9.4,-8 10.8,0 9.4,8 0,9.6 -9.4,8 -10.8,0');
    wing(l);
    if (!state) wing(r);
    stroke(g, '-9.6,0 -16,-4.8', 1); stroke(g, '-9.6,1 -16,4.8', 1);
    if (!state) {
      stroke(g, '9.6,0 16,-5', 1); stroke(g, '9.6,1 16,4.4', 1);
      body(g, m, I.ORANGE, I.RUST, () => {
        for (const x of [-7, 0, 7]) flat(g, sh(`${x - 1.7},-12* ${x + 1.7},-12* ${x + 1.4},12* ${x - 2},12*`, 0.1), I.CREAM);
        flat(g, sh('-8,-3 -6.4,-7 2,-7.8 -4,-5.4 -6,-1', 0), I.BUTTER);
      });
    } else {
      // unwrapped, stretched and not letting go
      const goo = sh('-8,-7.6* 2,-9* 9.4,-7.4* 10,-3 13,-1.6 14.4,3 13.6,9.4 12,12.4 10.4,9 10.6,4.4 9,3.4 8.6,8* 5,8.6 4.6,14 2.6,17 1,13 1.2,9 -8,8*');
      body(g, goo, I.CRUST, I.CHOC, () => { flat(g, sh('-3,-8.6* 2,-10* 10,-8* 5,-4* -3,-3.4*', 0.1), I.TAN); flat(g, sh('0,-6.4 4,-6.8 6,-6 2,-5', 0), I.SAND); });
      body(g, sh('-10.8,-8 -4,-9.4* -5.4,-4* -2.4,0* -5.4,4* -3.6,9.6* -10.4,8 -11,0'), I.ORANGE, I.RUST, () => flat(g, sh('-10,-12* -7,-12* -7.2,12* -10.4,12*', 0), I.CREAM), 0.9);
    }
  }), 0.8, -0.6, 0),

  gold('walnut', 14, 3, (g, state) => {
    const p = sh('0,-17* 3.4,-13 10,-10.4 14,-3 13.4,5 8.4,12 0,14.8 -8.4,12 -13.4,5 -14,-3 -10,-10.4 -3.4,-13');
    const brain = sh('-1,-10 3,-12 7.4,-10 11,-5 9.8,0 12,4.4 7.6,10 1.4,9.4 0,11.8 -2,9.4 -7.6,10 -12,4.4 -9.8,0 -11,-5 -7.4,-10 -3,-12');
    const nut = (): void => {
      body(g, brain, I.BUTTER, I.TAN, () => undefined, 1);
      for (const l of ['0,-10 0.6,0 0,10', '-3.4,-7.4 -7.6,-6 -5,-2 -9,0', '-3,2 -7.4,3.4 -4.4,6.8', '3.4,-7.4 7.8,-6 4.8,-2.6 9,0', '3,1.4 8,3.4 4.4,7']) stroke(g, l, 1.7, INK, 0.8);
    };
    const shell = (): void => {
      body(g, p, I.TAN, I.BROWN, () => {
        flat(g, sh('-10,-2 -7.4,-7.4 -4,-9 -6,-4.4 -7.6,2 -9.4,2.4', 0.1), I.BUTTER);
      }, 1.1);
      for (const l of ['-4.6,-9.6 -8.6,-5 -5.4,-1.4 -9.6,2.4', '-4.4,2 -8,6 -4.4,10', '4.6,-9.6 9.6,-5.4 5.6,-1.4 10.4,2.6', '4.4,2 8.4,5.6 4.6,10']) stroke(g, l, 1.9, I.BROWN, 0.8);
      const seam = sh('0,-17* 2.8,-11 2.4,0 2.9,9 0,14.8 -2.9,9 -2.4,0 -2.8,-11');
      body(g, seam, I.SAND, undefined, undefined, 0.7);
      stroke(g, '0,-13.6 0.4,0 0,12.4', 1.2);
    };
    if (state === 0) shell();
    else if (state === 2) { nut(); body(g, sh('-14,4* -10,6 -7.4,4.6* -4.6,8.4* -1,7* 0,14.8 -8.4,12 -13,8'), I.TAN, I.BROWN); } else {
      // the lid is off and it is thinking
      nut();
      const crack = sh('-20,-20* 20,-20* 20,-3* 12,0* 8.4,-4.4* 4,1* 0,-3.4* -4.4,1.6* -8,-3* -12,1* -20,-2*', 0);
      without(g, crack, shell);
      within(g, p, () => stroke(g, '20,-3* 12,0* 8.4,-4.4* 4,1* 0,-3.4* -4.4,1.6* -8,-3* -12,1* -20,-2*', 1.8, INK, 0));
    }
  }, 0.96, 0, 0),

  gold('gobstopper', 17, 3, (g, state) => {
    const r = [17, 15.6, 9.6][state];
    const cs = [I.SKY, I.CREAM, I.RED, I.BUTTER, I.LEAF, I.CREAM, I.ORANGE];
    const p = ell(0, 0, r, r, 0, 0.35);
    if (state === 0) {
      body(g, p, I.CREAM, undefined, () => {
        // a swirl like a very hard planet
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 6.283;
          const q: string[] = [], z: string[] = [];
          for (let j = 0; j <= 6; j++) {
            const t = (j / 6) * 20, b = a + (j / 6) * 1.5;
            q.push(`${(Math.cos(b) * t - 4 + j * 0.6).toFixed(2)},${(Math.sin(b) * t - 4 + j * 0.6).toFixed(2)}`);
            z.unshift(`${(Math.cos(b + 0.4) * t - 4 + j * 0.6).toFixed(2)},${(Math.sin(b + 0.4) * t - 4 + j * 0.6).toFixed(2)}`);
          }
          flat(g, sh([...q, ...z].join(' '), 0), i & 1 ? I.BLUE : i % 4 ? I.RED : I.ORANGE);
        }
        screen(g, p, INK, round(0.6, 1.05, 1.75));
        flat(g, sh('-12.6,-2 -10.4,-8.4 -5.4,-11.8 -7.6,-7.6 -10,-1.4', 0.1), I.CREAM);
      }, 1.15);
    } else {
      const rings = (): void => {
        body(g, p, I.BLUE, undefined, () => {
          for (let i = 0; i < 6; i++) { const q = r - 2.4 - i * 2.5; if (q > 0.6) flat(g, ell(0.4, 0.4, q, q, 0, 0.3), cs[(i + state) % 7]); }
          screen(g, p, INK, round(0.45, 1.1, 1.8));
        }, 1.1);
      };
      if (state === 1) chomped(g, p, bite(14, -12, 11.4, 7), I.BLUE, I.NIGHT, rings, 1.6);
      else { rings(); stroke(g, '-6,-7 -2,-3 -4.4,1.4 -1,5', 1.3); stroke(g, '7.6,2 4,4 4.6,7.4', 1.2); }
    }
  }),

  gold('milk', 14, 1, (g) => place(0, 0, 0.14, 1, () => {
    // a pint that remembers the cow, blowing a bubble
    const b = sh('-4.4,-6.4* -4.6,-3 -9.4,2 -9.8,8 -9.4,16* -6,17.6 6,17.6 9.4,16* 9.8,8 9.4,2 4.6,-3 4.4,-6.4*', 0.25);
    body(g, b, I.CREAM, I.SKY, () => {
      solid(g, sh('-12,3 -7,2 -4,5.4 -5.4,9.4 -9,10.4 -12,9'), INK);
      solid(g, sh('2,-4 6,-3 12,3 8.6,6.4 3.4,5 1,0.4'), INK);
      solid(g, sh('-1,11.4 3.4,10 7,12.4 5,15.8 0,15.6'), INK);
      flat(g, sh('-7,1.4 -4,-2 -3.4,-5 -2,-5 -2.6,-0.4 -5.6,1.6', 0.1), '#fffaf0');
    }, 1, round(0.95, 0.9, 1.6));
    body(g, sh('-5.4,-6* -5.6,-9.4* 5.6,-9.4* 5.4,-6* 0,-5', 0.1), I.BLUE, undefined, undefined, 0.8);
    body(g, ell(0.6, -14.4, 6.8, 6), I.CREAM, I.SKY, () => flat(g, sh('-3.6,-14 -2.4,-17.4 1,-18.6 -0.8,-16 -1.6,-13.4', 0.1), '#fffaf0'), 0.9);
    body(g, ell(9, -8.6, 2.3, 2.3), I.CREAM, undefined, undefined, 0.7);
  }), 0.92, 0, 0.8),

  // one flat tone: a swarm of these passes over every pixel, and a light rim with a dark middle would flicker
  { id: 'crumb', box: 11, states: 1, edge: 'gold', draw: (g) => {
    body(g, sh('-5,-1.6* -1.8,-5.4 3.4,-4.6* 6,-0.6 4.4,4* -0.6,5.8 -4.8,3.4*', 0.2), GOLD, GOLD, () => flat(g, sh('0.6,0.4* 2.6,-0.2 3,2.4* 0.8,2.8', 0), I.TAN), 0.4);
  } },
];

/** scaled copy about 0,0 for growth rings */
function ring(p: number[], k: number): number[] {
  return p.map((v) => v * k);
}
