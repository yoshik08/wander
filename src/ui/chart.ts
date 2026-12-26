/** Other people's mouths, as a dentist would draw them: the real teeth of the real ring. */
import { HOST_INKS, INK, WHITE } from '../art/palette.ts';
import { buildRing } from '../sim/ring.ts';
import { hostById } from '../sim/rules.ts';
import { svg } from './dom.ts';

const RING = buildRing();
const FACE = 'M-6-236C96-240 178-168 180-62 182 6 180 92 158 150 132 206 74 226 2 226-74 226-134 204-158 150-184 90-184 0-180-62-176-170-98-234-6-236Z';

export function chart(id: string | null): SVGSVGElement {
  const inks = id ? HOST_INKS[id] ?? HOST_INKS.dennis : null;
  const gone = id ? hostById(id).gone : [];
  const teeth = RING.map((t, i) => {
    if (!id) return '';
    const a = (Math.atan2(t.ny, t.nx) * 180) / Math.PI;
    const w = t.w - 2.5;
    const out = gone.includes(i);
    return `<path transform="translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${a.toFixed(1)})" d="M-17 ${-w}L16 ${-w + 2} 19 0 16 ${w - 1}-18 ${w}Z" ${out ? `fill="none" stroke="${inks!.gum}" stroke-width="5"` : `fill="${WHITE}" stroke="${INK}" stroke-width="4"`} stroke-linejoin="round"/>`;
  }).join('');
  const inner = 'M0-170C60-172 98-120 100-48L98 120C70 160-70 160-98 120L-100-48C-98-120-60-172 0-170Z';
  return svg(`<svg viewBox="-192 -246 384 482"><path d="${FACE}" fill="${inks?.skin ?? INK}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>${
    inks ? `<path d="${inner}" transform="scale(1.5 1.22) translate(0 4)" fill="${inks.mouth}"/>${teeth}` : ''
  }</svg>`, 'chart');
}
