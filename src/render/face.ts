/** The man himself: one big plate per host for everything that stays put, plus the parts that move as sprites. */
import type { Job } from './atlas.ts';
import { BASE, brush, cut, dot, fill, INKC, light, oval, rnd, rr, seed, shade, shape, type G, type Poly } from './cut.ts';

export const MAP = { x: -640, y: -520, w: 1280, h: 1060, px: 2048, py: 1696 };

const both = (fn: (s: number) => void): void => {
  fn(-1);
  fn(1);
};

function stubble(g: G, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = rr(0.05, 0.95) * Math.PI, r = rr(1, 1.5);
    const x = Math.cos(a) * 235 * r, y = 110 + Math.sin(a) * 190 * r;
    if (y < 120 || (Math.abs(x) < 120 && y < 275)) continue;
    brush(g, [x, y, x + rr(-2, 2), y + rr(3, 7)], rr(2, 3.4), INKC, 0.2, 0.6, 2);
  }
}

const ear = (g: G, x: number, y: number, rx: number, ry: number): void =>
  cut(g, oval(x, y, rx, ry, 0, 3), BASE, 5, () => {
    fill(g, oval(x, y + 8, rx * 0.55, ry * 0.62, 0, 2), shade(0.7));
    brush(g, [x - rx * 0.2, y - ry * 0.45, x + rx * 0.3, y, x - rx * 0.1, y + ry * 0.4], 7);
  });

