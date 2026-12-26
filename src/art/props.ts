/** Things that visit the mouth and are not dinner (mostly). Sizes are in world units. */
import type { Picture } from './index.ts';
import { GOLD, INK, WHITE, HOST_INKS } from './palette.ts';
import * as I from './inks.ts';
import { body, brush, ell, eye, flat, op, place, polar, sh, slope, solid, spot, star4, stroke, type G } from './ink.ts';

const prop = (id: string, box: number, draw: (g: G, state: number) => void, edge: Picture['edge'] = 'none', states = 1): Picture =>
  ({ id, box, states, edge, draw });

/** one cherry tree bough, growing towards -x from the right */
const branch = (stage: number): Picture => prop('branch' + stage, 46, (g) => {
  const tip = -6 - stage * 11;
  stroke(g, `40,22 20,8 2,2 ${tip},-10`, 7 + stage * 2, INK, 0.6);
  stroke(g, `40,22 20,8 2,2 ${tip},-10`, 3.6 + stage * 1.6, I.BROWN, 0.6);
  if (stage > 1) { stroke(g, '14,6 8,-12 -4,-24', 6, INK, 0.7); stroke(g, '14,6 8,-12 -4,-24', 3, I.BROWN, 0.7); }
  const leaf = (x: number, y: number, a: number): void => place(x, y, a, 1, () => body(g, sh('0,0* 6,-5 14,0* 6,5'), I.LEAF, I.MOSS, undefined, 0.8));
  leaf(tip, -10, -2.6); leaf(2, 2, -1.8);
  if (stage > 1) { leaf(-4, -24, -2.2); leaf(-4, -24, -0.8); leaf(20, 9, 1.8); }
  if (stage > 2) { leaf(8, -12, -0.2); leaf(tip + 14, -3, 2.2); for (const [x, y] of [[-24, -18], [10, -24], [-10, 4]]) body(g, polar(x, y, 40, (a) => 5 + Math.abs(Math.sin(a * 2.5)) * 2), WHITE, I.LILAC, () => spot(g, x, y, 1.8, I.YOLK), 0.7); }
});

const wanderer = prop('wanderer', 30, (g, state) => {
  const step = state ? -1 : 1;
  stroke(g, `-3,10 ${-6 * step},20 ${-8 * step},26`, 5, INK, 0.2);
  stroke(g, `3,10 ${6 * step},20 ${9 * step},26`, 5, INK, 0.2);
  stroke(g, `14,-12 ${16 + 2 * step},26`, 3.4, INK, 0); stroke(g, `14,-12 ${16 + 2 * step},26`, 1.6, I.TAN, 0);
  body(g, ell(-9, -3, 8, 9), I.CRUST, I.BROWN);
  body(g, sh('-7,-9 7,-9 12,13* -12,13*'), I.JADE, I.MOSS);
  body(g, ell(2, -13, 6.4, 6), I.SAND, I.TAN);
  body(g, sh('-12,-15* -5,-18 -3,-25 6,-25 8,-18 15,-15* 2,-16.6'), I.NIGHT, INK);
  eye(g, 4.4, -13, 1.8, 0.8, 0);
  stroke(g, '7,-4 14,-2', 3.4, INK, 0.2);
});

