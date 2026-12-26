/** Which inks are on the press right now, and the wave that carries new ones across the face. */
import { FLAVOUR_INKS, GOLD, HOST_INKS, INK, PAPER, PINK, WHITE, type Inks, DOOMED } from '../art/palette.ts';
import { FLAVOUR_IDS } from '../sim/rules.ts';
import type { FlavourId } from '../sim/foods.ts';
import { Z, ZONES } from './shaders.ts';

export type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const pack = (c: Rgb, a = 1): number =>
  ((Math.round(a * 255) << 24) | (Math.round(c[2] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[0] * 255)) >>> 0;
export const lum = (c: Rgb): number => 0.2126 * c[0] ** 2.2 + 0.7152 * c[1] ** 2.2 + 0.0722 * c[2] ** 2.2;

export const C_INK = rgb(INK);
export const C_DOOMED = rgb(DOOMED);
export const C_PAPER = rgb(PAPER);
export const C_WHITE = rgb(WHITE);
export const C_GOLD = rgb(GOLD);
export const P_INK = pack(C_INK);

interface Set5 {
  skin: Rgb; shade: Rgb; light: Rgb; mouth: Rgb; gum: Rgb;
}
const five = (i: Inks): Set5 => ({ skin: rgb(i.skin), shade: rgb(i.shade), light: rgb(i.light), mouth: rgb(i.mouth), gum: rgb(i.gum) });
const HOST5: Record<string, Set5> = {};
for (const k in HOST_INKS) HOST5[k] = five(HOST_INKS[k]);
const FLAV5 = {} as Record<FlavourId, Set5>;
for (const f of FLAVOUR_IDS) FLAV5[f] = five(FLAVOUR_INKS[f]);
/** colour of a flavour for sprites (drops, stamps) */
export const flavourSkin = (f: string): Rgb => (FLAV5[f as FlavourId] ?? HOST5.dennis).skin;
export const FLAV_TINT: Record<string, number> = {};
export const FLAV_DARK: Record<string, number> = {};
for (const f of FLAVOUR_IDS) {
  FLAV_TINT[f] = pack(FLAV5[f].skin);
  FLAV_DARK[f] = pack(FLAV5[f].shade);
}

/** 0 normal, 1 calm valley, 2 dead, 3 soot, 4 fridge, 5 frozen */
export type Wash = 0 | 1 | 2 | 3 | 4 | 5;

const N = ZONES * 9;

export class Press {
  /** both ink sets, old then new, as the shader wants them */
  readonly pal = new Float32Array(ZONES * 18);
  /** 0..1 progress of the wave, or -1 when nothing floods */
  wave = -1;
  dur = 0.6;
  private want: Set5 = HOST5.dennis;
  private key = -1;
  private due = false;
  private since = 9;
  private hostId = 'dennis';
  private newest = -1;
  private oldest = -1;
  private wash: Wash = 0;

  setHost(id: string): void {
    this.hostId = id in HOST5 ? id : 'dennis';
  }
  /** newest and older flavour as indices into FLAVOUR_IDS, or -1 */
  set(newest: number, oldest: number, wash: Wash): void {
    const key = (newest + 1) * 10000 + (oldest + 1) * 100 + wash;
    if (key === this.key) return;
    this.key = key;
    this.newest = newest;
    this.oldest = oldest;
    this.wash = wash;
    this.due = true;
  }
  /** no wave, just be there */
  snap(): void {
    this.compose();
    this.write(0);
    this.write(N);
    this.wave = -1;
    this.due = false;
    this.since = 9;
  }
  frame(dt: number, slow: boolean): void {
    this.since += dt;
    if (this.wave >= 0) {
      this.wave += dt / this.dur;
      if (this.wave >= 1) {
        this.wave = -1;
        this.pal.copyWithin(0, N, N * 2);
      }
    }
    // a change of colour over the whole face counts as half a flash everywhere at once, so it may not happen often
    if (this.due && this.wave < 0 && this.since > (slow ? 1.7 : 1.15)) {
      this.due = false;
      this.since = 0;
      this.dur = slow ? 1.15 : 0.62;
      this.compose();
      this.write(N);
      this.wave = 0;
    }
  }
  skin(): Rgb {
    return this.want.skin;
  }

  private compose(): void {
    const h = HOST5[this.hostId];
    const a = this.newest >= 0 ? FLAV5[FLAVOUR_IDS[this.newest]] : h;
    // flavours repaint his face, never the floor you play on: whatever happens, the arena keeps one colour
    let w: Set5 = { skin: a.skin, shade: a.shade, light: a.light, mouth: h.mouth, gum: h.gum };
    const m = (x: Set5, t: number, to: Rgb): Set5 => ({
      skin: mix(x.skin, to, t), shade: mix(x.shade, to, t), light: mix(x.light, to, t), mouth: mix(x.mouth, to, t * 0.5), gum: mix(x.gum, to, t),
    });
    if (this.wash === 1) {
      w = {
        skin: mix(w.skin, mix(w.light, C_PAPER, 0.35), 0.62), shade: mix(w.shade, w.light, 0.55), light: mix(w.light, C_PAPER, 0.5),
        mouth: mix(w.mouth, w.gum, 0.55), gum: mix(w.gum, w.light, 0.3),
      };
    } else if (this.wash === 2) w = { skin: mix(w.shade, C_INK, 0.42), shade: mix(w.shade, C_INK, 0.78), light: mix(w.skin, C_INK, 0.22), mouth: mix(w.mouth, C_INK, 0.6), gum: mix(w.gum, C_INK, 0.4) };
    else if (this.wash === 3) w = { ...m(w, 0.72, C_INK), mouth: w.mouth, gum: w.gum, light: mix(w.shade, C_INK, 0.2) };
    else if (this.wash === 4) w = m(w, 0.6, C_INK);
    else if (this.wash === 5) w = { ...m(w, 0.55, FLAV5.cold.light), mouth: FLAV5.cold.mouth, gum: FLAV5.cold.gum };
    this.want = w;
  }
  private write(at: number): void {
    const { skin, shade, light, mouth, gum } = this.want;
    const put = (z: number, b: Rgb, s: Rgb, l: Rgb): void => {
      const o = at + z * 9;
      this.pal.set(b, o);
      this.pal.set(s, o + 3);
      this.pal.set(l, o + 6);
    };
    put(Z.skin, skin, shade, light);
    put(Z.lip, mix(shade, gum, 0.35), mix(gum, C_INK, 0.25), light);
    put(Z.gum, gum, mix(mouth, C_INK, 0.15), mix(gum, light, 0.55));
    put(Z.mouth, mouth, mix(mouth, C_INK, 0.7), gum);
    put(Z.tooth, C_WHITE, mix(C_WHITE, gum, 0.42), C_WHITE);
    put(Z.alarm, C_DOOMED, mix(C_DOOMED, gum, 0.42), C_DOOMED);
    put(Z.gold, C_GOLD, mix(C_GOLD, C_INK, 0.42), mix(C_GOLD, C_PAPER, 0.7));
    put(Z.tongue, rgb(PINK.base), rgb(PINK.dark), rgb(PINK.light));
    put(Z.hair, mix(C_INK, shade, 0.12), mix(C_INK, shade, 0.55), mix(C_INK, skin, 0.6));
    put(Z.eye, mix(light, C_PAPER, 0.5), mix(light, shade, 0.45), C_PAPER);
    put(Z.paper, C_PAPER, mix(C_PAPER, skin, 0.8), mix(C_PAPER, light, 0.45));
    put(Z.tint, C_PAPER, C_INK, C_PAPER);
  }
}