export function paintFace(g: G, host: string): void {
  g.setTransform(MAP.px / MAP.w, 0, 0, MAP.py / MAP.h, -MAP.x * (MAP.px / MAP.w), -MAP.y * (MAP.py / MAP.h));
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = BASE;
  g.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  seed(900 + host.length * 31 + host.charCodeAt(0));
  // the sides of the head turn away
  both((s) => {
    fill(g, shape([s * 660, -540, s * 560, -540, s * 505, -200, s * 520, 100, s * 420, 380, s * 250, 560, s * 660, 560], 2, 6), shade(0.55));
    fill(g, oval(s * 318, 70, 92, 74, s * 0.3, 2), light(0.55));
    fill(g, oval(s * 318, 122, 84, 34, s * 0.3, 2), shade(0.22));
    brush(g, [s * 176, -262, s * 232, -150, s * 240, -20, s * 214, 80], 7);
    brush(g, [s * 236, 236, s * 196, 300, s * 130, 340], 5);
  });
  fill(g, oval(0, 318, 150, 38, 0, 3), shade(0.4));
  fill(g, oval(0, 372, 96, 46, 0, 3), light(0.4));
  brush(g, [-52, 330, 0, 342, 52, 330], 6);
  brush(g, [0, 372, -3, 398, 1, 424], 4.5);
  both((s) => brush(g, [s * 90, 452, s * 210, 486, s * 320, 470], 6));

  const earY = -40;
  if (host === 'horse') {
    both((s) => cut(g, shape([s * 250, -330, s * 330, -500, s * 420, -490, s * 390, -320], 2, 6), BASE, 6, () => fill(g, oval(s * 355, -410, 26, 70, s * 0.3), shade(0.7))));
    fill(g, shape([-60, -520, 60, -520, 30, -400, 0, -360, -28, -410], 3, 6), INKC);
    fill(g, oval(0, 360, 170, 100, 0, 3), light(0.35));
    stubble(g, 90);
  } else if (host === 'shark') {
    both((s) => {
      for (let i = 0; i < 4; i++) brush(g, [s * (290 + i * 45), -60 + i * 8, s * (272 + i * 45), 40 + i * 8, s * (292 + i * 45), 140 + i * 6], 11);
    });
    fill(g, shape([-430, 560, -300, 300, 0, 450, 300, 300, 430, 560], 3, 6), light(0.8));
    fill(g, shape([-70, -380, 10, -520, 80, -376], 2, 5), shade(0.7));
  } else if (host === 'snail') {
    both((s) => {
      brush(g, [s * 260, -250, s * 310, -380, s * 372, -440], 30);
      for (let i = 1; i < 5; i++) brush(g, [s * (330 + i * 8), 40 - i * 4, s * (330 + i * 46), 40 - i * 40, s * (300 + i * 8), 40 - i * 40, s * (322 + i * 10), 46 + i * 20, s * (340 + i * 46), 60 + i * 4], 9);
    });
    for (let i = 0; i < 60; i++) dot(g, rr(-500, 500), rr(150, 480), rr(3, 8), light(0.7));
  } else if (host === 'hen') {
    both((s) => {
      for (let i = 0; i < 46; i++) {
        const x = s * rr(230, 560), y = rr(-420, 440);
        brush(g, [x - s * 18, y - 14, x, y + 6, x + s * 18, y - 14], 5);
      }
    });
    for (let i = 0; i < 3; i++) fill(g, oval((i - 1) * 46, -430 - (i === 1 ? 26 : 0), 30, 58, (i - 1) * 0.35, 3), shade(0.9));
    both((s) => cut(g, oval(s * 34, 388, 30, 62, s * 0.2, 2), shade(0.8), 5));
  } else {
    const big = host === 'count' ? 1.15 : host === 'baby' ? 0.8 : 1;
    both((s) => {
      if (host === 'count') cut(g, shape([s * 430, -20, s * 520, -200, s * 532, 10, s * 470, 80], 2, 5), BASE, 6, () => fill(g, oval(s * 488, -20, 16, 66, s * 0.2), shade(0.7)));
      else ear(g, s * 472, earY, 52 * big, 82 * big);
    });
    if (host === 'dennis') {
      stubble(g, 330);
      // three hairs and a mole
      brush(g, [-30, -395, -50, -470, -18, -505], 5);
      brush(g, [4, -398, 0, -465, 34, -495], 5);
      brush(g, [38, -392, 52, -446, 80, -458], 4);
      dot(g, 256, 140, 11, INKC);
      brush(g, [258, 134, 276, 118], 2.5);
      both((s) => brush(g, [s * 396, -30, s * 420, 60, s * 396, 130], 9, INKC, 0.2, 0.5));
    } else if (host === 'nan') {
      for (let i = 0; i < 9; i++) {
        const x = -360 + i * 90;
        cut(g, oval(x, -452 + Math.abs(i - 4) * 9, 52, 40, 0, 3), light(0.75), 5, () => brush(g, [x - 26, -450, x, -470, x + 26, -450, x + 4, -436], 6));
      }
      both((s) => {
        for (let i = 0; i < 4; i++) brush(g, [s * (205 + i * 9), 170 + i * 30, s * (265 + i * 9), 162 + i * 38, s * (320 + i * 6), 176 + i * 40], 3.6);
        dot(g, s * 472, 36, 19, light(1));
        fill(g, oval(s * 330, 60, 58, 42), shade(0.45));
      });
    } else if (host === 'baby') {
      brush(g, [-20, -385, -34, -468, 24, -496, 46, -454, 14, -434, 2, -456], 11);
      both((s) => fill(g, oval(s * 312, 64, 68, 54, 0, 2), shade(0.5)));
      cut(g, shape([-190, 408, 0, 380, 190, 408, 150, 560, -150, 560], 2, 6), light(0.9), 6, () => {
        for (let i = -3; i < 4; i++) dot(g, i * 46, 446 + (i & 1) * 34, 10, shade(0.6));
      });
    } else if (host === 'count') {
      fill(g, shape([-560, -540, 560, -540, 500, -360, 300, -430, 90, -420, 0, -355, -90, -420, -300, -430, -500, -360], 2, 6), INKC);
      both((s) => cut(g, shape([s * 140, 560, s * 330, 250, s * 520, 180, s * 470, 560], 2, 6), shade(0.9), 6));
    } else if (host === 'dentist') {
      cut(g, oval(0, -452, 62, 52, 0, 2), light(1), 7, () => dot(g, 0, -452, 18, INKC));
      both((s) => {
        brush(g, [s * 56, -462, s * 250, -440, s * 500, -330], 16);
        brush(g, [s * 236, 336, s * 380, 180, s * 455, 20], 7);
      });
      cut(g, shape([-240, 340, 0, 318, 240, 340, 190, 470, 0, 505, -190, 470], 2, 6), light(0.85), 6, () => {
        for (let i = 0; i < 3; i++) brush(g, [-200, 372 + i * 34, 0, 362 + i * 34, 200, 372 + i * 34], 4);
      });
    }
  }
  for (let i = 0; i < 90; i++) dot(g, rr(-560, 560), rr(-430, 470), rnd() * 2.2 + 1, shade(0.6));
}

const job = (name: string, w: number, y0: number, y1: number, draw: (g: G) => void): Job => ({ name, x0: -w, y0, x1: w, y1, d: 2, draw });

