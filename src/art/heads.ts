/** The nine mouths as faces (mouth open), and the sixteen habits as rubber stamps. */
import type { Picture } from './index.ts';
import { GOLD, INK, MINT, WHITE, HOST_INKS, type Inks } from './palette.ts';
import * as I from './inks.ts';
import { HABITS } from '../sim/rules.ts';
import { stamp } from './symbols.ts';
import { body, brush, ell, eye, flat, op, place, polar, sh, solid, spot, star4, stroke, within, type G } from './ink.ts';

type Face = (g: G, c: Inks) => void;

/** the gob: dark hole, tongue, and whichever teeth are still reporting for duty */
function gob(g: G, c: Inks, x: number, y: number, rx: number, ry: number, top: number[], low: number[], tooth = WHITE): void {
  const hole = ell(x, y, rx, ry);
  body(g, hole, c.mouth, undefined, undefined, 1.4);
  within(g, hole, () => {
    solid(g, ell(x, y + ry * 0.8, rx * 0.66, ry * 0.55), c.gum);
    const w = rx / 3.4;
    for (const [list, s] of [[top, -1], [low, 1]] as const) for (const i of list) {
      const tx = x + i * w * 1.1, edge = y + s * ry * Math.sqrt(Math.max(0.1, 1 - ((tx - x) / rx) ** 2));
      body(g, sh(`${tx - w / 2},${edge + s * 6}* ${tx + w / 2},${edge + s * 6}* ${tx + w * 0.4},${edge - s * ry * 0.36} ${tx - w * 0.4},${edge - s * ry * 0.36}`), tooth, undefined, undefined, 0.8);
    }
  });
}
const eyes = (g: G, x: number, y: number, r: number, lid: number, c: Inks, look = 0, tilt = 0): void => {
  eye(g, -x, y, r, look, tilt, lid, c.skin); eye(g, x, y, r, look, tilt, lid, c.skin);
};
const head = (g: G, c: Inks, spec: string): void => body(g, sh(spec), c.skin, c.shade, () => flat(g, ell(-24, -26, 8, 4, -0.7), c.light), 1.6);
const ALL = [-2, -1, 0, 1, 2];

