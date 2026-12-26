/** House inks. Three of them are reserved and never change: PINK is you, WHITE bites, GOLD is dinner. */
import type { FlavourId } from '../sim/foods.ts';

export const PINK = { base: '#ff3f7d', light: '#ff8fb0', dark: '#c21f59', deep: '#8a123f' };
export const WHITE = '#fff6df';
export const GOLD = '#ffc21f';
/** the bite warning, and nothing else. Just short of a saturated red on purpose: those may not flash */
export const ALARM = '#d3ff3f'; // the one danger colour: spikes and doomed teeth share it
/** a tooth about to shut: as bright as an ordinary tooth (0.87 against 0.92), so the change of colour is loud but is no flash */
export const DOOMED = '#d8ff4a';
export const INK = '#1d1330';
export const PAPER = '#f3e3c3';
/** neutral type colour for things that are neither you, danger nor dinner */
export const MINT = '#c4f2dc';

export interface Inks {
  skin: string;
  shade: string;
  light: string;
  /** the floor of the mouth */
  mouth: string;
  gum: string;
}

export const HOST_INKS: Record<string, Inks> = {
  dennis: { skin: '#1f8a7d', shade: '#14635f', light: '#58b9a2', mouth: '#26153f', gum: '#4a2b70' },
  nan: { skin: '#8877b5', shade: '#5c4d8c', light: '#b7a8da', mouth: '#1f1a3d', gum: '#3f3a75' },
  baby: { skin: '#62abd4', shade: '#3a7dab', light: '#a5d8ee', mouth: '#1b2552', gum: '#34458a' },
  shark: { skin: '#56748f', shade: '#364f68', light: '#8fb0c6', mouth: '#0f1f33', gum: '#254761' },
  count: { skin: '#93a68c', shade: '#5f7560', light: '#c0cfb2', mouth: '#1a1226', gum: '#46305a' },
  horse: { skin: '#875a3d', shade: '#5b3826', light: '#b98a63', mouth: '#241428', gum: '#4c2f4f' },
  dentist: { skin: '#2f5596', shade: '#1d3768', light: '#6f97d0', mouth: '#0f2b33', gum: '#1f5560' },
  hen: { skin: '#a3522c', shade: '#6f321a', light: '#d08550', mouth: '#2b1436', gum: '#54306b' },
  snail: { skin: '#6f8a3a', shade: '#495f22', light: '#a3bd62', mouth: '#1d2a1c', gum: '#3c5534' },
};
export const FLAVOUR_INKS: Record<FlavourId, Inks> = {
  hot: { skin: '#b8481f', shade: '#7c2a13', light: '#e2803c', mouth: '#36101a', gum: '#672319' },
  sour: { skin: '#3f7d4c', shade: '#265536', light: '#79b57c', mouth: '#1c3322', gum: '#33593b' }, // pickle, not lemon: lime means that a tooth is about to shut
  cold: { skin: '#9fd0e8', shade: '#639fc4', light: '#d6eff9', mouth: '#1b3c63', gum: '#2f6390' },
  fizz: { skin: '#3f6ddb', shade: '#2747a0', light: '#86a9fb', mouth: '#101c50', gum: '#29408f' },
  sweet: { skin: '#9a63c4', shade: '#693c91', light: '#caa0e6', mouth: '#2c1145', gum: '#55297a' },
  bitter: { skin: '#5c3f2d', shade: '#3a261c', light: '#8d674a', mouth: '#170e0c', gum: '#35231d' },
  funk: { skin: '#7f9a99', shade: '#4b6a78', light: '#b5c9c0', mouth: '#1f2f3c', gum: '#3b5566' },
  mint: { skin: '#6fd3b0', shade: '#38a083', light: '#bff5de', mouth: '#0d4742', gum: '#1d7568' },
  booze: { skin: '#5d2f63', shade: '#3d1b45', light: '#8b5792', mouth: '#1d0d28', gum: '#41204d' },
  garlic: { skin: '#9a967c', shade: '#6a674f', light: '#c6c2a4', mouth: '#2a2a22', gum: '#4d4c3c' },
  metal: { skin: '#7b8794', shade: '#4c5763', light: '#b4c0cc', mouth: '#14181f', gum: '#333c47' },
  numb: { skin: '#86868f', shade: '#5b5b65', light: '#b0b0b9', mouth: '#292931', gum: '#43434d' },
  gum: { skin: '#3fb5c4', shade: '#217a88', light: '#93e9ee', mouth: '#0f3647', gum: '#1f5f74' },
};