/** half a handlebar, mirrored */
function handlebar(g: G, k: number, curl: number): void {
  const p: Poly = [0, -20, 34, -30, 80, -20, 122, 4, 160, 2 - curl, 178, -22 - curl, 166, 18, 134, 36, 96, 24, 56, 12, 22, 16, 0, 8];
  both((s) => {
    const q = p.map((v, i) => (i & 1 ? v * k : v * s * k));
    cut(g, shape(q, 1.4, 4), shade(0.1), 4.5, () => {
      fill(g, oval(s * 60 * k, 16 * k, 110 * k, 14 * k), INKC);
      for (let i = 0; i < 9; i++) brush(g, [s * (8 + i * 15) * k, -16 * k, s * (26 + i * 15) * k, 2 * k, s * (34 + i * 15) * k, 24 * k], 4.5 * k);
    });
  });
}

export function faceJobs(): Job[] {
  const j: Job[] = [];
  const add = (name: string, w: number, y0: number, y1: number, draw: (g: G) => void): void => {
    j.push(job(name, w, y0, y1, draw));
  };
  const nose = (g: G, rx: number, ry: number): void => {
    seed(400);
    cut(g, shape([-rx * 0.35, -ry, rx * 0.35, -ry, rx * 0.5, -ry * 0.1, rx, ry * 0.45, rx * 0.55, ry, 0, ry * 0.78, -rx * 0.55, ry, -rx, ry * 0.45, -rx * 0.5, -ry * 0.1], 1, 4), BASE, 4, () => {
      fill(g, oval(rx * 0.55, ry * 0.5, rx * 0.5, ry * 0.45), shade(0.6));
      fill(g, oval(-rx * 0.2, ry * 0.15, rx * 0.28, ry * 0.3), light(0.8));
      both((s) => fill(g, oval(s * rx * 0.45, ry * 0.75, rx * 0.2, ry * 0.13, s * -0.3), INKC));
    });
  };
  add('nose', 62, -52, 50, (g) => nose(g, 48, 40));
  add('nose_small', 40, -34, 32, (g) => nose(g, 28, 24));
  add('nose_count', 40, -60, 50, (g) => nose(g, 28, 46));
  add('nose_horse', 100, -60, 56, (g) => {
    seed(401);
    cut(g, oval(0, 0, 86, 46, 0, 2), light(0.25), 4, () => both((s) => fill(g, oval(s * 46, 6, 15, 23, s * 0.5), INKC)));
  });
  add('nose_hen', 60, -52, 56, (g) => {
    seed(402);
    cut(g, shape([-48, -34, 0, -46, 48, -34, 20, 12, 0, 48, -20, 12], 1, 3), light(0.9), 4, () => {
      brush(g, [-42, -10, 0, 8, 42, -10], 5);
      both((s) => dot(g, s * 15, -24, 5, INKC));
    });
  });
  add('mus_dennis', 188, -60, 46, (g) => {
    seed(410);
    handlebar(g, 1, 8);
  });
  add('mus_count', 188, -60, 46, (g) => {
    seed(411);
    both((s) => brush(g, [s * 6, -4, s * 60, -10, s * 126, 14, s * 168, -34], 17, INKC, 0.2, 0.9));
  });
  add('mus_nan', 110, -24, 24, (g) => {
    seed(412);
    for (let i = -8; i <= 8; i++) if (i) brush(g, [i * 11, -6 + rr(-3, 3), i * 12.5, 10 + rr(-3, 3)], 2.6);
  });
  add('lens', 58, -52, 48, (g) => {
    seed(413);
    brush(g, [-44, -6, -20, -42, 30, -40, 46, -4, 26, 38, -28, 36, -44, -6], 8, INKC, 0.05, 0.05);
    brush(g, [-44, -8, -56, -16], 8);
    brush(g, [44, -10, 56, -22], 8);
  });
  add('brow_big', 50, -20, 18, (g) => {
    seed(414);
    cut(g, shape([-42, 6, -20, -10, 10, -13, 42, -4, 40, 5, 8, 0, -20, 4, -38, 14], 1.6, 3), shade(0.9), 4, () => fill(g, oval(0, 4, 50, 8), INKC));
  });
  add('socketeye', 48, -44, 52, (g) => {
    seed(415);
    cut(g, oval(0, 2, 38, 35, 0, 1.5), shade(0.55), 0);
    brush(g, [-32, 28, 0, 43, 32, 28], 4.5);
    brush(g, [-20, 42, 0, 50, 20, 43], 3);
  });
  return j;
}