export const PROPS: Picture[] = [
  prop('bell', 27, (g) => {
    stroke(g, '0,-27 1,-17 0,-12', 3.4, INK, 0); stroke(g, '0,-27 1,-17 0,-12', 1.4, I.RED, 0);
    body(g, ell(0, -12, 3.6, 3), GOLD, I.ORANGE);
    body(g, sh('-18,8* -17,-3 -9,-10 0,-11.6 9,-10 17,-3 18,8*'), GOLD, I.ORANGE, () => flat(g, sh('-13,3 -11,-4 -5,-8 -8,0 -9,4'), I.BUTTER));
    body(g, sh('-22,8* 22,8* 21,13 -21,13', 0.15), I.RUST, I.BROWN);
    body(g, ell(0, 16.6, 4, 3.4), GOLD, I.ORANGE);
  }, 'gold'),
  prop('golden', 20, (g) => {
    body(g, sh('-10,-3 -5,-10 3,-8 10,-10 11,1 6,5 7,11 -3,9 -10,7'), GOLD, I.ORANGE, () => flat(g, ell(-3, -3, 3.4, 2.4, -0.6), I.BUTTER));
    solid(g, star4(7, -9, 6), WHITE);
  }, 'loud'),
  prop('mint', 31, (g) => {
    body(g, ell(0, 0, 24), WHITE, I.ICE);
    for (let i = 0; i < 6; i++) place(0, 0, (i * Math.PI) / 3, 1, () => flat(g, sh('0,0* 9,-8 22,-7 22,4 12,3'), I.JADE));
    body(g, ell(0, 0, 13), WHITE, I.ICE, undefined, 0.8);
  }, 'gold'),
  prop('uvula', 22, (g) => {
    body(g, sh('-10,-22* 10,-22* 5,-12 4,-4 10,4 9,14 0,20 -9,14 -10,4 -4,-4 -5,-12'), I.GRAPE, I.PLUM, () => flat(g, ell(-4, 7, 2.4, 4.6, 0.3), I.LILAC));
  }),
  prop('jaw', 28, (g) => {
    for (const s of [-1, 1]) place(0, s * 12, 0, 1, () => {
      body(g, sh(`-24,${s * 10} -22,${-s * 2} 0,${-s * 5} 22,${-s * 2} 24,${s * 10} 0,${s * 5}`), I.DEEP, I.CHOC);
      for (let i = -2; i <= 2; i++) body(g, sh(`${i * 8.4 - 3.8},${-s * 2} ${i * 8.4 + 3.8},${-s * 2} ${i * 8.4 + 3},${-s * 9} ${i * 8.4},${-s * 10} ${i * 8.4 - 3},${-s * 9}`), WHITE, I.SAND, undefined, 0.8);
    });
  }),
  prop('halo', 24, (g) => {
    brush(g, op('-19,0 -13,-7 0,-9 13,-7 19,0 13,7 0,9 -13,7 -19,0', 0), 7, INK, 0);
    brush(g, op('-19,0 -13,-7 0,-9 13,-7 19,0 13,7 0,9 -13,7 -19,0', 0), 3.8, GOLD, 0);
  }),
  prop('plaster', 18, (g) => place(0, 0, -0.5, 1, () => {
    body(g, sh('-16,-5 -12,-7 12,-7 16,-5 16,5 12,7 -12,7 -16,5'), I.SAND, I.TAN);
    body(g, sh('-5,-6* 5,-6* 5,6* -5,6*', 0.1), I.CREAM, I.SAND, undefined, 0.7);
    for (const x of [-11, 11]) for (const y of [-2.4, 2.4]) spot(g, x, y, 0.9, I.CRUST);
  })),
  prop('soot', 22, (g) => {
    solid(g, polar(0, 0, 60, (a) => 15 + Math.sin(a * 7) * 2.6 + Math.sin(a * 3 + 1) * 2.4), INK);
    for (const [x, y, r] of [[18, -8, 2.4], [-17, 11, 2], [9, 18, 1.6], [-14, -15, 1.4]]) spot(g, x, y, r);
    eye(g, -5, -2, 3.6, 0, 0); eye(g, 5, -2, 3.6, 0, 0);
  }),
  prop('phone', 32, (g) => place(0, 3, -0.12, 1, () => {
    // a whole telephone: base, dial, and the receiver lifting off it
    body(g, sh('-17,-2 17,-2 23,20* -23,20*'), I.RED, I.DEEP);
    body(g, ell(0, 9, 9, 8.4), I.CREAM, I.SAND, () => { for (let i = 0; i < 7; i++) spot(g, Math.cos(i * 0.8 + 2.4) * 5.6, 9 + Math.sin(i * 0.8 + 2.4) * 5.2, 1.4); });
    stroke(g, '-19,-12 -11,-19 0,-20 11,-19 19,-12', 7.6, INK, 0); stroke(g, '-19,-12 -11,-19 0,-20 11,-19 19,-12', 4.4, I.RED, 0);
    for (const s of [-1, 1]) body(g, ell(s * 19, -10, 7, 5.6, s * 0.6), I.RED, I.DEEP);
    for (const s of [-1, 1]) stroke(g, `${s * 16},-23 ${s * 23},-28`, 2.4);
  }), 'white'),
  prop('spoon', 46, (g) => place(0, 0, 0.3, 1, () => {
    body(g, sh('-4,-44 4,-44 3,-10 6,0 -6,0 -3,-10'), I.STEEL, I.SLATE);
    body(g, ell(0, 18, 16, 21), I.STEEL, I.SLATE);
    body(g, ell(0, 19, 11.6, 16), I.PLUM, I.NIGHT, () => flat(g, ell(-4, 12, 3, 6, 0.4), I.LILAC), 0.8);
  })),
  prop('fairy', 28, (g) => {
    for (const s of [-1, 1]) body(g, ell(s * 14, -6, 11, 7, s * -0.7), I.ICE, I.SKY);
    body(g, sh('-4,-4 4,-4 11,17* 5,15 0,18 -5,15 -11,17*'), I.LILAC, I.GRAPE);
    body(g, ell(0, -10, 6.4), I.SAND, I.TAN);
    body(g, sh('-8,-10 -6,-18 2,-19 8,-14 8,-8 3,-13 -5,-13'), I.YOLK, I.ORANGE, undefined, 0.8);
    spot(g, -2.4, -9, 1); spot(g, 2.4, -9, 1);
    stroke(g, '8,2 19,-14', 2);
    body(g, star4(20, -16, 7), I.BUTTER, undefined, undefined, 0.7);
  }),
  prop('mirror', 30, (g) => {
    body(g, sh('-3.6,10* 3.6,10* 5,28 -5,28'), I.CRUST, I.BROWN);
    body(g, ell(0, -6, 19, 19), GOLD, I.ORANGE);
    body(g, ell(0, -6, 14, 14), I.ICE, I.SKY, () => { stroke(g, '-9,-6 -6,-13 0,-16', 2.6, WHITE); stroke(g, '-2,-2 6,-12', 1.4, WHITE); });
  }, 'gold'),
  prop('bill', 34, (g) => place(0, 0, 0.06, 1, () => {
    body(g, sh('-20,-30* 20,-30* 20,28* 14,23* 7,29* 0,23* -7,29* -14,23* -20,28*', 0.2), WHITE, I.SAND);
    stroke(g, '-12,-22 12,-22', 3, INK, 0);
    for (const y of [-14, -7, 0]) { stroke(g, `-14,${y} 0,${y}`, 1.4, I.SLATE, 0); stroke(g, `7,${y} 14,${y}`, 1.4, I.SLATE, 0); }
    stroke(g, '-14,11 14,11', 2, INK, 0);
  })),
  prop('dognose', 62, (g) => {
    body(g, sh('-38,-56* 38,-56* 34,-22 56,8 40,34 0,28 -40,34 -56,8 -34,-22'), I.TAN, I.CRUST);
    body(g, sh('-30,-8 -16,-20 16,-20 30,-8 22,12 0,24 -22,12'), I.NIGHT, INK, () => flat(g, ell(-10, -12, 9, 4, -0.2), I.SLATE), 1.6);
    for (const s of [-1, 1]) solid(g, ell(s * 12, 1, 6, 4.4, s * 0.6), INK);
    stroke(g, '0,23 0,34', 3);
  }),
  prop('dogtongue', 66, (g) => {
    body(g, sh('-30,58* -36,10 -30,-30 -14,-54 4,-58 24,-46 35,-16 36,20 30,58*'), I.SALMON, I.CORAL, undefined, 1.8);
    stroke(g, '0,56 1,10 -2,-36', 3.4, I.DEEP);
    for (const [x, y] of [[-18, -18], [15, -28], [20, 6], [-20, 20], [-6, -40], [12, 34]]) spot(g, x, y, 2, I.CORAL);
  }),
  prop('bee', 20, (g) => {
    for (const s of [-1, 1]) body(g, ell(s * 8, -7, 7, 4.4, s * -0.7), I.ICE, I.SKY, undefined, 0.7);
    body(g, ell(0, 2, 11, 9), I.YOLK, I.ORANGE, () => { for (const x of [-2, 5]) stroke(g, `${x},-9 ${x + 2},2 ${x},12`, 3.4, INK, 0); });
    eye(g, -6, -1, 2.8, -0.5, 0);
    stroke(g, '11,3 15,5', 2);
  }, 'gold'),
  prop('wisdom', 24, (g) => {
    body(g, sh('-14,-10 -7,-15 0,-10 7,-15 14,-10 14,3 10,9 9,18 4,19 0,9 -4,19 -9,18 -10,9 -14,3'), WHITE, I.SAND);
    eye(g, -5, -3, 3, 0, 0.3, 0.3, WHITE); eye(g, 5, -3, 3, 0, 0.3, 0.3, WHITE);
    for (const s of [-1, 1]) body(g, ell(s * 5, -3, 5.6, 5.6), 'rgba(0,0,0,0)', undefined, undefined, 0), brush(g, op(`${s * 5 - 5},-3 ${s * 5},-8 ${s * 5 + 5},-3 ${s * 5},2 ${s * 5 - 5},-3`, 0), 1.3, INK, 0);
    body(g, sh('-7,4 0,2 7,4 3,13 0,15 -3,13'), I.STEEL, I.SLATE, undefined, 0.8);
  }, 'gold'),
  prop('slip', 26, (g) => place(0, 0, -0.07, 1, () => {
    body(g, sh('-25,-8* 25,-8* 22,0* 25,8* -25,8* -22,0*', 0.3), WHITE, I.SAND);
    stroke(g, '-15,-2 15,-2', 1.4, I.SLATE, 0); stroke(g, '-11,3 11,3', 1.4, I.SLATE, 0);
  })),
  { ...wanderer, states: 2 },
  prop('flower', 26, (g) => {
    stroke(g, '0,2 3,14 0,24', 4.6, INK, 0); stroke(g, '0,2 3,14 0,24', 2.2, I.LEAF, 0);
    body(g, sh('2,17* 8,11 16,11* 11,18'), I.LEAF, I.MOSS, undefined, 0.8);
    body(g, polar(0, -5, 60, (a) => 11 + Math.abs(Math.sin(a * 3)) * 6), I.LILAC, I.GRAPE);
    body(g, ell(0, -5, 5.6), GOLD, I.ORANGE);
  }, 'gold'),
  prop('kisser', 66, (g) => {
    body(g, sh('-58,0* -40,-18 -16,-30 0,-18 16,-30 40,-18 58,0* 36,24 0,34 -36,24'), I.GRAPE, I.PLUM, () => flat(g, ell(-30, -12, 12, 5, -0.5), I.LILAC), 1.8);
    body(g, sh('-52,0* -22,-6 0,-2 22,-6 52,0* 22,8 0,10 -22,8'), I.NIGHT, undefined, undefined, 1.2);
    for (const l of ['-24,16 -20,27', '0,20 0,31', '24,16 20,27']) stroke(g, l, 2.4, I.PLUM);
  }),
  branch(1), branch(2), branch(3),
  prop('orchardcherry', 18, (g) => {
    stroke(g, '0,-6 1,-12 6,-16', 3, INK, 0); stroke(g, '0,-6 1,-12 6,-16', 1.4, I.LEAF, 0);
    body(g, sh('0,-7 7,-10 11,-1 7,9 -4,10 -11,0 -7,-10'), I.RED, I.DEEP, () => flat(g, ell(-4, -4, 3, 1.8, -0.8), I.CREAM));
  }, 'gold'),
  prop('sheep', 24, (g) => {
    for (const x of [-9, -3, 5, 11]) stroke(g, `${x},6 ${x},19`, 4, INK, 0.1);
    body(g, polar(0, -1, 72, (a) => 15 + Math.abs(Math.sin(a * 5)) * 2.6, 0.75), WHITE, I.ICE);
    body(g, ell(14, -7, 7, 7.6, -0.3), HOST_INKS.nan.shade, I.NIGHT);
    body(g, ell(8, -10, 4.6, 2.4, 0.7), HOST_INKS.nan.shade, undefined, undefined, 0.7);
    eye(g, 16, -8, 2.4, 0.5, 0);
    body(g, polar(12, -15, 40, (a) => 4.4 + Math.abs(Math.sin(a * 3))), WHITE, I.ICE, undefined, 0.6);
  }, 'gold'),
];