const FACES: Record<string, Face> = {
  dennis(g, c) {
    for (const s of [-1, 1]) body(g, ell(s * 39, -6, 8, 10), c.skin, c.shade);
    head(g, c, '0,-50 28,-42 40,-14 36,24 20,46 0,51 -20,46 -36,24 -40,-14 -28,-42');
    for (const l of ['-8,-48 -4,-58 3,-60', '2,-49 8,-56 15,-55']) stroke(g, l, 2.6);
    eyes(g, 14, -20, 8, 0.3, c);
    body(g, ell(0, -6, 8, 7), c.light, c.skin);
    gob(g, c, 0, 24, 25, 19, ALL, ALL);
  },
  nan(g, c) {
    body(g, ell(0, -46, 17, 14), I.STEEL, I.SLATE);
    head(g, c, '0,-40 26,-36 40,-10 34,28 16,46 -16,46 -34,28 -40,-10 -26,-36');
    body(g, polar(0, -28, 90, (a) => 34 + Math.abs(Math.sin(a * 6)) * 5, 0.42), I.STEEL, I.SLATE);
    for (const s of [-1, 1]) { eye(g, s * 14, -8, 6, 0, 0, 0.45, c.skin); brush(g, op(`${s * 14 - 11},-8 ${s * 14},-19 ${s * 14 + 11},-8 ${s * 14},3 ${s * 14 - 11},-8`, 0), 2.4, INK, 0); }
    stroke(g, '-3,-10 3,-10', 2.4);
    gob(g, c, 0, 25, 22, 16, [-2, -1, 1, 2], [-2, 0, 2]);
  },
  baby(g, c) {
    for (const s of [-1, 1]) body(g, ell(s * 42, 2, 8, 9), c.skin, c.shade);
    head(g, c, '0,-46 32,-40 45,-6 36,34 0,48 -36,34 -45,-6 -32,-40');
    stroke(g, '0,-44 -4,-56 6,-58 7,-50', 3);
    eyes(g, 17, -14, 10, 0, c);
    body(g, ell(0, -1, 4.6, 3.6), c.light, c.skin);
    for (const s of [-1, 1]) spot(g, s * 31, 10, 6, c.light, 4);
    gob(g, c, 0, 25, 20, 17, [-0.5, 0.5], [-0.5, 0.5]);
  },
  shark(g, c) {
    body(g, sh('-8,-38* 8,-60* 20,-36*'), c.skin, c.shade);
    head(g, c, '0,-46 30,-32 46,0 44,30 24,48 -24,48 -44,30 -46,0 -30,-32');
    eyes(g, 24, -20, 6, 0.25, c, 0, 0.4);
    for (const s of [-1, 1]) { stroke(g, `${s * 34},-30 ${s * 14},-25`, 3); for (const x of [36, 41]) stroke(g, `${s * x},-8 ${s * (x + 1)},2`, 2); }
    const hole = sh('-34,4 0,-2 34,4 26,34 0,42 -26,34');
    body(g, hole, c.mouth, undefined, undefined, 1.4);
    within(g, hole, () => {
      solid(g, ell(0, 42, 22, 12), c.gum);
      for (let x = -30; x <= 30; x += 10) {
        body(g, sh(`${x - 5},-4* ${x + 5},-4* ${x},14*`, 0), WHITE, undefined, undefined, 0.7);
        body(g, sh(`${x},44* ${x + 10},44* ${x + 5},27*`, 0), WHITE, undefined, undefined, 0.7);
      }
    });
  },
  count(g, c) {
    body(g, sh('-48,-6* -30,20 0,30 30,20 48,-6* 42,52* -42,52*'), I.DEEP, I.CHOC);
    for (const s of [-1, 1]) body(g, sh(`${s * 30},-18* ${s * 50},-34* ${s * 34},6*`), c.skin, c.shade);
    head(g, c, '0,-48 26,-40 34,-10 28,26 0,50 -28,26 -34,-10 -26,-40');
    solid(g, sh('-30,-34 -14,-50 0,-52 14,-50 30,-34 16,-40 0,-26* -16,-40'), INK);
    eyes(g, 12, -15, 7, 0.4, c, 0, 0.5);
    for (const s of [-1, 1]) stroke(g, `${s * 22},-29 ${s * 4},-21`, 3);
    stroke(g, '-2,-8 -5,4 3,4', 2.2);
    gob(g, c, 0, 24, 18, 15, [], []);
    for (const s of [-1, 1]) body(g, sh(`${s * 12},12* ${s * 5},12* ${s * 9},27*`, 0), WHITE, undefined, undefined, 0.8);
  },
  horse(g, c) {
    for (const s of [-1, 1]) body(g, sh(`${s * 10},-40* ${s * 28},-60* ${s * 29},-30*`), c.skin, c.shade);
    head(g, c, '0,-48 22,-40 28,-14 24,6 34,30 24,50 -24,50 -34,30 -24,6 -28,-14 -22,-40');
    body(g, sh('-12,-46 -6,-56 2,-48 10,-56 12,-44 6,-28 0,-36 -8,-26'), I.CHOC, INK);
    eyes(g, 18, -20, 7, 0.3, c);
    for (const s of [-1, 1]) solid(g, ell(s * 13, 10, 4, 6, s * 0.5), INK);
    gob(g, c, 0, 34, 21, 12, [-1.4, 0, 1.4], [-1.4, 0, 1.4], I.BUTTER);
  },
  dentist(g, c) {
    head(g, c, '0,-48 28,-40 40,-10 34,28 16,48 -16,48 -34,28 -40,-10 -28,-40');
    stroke(g, '-38,-28 0,-36 38,-28', 5, INK, 0);
    body(g, ell(0, -36, 12, 12), I.STEEL, I.SLATE); spot(g, 0, -36, 3.6);
    eyes(g, 15, -13, 6.4, 0.2, c);
    body(g, sh('-30,0 0,-5 30,0 24,36 0,46 -24,36'), I.ICE, I.SKY);
    gob(g, c, 0, 21, 19, 13, ALL, ALL, GOLD);
  },
  hen(g, c) {
    body(g, sh('-18,-34* -20,-52 -10,-47 -4,-60 6,-49 16,-55 20,-34*'), I.RED, I.DEEP);
    head(g, c, '0,-42 26,-34 34,-4 40,30 26,50 -26,50 -40,30 -34,-4 -26,-34');
    eyes(g, 17, -18, 8, 0, c);
    body(g, sh('-26,0 0,-14 26,0* 0,6'), I.YOLK, I.ORANGE);
    gob(g, c, 0, 19, 16, 13, [], [0]);
    body(g, sh('-18,26 0,33 18,26* 0,43'), I.YOLK, I.ORANGE);
    body(g, ell(0, 48, 7, 8), I.RED, I.DEEP);
  },
  snail(g, c) {
    body(g, ell(24, -8, 30, 30), I.CRUST, I.BROWN, () => brush(g, op('24,-8 32,-12 34,0 20,6 10,-8 18,-26 40,-28 50,-10', 0), 3, I.CHOC, 0.4));
    for (const x of [-30, -6]) { stroke(g, `${x},-6 ${x - 3},-42`, 9, INK, 0); stroke(g, `${x},-6 ${x - 3},-42`, 5.4, c.skin, 0); eye(g, x - 3, -45, 8, 0.2, 0.2, 0.3, c.skin); }
    body(g, sh('-18,-10 4,0 12,24 46,40 48,48* -40,48* -44,20 -36,-4'), c.skin, c.shade, () => flat(g, ell(-32, 4, 5, 8, 0.3), c.light), 1.6);
    gob(g, c, -18, 22, 17, 13, ALL, ALL);
  },
};

