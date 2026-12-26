/** Special dinner: each of these changes the rules when it goes down. */
import type { Picture } from './index.ts';
import { INK } from './palette.ts';
import * as I from './inks.ts';
import { body, brush, ell, eye, flat, op, place, polar, rnd, round, screen, sh, slope, solid, spot, star4, stroke, type G } from './ink.ts';

/** the second ring and the rays need two units more than an ordinary sticker */
const loud = (id: string, r: number, draw: (g: G) => void, k = 1, dx = 0, dy = 0): Picture =>
  ({ id, box: r + 9, states: 1, edge: 'loud', draw: (g) => place(dx, dy, 0, k, () => draw(g)) });

/** a leaf with soft teeth lying along +x from the origin */
export function leaf(len: number, w: number): number[] {
  const up: string[] = [], down: string[] = [];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.06) / n, q = (i + 0.72) / n;
    const h = (v: number): number => w * Math.pow(Math.sin(Math.PI * Math.min(0.96, v * 0.8 + 0.14)), 0.75);
    up.push(`${(t * len).toFixed(2)},${(-h(t) * 0.86).toFixed(2)}*`, `${(q * len).toFixed(2)},${(-h(q) - 0.7).toFixed(2)}`);
    down.unshift(`${(q * len).toFixed(2)},${(h(q) + 0.7).toFixed(2)}`, `${(t * len).toFixed(2)},${(h(t) * 0.86).toFixed(2)}*`);
  }
  return sh([...up, `${len * 1.08},0*`, ...down].join(' '), 0.1);
}

