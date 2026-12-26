/** The logo: two rows of crooked letters that are also two rows of teeth, and the O is a mouth. */
import { INK, PAPER, PINK, WHITE } from '../art/palette.ts';
import { h, svg } from './dom.ts';

/** letter, advance, turn, lift. Units: 100 = font size */
type Letter = [string, number, number, number];
const TOP: Letter[] = [['M', 71, -7, 5], ['O', 74, 0, 0], ['U', 60, 2, 1], ['T', 58, -3, -3], ['H', 62, 6, 5]];
const LOW: Letter[] = [['F', 53, 5, -3], ['E', 54, -3, 2], ['E', 54, 3, 3], ['L', 52, -5, -2]];
const SHADE = '#14635f';

function letter([ch, adv]: Letter): SVGSVGElement {
  // three pulls of the press: shade out of register, ink outline, paper
  const t = (extra: string): string => `<text x="${adv / 2}" y="66" text-anchor="middle" font-family="Modak" font-size="100" stroke-linejoin="round" ${extra}>${ch}</text>`;
  return svg(`<svg viewBox="-9 -9 ${adv + 18} 92">${t(`transform="translate(4 6)" fill="${INK}" stroke="${INK}" stroke-width="15"`)}${t(`fill="${INK}" stroke="${INK}" stroke-width="14"`)}${t(`transform="translate(1.6 2)" fill="${SHADE}"`)}${t(`fill="${PAPER}"`)}</svg>`);
}

/** The O, wide open. */
const MOUTH = `<svg viewBox="-9 -9 92 92">
<path d="M41 6C64 5 76 19 75 39 74 62 61 73 39 72 16 71 4 58 5 37 6 17 19 7 41 6Z" fill="${INK}" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/>
<path d="M37 0C60-1 72 13 71 33 70 56 57 67 35 66 12 65 0 52 1 31 2 11 15 1 37 0Z" fill="${INK}" stroke="${INK}" stroke-width="14" stroke-linejoin="round"/>
<path d="M37 0C60-1 72 13 71 33 70 56 57 67 35 66 12 65 0 52 1 31 2 11 15 1 37 0Z" fill="${PAPER}"/>
<path d="M36 13C50 12 59 20 58 33 57 48 49 54 35 53 21 52 13 45 14 32 15 20 22 14 36 13Z" fill="${INK}"/>
<path d="M19 21l7-6 1 11-5 1zM28 14l8-1 .5 12-7 1zM38 13l8 2-1 11-7-1zM48 16l7 6-5 6-4-2z" fill="${WHITE}" stroke="${WHITE}" stroke-width="1.5" stroke-linejoin="round"/>
</svg>`;
/** It hangs out over the row below. The only pink thing in the whole menu. */
const TONGUE = `<svg viewBox="0 0 60 92">
<path d="M14 9C15 28 6 44 7 62c1 16 11 24 23 23 13-1 21-10 20-25-1-17-7-32-6-51z" fill="${INK}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
<path d="M14 9C15 28 6 44 7 62c1 16 11 24 23 23 13-1 21-10 20-25-1-17-7-32-6-51z" fill="${PINK.base}"/>
<path d="M41 12c0 16 5 32 4 48-1 12-7 20-15 22 12 2 21-8 20-22-1-17-7-32-6-51z" fill="${PINK.dark}"/>
<path d="M28 14c1 14-2 30-1 46" fill="none" stroke="${PINK.dark}" stroke-width="4" stroke-linecap="round"/>
<path d="M14 50c-2 7-2 12 0 17" fill="none" stroke="${PINK.light}" stroke-width="4.5" stroke-linecap="round"/>
</svg>`;

export function logo(): HTMLElement {
  const row = (cls: string, letters: Letter[]): HTMLElement =>
    h('span', `row ${cls}`, ...letters.map((l, i) => {
      const [ch, adv, turn, lift] = l;
      const box = h('i', 'ltr', ch === 'O' ? svg(MOUTH) : letter(l));
      box.style.cssText = `--w:${adv};--t:${turn}deg;--y:${lift};--d:${(((i * 37) % 11) / 11 - 0.5).toFixed(2)}`;
      if (ch === 'O') box.append(svg(TONGUE, 'lick'));
      return box;
    }));
  const el = h('h1', 'logo', row('top', TOP), row('low', LOW));
  el.setAttribute('aria-label', 'MOUTHFEEL');
  return el;
}

/** What a jaw looks like when it has just got you. Shown on the bill when the teeth did it. */
export const JAW = `<svg viewBox="0 0 100 100">
<g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
<path d="M8 47C6 20 24 8 51 8c27 0 43 13 41 39l-9 5H17z" fill="#4a2b70"/>
<path d="M8 55c-1 25 16 37 42 37 27 0 43-12 42-37l-9-5H17z" fill="#4a2b70"/>
<path d="M15 34l13-6 1 22-12 2zM29 27l14-4 1 27-15 1zM45 23l13 1-1 27-13-1zM59 24l13 4-2 23-13-1zM73 29l12 6-3 17-11-1z" fill="${WHITE}" stroke-width="3.5"/>
<path d="M17 53l12 1 1 20-12-6zM30 53l14 1 1 25-14-4zM45 54l13-1 1 25-13 1zM59 54l12-1 1 20-12 4zM72 54l11-2 1 15-11 5z" fill="${WHITE}" stroke-width="3.5"/>
</g></svg>`;