type Mark = (g: G) => void;
const line = (g: G, s: string, w = 2): void => brush(g, op(s, 0), w, MINT, 0);
const blob = (g: G, spec: string): void => solid(g, sh(spec, 0), MINT);
const toothMark = (g: G): void => blob(g, '-6,-5 -3,-7 0,-5 3,-7 6,-5 5.6,1 3.6,7* 2,6 0,2 -2,6 -3.6,7* -5.6,1');
const HABIT: Record<string, Mark> = {
  gold: (g) => { toothMark(g); solid(g, star4(5, -5, 4.6), GOLD); },
  long: (g) => { line(g, '-7,-6 0,-7 7,-6', 2); blob(g, '-4,-5* 4,-5* 4,4 0,8.4 -4,4'); brush(g, op('0,-4 0,4', 0), 1, INK, 0.5); },
  syrup: (g) => { for (const [x, y] of [[-4.4, 2], [4.4, 2], [0, -4]]) blob(g, `${x},${y - 5}* ${x + 3.4},${y + 1} ${x},${y + 4} ${x - 3.4},${y + 1}`); },
  grinder: (g) => { for (const s of [-1, 1]) for (const x of [-4.6, 0, 4.6]) blob(g, `${x - 2},${s * 7.4}* ${x + 2},${s * 7.4}* ${x},${s * 1.4}*`); },
  lisp: (g) => { line(g, '-8,-4 -4,-4'); line(g, '4,-4 8,-4'); for (const x of [-6.4, 6.4]) blob(g, `${x - 2},-4* ${x + 2},-4* ${x + 1.6},1 ${x - 1.6},1`); line(g, '0,-3 0,7', 1.6); line(g, '-3,4 0,7.6 3,4', 1.6); },
  dribble: (g) => { line(g, '-7,-5 0,-3 7,-5', 2.4); line(g, '2,-3 2.4,3', 2.4); solid(g, ell(2.4, 5, 2.8), MINT); },
  gullet: (g) => { solid(g, ell(0, 0, 7.4, 6.4), MINT); solid(g, ell(0, 1, 4.6, 4), INK); line(g, '0,-6 0,-1', 2.4); },
  iron: (g) => { toothMark(g); brush(g, op('-3,-2 3,-2', 0), 1.4, INK, 0); brush(g, op('0,-4 0,1', 0), 1.4, INK, 0); },
  lip: (g) => { blob(g, '-8.4,0* -4,-4.4 0,-2.4 4,-4.4 8.4,0* 0,5'); brush(g, op('-7,0 0,1 7,0', 0), 1.2, INK, 0.3); },
  messy: (g) => { for (const [x, y, r] of [[-4, -3, 3], [4, -4, 2], [2, 4, 3.4], [-5, 4, 1.6], [6, 1, 1.2]]) solid(g, polar(x, y, 5, () => r), MINT); },
  arm: (g) => { solid(g, ell(2.6, -2.6, 4.8), MINT); brush(g, op('0,-5 3,-2 5,1', 0), 1, INK, 0); line(g, '-8,8 -2,3'); line(g, '-6,1 -3,-1', 1.2); },
  bigmouth: (g) => { solid(g, ell(0, 0, 8, 7), MINT); solid(g, ell(0, 1, 5.6, 4.6), INK); for (const x of [-2.4, 2.4]) blob(g, `${x - 2},-4* ${x + 2},-4* ${x},0*`); },
  nerve: (g) => { line(g, '-8,1 -4,1 -2,-6 1,6 3,-3 5,1 8,1', 1.8); },
  palate: (g) => { blob(g, '-7,-2.6* -2,-2.6* 3,-7* 3,7* -2,2.6* -7,2.6*'); line(g, '5,-4 7,0 5,4', 1.6); },
  slow: (g) => { solid(g, ell(1, -1, 5.6), MINT); solid(g, ell(1.6, -1, 2.8), INK); line(g, '-8,5.4 6,5.4', 2.4); line(g, '-6,5 -7,-2', 1.6); },
  ptoo: (g) => { for (const r of [7, 3.6]) brush(g, op(`${-r},0 0,${-r} ${r},0 0,${r} ${-r},0`, 0), 1.6, MINT, 0); solid(g, ell(0, 0, 1.6), MINT); },
};

export const HEADS: Picture[] = [
  ...Object.entries(FACES).map(([id, face]): Picture => ({
    id: 'host:' + id, box: 63, states: 1, edge: 'none', draw: (g) => place(0, 1, 0, 1, () => face(g, HOST_INKS[id])),
  })),
  ...HABITS.map((h): Picture => ({
    id: 'habit:' + h.id, box: 14, states: 1, edge: 'none',
    draw(g) { stamp(g, 13.4, MINT); HABIT[h.id]?.(g); },
  })),
];