export const LOUD: Picture[] = [
  loud('chilli', 14, (g) => {
    const p = sh('-14,-5 -10,-12.6 -2.4,-13.4 4,-8.6 6.4,-1 9.6,5.6 18,6.6* 15,12.6 7,15 -1.4,12.4 -8,6.6 -12.4,1');
    body(g, p, I.RED, I.DEEP, () => flat(g, sh('-11,-3 -9.6,-8 -6.4,-10.6 -7.6,-5 -7,1 -9,1', 0.1), I.SALMON));
    body(g, sh('-16,-6* -14.4,-13 -8,-16.4 -1.4,-15.4* -3.6,-11.4 -6.4,-12.6* -8.4,-8.6 -11,-9* -12.4,-5'), I.LEAF, I.MOSS, undefined, 0.9);
    stroke(g, '-10.6,-13.4 -13.4,-17 -18,-16.4', 4, INK, 0.05);
    stroke(g, '-10.6,-13.4 -13.4,-16.8 -17.6,-16.4', 1.9, I.LIME, 0.05);
    eye(g, -4, -4.6, 2.9, 0.5, 0.4);
    eye(g, 1.8, -2.6, 2.5, 0.5, 0.4);
    stroke(g, '-7.4,-9 -1.4,-6', 2.2, INK, 0.4);
    stroke(g, '5.4,-6 0.8,-4.8', 2.2, INK, 0.4);
    body(g, sh('-5.4,2.4* 0,4.6 5,4.4* 3.4,8.4 -1.6,7.8', 0.1), I.CREAM, undefined, () => stroke(g, '-6,4.4 0,6.6 6,6.4', 0.8, INK, 0), 0.6);
  }, 0.86, -1.1, 1.2),

  loud('lemon', 15, (g) => place(0, 0, -0.16, 1, () => {
    body(g, sh('5,-9* 7,-16 14.4,-18* 14.6,-11.6 9.4,-7'), I.LEAF, I.MOSS, () => stroke(g, '6,-9 13,-16.6', 1, I.MOSS), 0.9);
    const p = sh('-19,1.4 -15.6,-3 -10.6,-9.8 -1,-12.8 8.4,-10.4 14,-4 18.4,-2.2 19.4,1.4 15,4.6 9,10.6 0,12.8 -9.4,10.4 -14.8,5.4 -18.2,4.6');
    body(g, p, I.LEMON, I.YOLK, () => flat(g, sh('-12,-1.4 -9.4,-6.8 -4,-9.8 -7,-5.6 -9,0', 0.1), '#fffbd0'), 1, round(0.85, 0.9, 1.7));
    // somebody licked a lemon, and it was the lemon
    stroke(g, '-8.4,-5.4* -3,-2.4* -8.6,-0.2*', 2, INK, 0.3);
    stroke(g, '8.4,-5.4* 3,-2.4* 8.6,-0.2*', 2, INK, 0.3);
    spot(g, 0, 4.6, 2.5, INK, 2.1);
    for (const l of ['-3.6,2.6 -5.4,1.6', '3.6,2.6 5.4,1.6', '-3.8,5 -6,5.2', '3.8,5 6,5.2', '-2.8,7.4 -4.2,9', '2.8,7.4 4.2,9']) stroke(g, l, 1.3, INK, 0.4);
  }), 0.82, -0.6, 1.2),

  loud('lolly', 15, (g) => place(0, 0, 0.32, 1, () => {
    body(g, sh('-2.8,10* 2.8,10* 2.6,19.4 0,21 -2.6,19.4', 0.1), I.SAND, I.TAN, undefined, 0.9);
    const p = sh('-9.4,11.4* -9.8,-6 -7.6,-13.4 -3.4,-16.4 -1.4,-12.6* 1.4,-13 2.8,-9.8* 5.8,-9.8 6.4,-6.4* 9.6,-6 9.6,11.4* 6.6,12 5.6,16 3.6,16 3,12 -4,12.4');
    body(g, p, I.SKY, undefined, () => {
      flat(g, sh('-14,-3.4 -4,-2 4,-4 14,-2.4* 14,4.4* 4,3.6 -4,5.4 -14,4*'), I.CREAM);
      flat(g, sh('-14,4 -4,5.4 4,3.6 14,4.4* 14,20* -14,20*'), I.BLUE);
      screen(g, p, I.PLUM, slope(0.25, 0.1, 1.2, 0.6));
      flat(g, sh('-7.8,-5 -7,-11.4 -4.4,-13.4 -5.4,-8 -5.8,-4*', 0.1), I.CREAM);
    });
    stroke(g, '-3,-5 -3.4,8', 1.7, INK, 0.5);
    stroke(g, '3.2,-4 3.4,8', 1.7, INK, 0.5);
  }), 0.93, 0, 0.4),

  loud('sherbet', 14, (g) => place(0, 1, -0.2, 1, () => {
    // a flying saucer, which explains the gravity
    for (const [x, y, r] of [[-6, -13, 2.6], [2.4, -17, 3.4], [9, -12, 2.2], [-1.4, -10.4, 1.8]]) body(g, ell(x, y, r, r), I.CREAM, undefined, undefined, 0.75);
    body(g, sh('-10,3 -7,9.6 0,12 7,9.6 10,3'), I.BLUE, I.PLUM);
    body(g, sh('-17.4,1.4 -14,-2.8 0,-5 14,-2.8 17.4,1.4 14,5.6 0,7.4 -14,5.6'), I.YOLK, I.ORANGE, () => {
      for (const x of [-12, -4.2, 4.2, 12]) spot(g, x, 3.6 - Math.abs(x) * 0.09, 1.5, I.DEEP, 1.3);
    });
    const dome = sh('-10.4,-0.8* -9.4,-6.4 -5.4,-10 -2.6,-9.4* -1.4,-6.8* 1.8,-9.2* 3.4,-7* 6,-9.4* 9.4,-5.6 10.4,-0.8* 0,0.8');
    body(g, dome, I.SKY, I.BLUE, () => flat(g, sh('-7.8,-2 -7.4,-5.6 -5,-7.8 -5.4,-4.4 -5.6,-1.6', 0.1), I.CREAM));
  }), 0.87, -0.2, 1.9),

  loud('honey', 15, (g) => {
    const hex = (x: number, y: number, r: number): number[] => polar(x, y, 6, () => r, 1, Math.PI / 6);
    const R = 5.9, dx = R * Math.sqrt(3), dy = R * 1.5;
    const cells: [number, number][] = [[-dx / 2, -dy], [dx / 2, -dy], [-dx, 0], [0, 0], [dx, 0], [-dx / 2, dy], [dx / 2, dy]];
    for (const [x, y] of cells) solid(g, hex(x, y - 1.6, R * 1.32), INK);
    body(g, sh('-2.4,8 -3,14 -1.4,19.4 1.6,19.6 2.4,15 3.4,11.4 5,12.4 6.4,16.4 8.6,15.8 8.6,10 8,6', 0.2), I.YOLK, I.ORANGE, undefined, 0.95);
    for (const [x, y] of cells) flat(g, hex(x, y - 1.6, R * 1.1), I.BUTTER);
    cells.forEach(([x, y], i) => {
      const p = hex(x, y - 1.6, R * 0.76);
      body(g, p, i === 1 || i === 5 ? I.BROWN : I.ORANGE, i === 1 || i === 5 ? I.CHOC : I.RUST, i === 1 || i === 5 ? undefined : () => flat(g, sh(`${x - 3.4},${y - 2.6} ${x - 1},${y - 5.4} ${x + 1},${y - 5} ${x - 1.6},${y - 2}`, 0), I.BUTTER), 0.55);
    });
  }, 0.82, 0, -1.2),

  loud('coffee', 12, (g) => place(0, 0, 0.5, 1, () => {
    const p = sh('0,-16 6.4,-14 10.4,-7 11,1 9.4,9 5,14.6 0,16 -5,14.6 -9.4,9 -11,1 -10.4,-7 -6.4,-14', 0.35);
    body(g, p, I.CRUST, I.CHOC, () => {
      const crease = op('2,-18 -1.4,-11 1.6,-3.6 2,3 -1.6,10 1,18', 0);
      brush(g, crease, 5.4, I.TAN, 0);
      brush(g, crease, 3, INK, 0);
      flat(g, sh('-8.4,-4 -7,-9.4 -4,-12 -5,-7 -6,-1.4', 0.1), I.SAND);
    }, 1.1, round(0.9, 0.7, 1.5));
    // has not slept since the plantation
    place(0, -2.4, -0.5, 1, () => {
      eye(g, -6.6, -2.6, 3.5, 0, 0, 0, '', 0.3);
      eye(g, 5, -5, 3.9, 0, 0, 0, '', 0.26);
      stroke(g, '-9.2,2.4 -6.6,3.4 -4,2.2', 1.2, INK);
      stroke(g, '2.6,0.4 5.4,1.2 8.4,-0.6', 1.2, INK);
    });
  }), 0.82, 0, -0.2),

  loud('bluecheese', 15, (g) => {
    for (const l of ['-9,-7 -11.4,-10.4 -8.4,-13.4 -10.8,-17', '-2,-11 -4.4,-14 -1.4,-17 -3,-20']) {
      stroke(g, l, 3.6, INK, 0.1);
      stroke(g, l, 1.7, I.JADE, 0.2);
    }
    const all = sh('-18,1.6* 6,-11.4 12,-11.4 17.4,-6* 17.4,9.4* -17,14.4*', 0.4);
    body(g, all, I.CREAM, undefined, () => {
      const side = sh('-19,1.6* 19,-6* 19,11* -18,17*', 0.3);
      flat(g, side, I.BUTTER);
      screen(g, side, I.SAND, slope(0.6, 0, 1.3, 0.8));
      const vein = (spec: string, c: string): void => flat(g, sh(spec, 0.3), c);
      vein('-9,6 -6,2.6 -3.4,5 0,3.4 -1.4,7.4 -4.4,9.4 -7,8.4', I.BLUE);
      vein('4,1 8,-1 9.4,2 13.4,1 12,4.4 14,7 9.4,6.4 7.4,9 6,5 3,4.4', I.BLUE);
      vein('-1,11 2.4,9 4,11 1.4,14', I.BLUE);
      vein('5,-9.4 9,-10.4 10,-8 6.4,-7', I.BLUE);
      vein('-6,-1.4 -2.4,-4.4 0,-2.4 -3,-0.6', I.BLUE);
      for (const [x, y] of [[-5, 5.4], [8.6, 3], [-2.8, 7], [11, 3.4]]) spot(g, x, y, 1, I.NIGHT);
      stroke(g, '-13,10 -9.6,9.4', 1.6, I.BLUE);
    });
    stroke(g, '-18,1.6* 17.4,-6*', 1.6, INK, 0.3);
  }, 0.87, 0.4, 2.4),

  loud('mintleaf', 13, (g) => {
    stroke(g, '0,6 -0.6,11 2.4,17.4', 4, INK, 0.1);
    stroke(g, '0,6 -0.6,11 2.2,17', 1.9, I.LEAF, 0.1);
    const one = (x: number, y: number, rot: number, len: number, w: number, c: string): void => place(x, y, rot, 1, () => {
      const p = leaf(len, w);
      body(g, p, c, I.MOSS, undefined, 1, round(0.6, 0.9, 1.6));
      stroke(g, `0,0 ${len * 0.5},-0.6 ${len * 0.95},0`, 1.4, INK, 0.8);
      for (let i = 1; i < 4; i++) for (const q of [-1, 1]) stroke(g, `${len * i * 0.22},0 ${len * i * 0.22 + 3},${w * 0.55 * q}`, 1, INK, 0.9);
    });
    one(2, 8, -0.3, 13, 5, I.JADE);
    one(-1.4, 8, Math.PI + 0.24, 13, 5, I.JADE);
    one(1.4, 5, -0.98, 19, 6.6, '#7fdcb4');
    one(-1.2, 5, Math.PI + 0.98, 19, 6.6, '#7fdcb4');
  }, 0.92, 0, 0),

  loud('baba', 15, (g) => place(0, 0, 0.17, 1, () => {
    // soaked through, holding it together
    const p = sh('-10,-4 -14,3 -15.4,11 -12,15.6 -7,13.8* -3.8,16.4 0,14.2* 4,16.4 7.2,13.8* 12.4,15.4 15.4,10.6 14,3 10,-4');
    body(g, p, I.TAN, I.CRUST, () => {
      for (const l of ['-7,14 -8.4,6 -6,-2', '0,15 0,6', '7.2,14 8.4,6 6,-2']) stroke(g, l, 1.4, I.BROWN, 0.6);
    });
    body(g, sh('-13,-1 -12.4,-6.4 -8.4,-8.4 -8,-12.4 -3.4,-14.4 0.4,-17.4 5,-14.4 7.4,-12 7.8,-8.4 12.4,-6.4 13,-1 9,1.4 5,-0.6 0,1.6 -5,-0.6 -9,1.4'), I.CREAM, I.SAND, () => { stroke(g, '-9,-6 0,-4.4 8,-7', 1.3, I.TAN); stroke(g, '-5,-11 1,-9.6 5.4,-12', 1.3, I.TAN); });
    body(g, ell(0.6, -17, 3.7, 3.5), I.RED, I.DEEP, () => flat(g, ell(-0.6, -18, 1.1, 0.8), I.CREAM), 0.85);
    eye(g, -4.6, 5.6, 3, -0.6, 0.3, 0.55, I.TAN);
    eye(g, 4.4, 5, 3.3, 0.7, -0.3, 0.25, I.TAN);
    stroke(g, '-3,10.8 -1,10 1,11.2 3.4,10', 1.5);
  }), 0.82, 0, 0.8),

  loud('garlic', 14, (g) => {
    for (const l of ['-3,13 -4.4,17', '0,14 0.4,18', '3,13 5,16.6']) stroke(g, l, 1.6);
    const p = sh('-2.4,-19* 1.4,-20.4* 3.4,-18.4* 2.8,-12.6 6.4,-8 13.6,-2.4 16,5 11.6,11.8 4,13.6 0,12.6 -4,13.6 -11.6,11.8 -16,5 -13.6,-2.4 -6.4,-8 -2.8,-12.6');
    body(g, p, I.CREAM, I.LILAC, () => {
      for (const l of ['-10.6,9 -12.4,3.6 -8,-3.4 -2,-10', '10.6,9 12.4,3.6 8,-3.4 2,-10', '0,-15 0,-9']) stroke(g, l, 2, I.GRAPE, 0.9);
      flat(g, sh('-12.4,4 -11.6,-0.4 -7.4,-4.6 -9.6,0 -10,4.4', 0.1), '#fffaf0');
    }, 1, slope(0.7, -0.2, 1, 0.8));
    stroke(g, '-1.4,-12 -5.6,-4 -6.4,4 -3.6,12.4', 1.7, INK, 0.7);
    stroke(g, '1.4,-12 5.6,-4 6.4,4 3.6,12.4', 1.7, INK, 0.7);
    // breath
    stroke(g, '-2.2,4.4 0,5.6 2.4,4.2', 1.5);
    spot(g, -2.4, 0.6, 0.95);
    spot(g, 2.4, 0.4, 0.95);
  }, 0.82, 0, 1.8),

  loud('foil', 13, (g) => {
    // screwed up and thrown, like most sandwiches
    const n = 11, m = 7;
    const out: number[] = [], mid: number[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (rnd() - 0.5) * 0.3, r = 12.4 + rnd() * 3.4; out.push(Math.cos(a) * r, Math.sin(a) * r * 0.94); }
    for (let i = 0; i < m; i++) { const a = (i / m) * 6.283 + 0.4 + (rnd() - 0.5) * 0.4, r = 5.6 + rnd() * 2.6; mid.push(Math.cos(a) * r - 1, Math.sin(a) * r - 1); }
    const pt = (q: number[], i: number): string => `${q[(i * 2) % q.length].toFixed(2)},${q[(i * 2 + 1) % q.length].toFixed(2)}*`;
    const p = sh(Array.from({ length: n }, (_, i) => pt(out, i)).join(' '), 0.25);
    const shades = [I.CREAM, I.ICE, I.STEEL, I.STEEL, I.SLATE, I.SLATE, I.NIGHT];
    const pick = (x: number, y: number): string => shades[Math.max(0, Math.min(6, Math.round(3 + (x * 0.13 + y * 0.19) + (rnd() - 0.5) * 3.4)))];
    const facet = (a: string, b: string, c: string): void => {
      const [x, y] = [a, b, c].reduce((o, t) => { const q = t.replace('*', '').split(','); return [o[0] + +q[0] / 3, o[1] + +q[1] / 3]; }, [0, 0]);
      flat(g, sh(`${a} ${b} ${c}`, 0), pick(x, y));
    };
    body(g, p, I.STEEL, undefined, () => {
      let j = 0;
      for (let i = 0; i < n; i++) {
        facet(pt(out, i), pt(out, i + 1), pt(mid, j));
        if ((i + 1) / n > (j + 0.8) / m) { facet(pt(out, i + 1), pt(mid, j), pt(mid, j + 1)); j++; }
      }
      for (let i = 0; i < m; i++) facet(pt(mid, i), pt(mid, i + 1), '-1.6,-0.6*');
    }, 1.1);
    for (let i = 0; i < m; i++) {
      if (i % 3 !== 2) stroke(g, `${pt(mid, i)} ${pt(mid, i + 1)}`, 1.1, INK, 0.7);
      if (i & 1) stroke(g, `-1.6,-0.6* ${pt(mid, i)}`, 1, INK, 0.7);
      else stroke(g, `${pt(mid, i)} ${pt(out, Math.round((i * n) / m + 0.6))}`, 1, INK, 0.7);
    }
    body(g, star4(-7, -8, 6.6, 0.26, 0.15), '#fffaf0', undefined, undefined, 0.6);
  }, 0.92, 0, 0),

  loud('clove', 12, (g) => place(0, 0, 0.62, 1, () => {
    body(g, sh('-3.6,-3 -3.4,4 -2.8,12 -1.4,18.4 1.4,18.4 2.8,12 3.4,4 3.6,-3', 0.2), I.CRUST, I.CHOC, undefined, 1);
    const crown = sh('-3.4,2.4 -7.4,0.4 -16,-3* -11.4,-7.4 -5.6,-8.4* 0,-6 5.6,-8.4* 11.4,-7.4 16,-3* 7.4,0.4 3.4,2.4');
    body(g, crown, I.BROWN, I.CHOC, () => { flat(g, sh('-12.4,-5.4* -10,-7.4 -6.4,-6.4 -8,-3.4', 0), I.TAN); flat(g, sh('8,-7.6 12,-6 9,-4.4', 0), I.CRUST); });
    // the bud, past caring
    body(g, ell(0, -10, 7.6, 7), I.TAN, I.BROWN, () => flat(g, sh('-5.6,-9.4 -4.4,-13.6 -0.6,-15.4 -2.6,-12.4 -3.8,-8.6', 0.1), I.BUTTER));
    place(0, -10, -0.62, 1, () => {
      for (const x of [-2.9, 2.9]) {
        stroke(g, `${x - 1.6},-1.8 ${x + 1.6},1.4`, 1.5, INK, 0.2);
        stroke(g, `${x + 1.6},-1.8 ${x - 1.6},1.4`, 1.5, INK, 0.2);
      }
      stroke(g, '-2,4 2.4,3.8', 1.5, INK, 0.3);
    });
  }), 0.82, 0.4, -0.4),

  loud('gumball', 14, (g) => {
    // the whole machine. He was in a hurry
    body(g, sh('-6.4,3* 6.4,3* 7.6,8 10.4,13.6* 9.8,17.6* -9.8,17.6* -10.4,13.6* -7.6,8', 0.2), I.RED, I.DEEP);
    const globe = ell(0, -6, 12.4, 11.4, 0, 0.3);
    body(g, globe, I.ICE, undefined, () => {
      const cs = [I.GRAPE, I.YOLK, I.AQUA, I.RED, I.LEAF, I.CREAM];
      const at = [[-8.6, 1], [-3, 2.6], [3, 2.6], [8.8, 0.6], [-10.4, -5], [-5, -3.4], [0.4, -3], [6, -4.6], [11, -5.4], [-2, -8.6]];
      at.forEach(([x, y], i) => { solid(g, ell(x + 0.3, y + 0.3, 3.7, 3.6, 0, 0.1), INK); flat(g, ell(x, y, 2.9, 2.8, 0, 0.1), cs[(i * 5 + 1) % 6]); });
      flat(g, sh('-9.4,-7 -7.4,-12 -3,-15 -5.4,-11 -7,-6.4', 0.1), '#fffaf0');
    }, 1);
    body(g, sh('-7.4,-16* -5,-19.6 0,-20.6 5,-19.6 7.4,-16* 0,-15', 0.1), I.RED, I.DEEP, undefined, 0.9);
    body(g, sh('-8,3.4* 8,3.4* 7.6,6.4* -7.6,6.4*', 0.1), I.YOLK, undefined, undefined, 0.7);
    solid(g, sh('-3,9.4 0,8.6 3,9.4 3.4,14.6* -3.4,14.6*', 0.1), INK);
    flat(g, ell(1, 13.4, 2.3, 2.2, 0, 0.1), I.AQUA);
  }, 0.77, 0, 0.6),
];
