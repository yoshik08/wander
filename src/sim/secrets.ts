/** Public index of hidden things: ids only. Names are filled in by the content plug-ins. Spoilers live in docs/SPOILERS.md. */
export interface SecretDef {
  id: string;
  /** shown once found */
  name: string;
  /** shown once found */
  line: string;
  /** rough rarity 1 (early) .. 4 (weeks) */
  tier: 1 | 2 | 3 | 4;
  group: 'secret' | 'recipe' | 'pairing';
}
export const SECRETS: SecretDef[] = [];
export function registerSecret(d: SecretDef): void {
  if (!SECRETS.some((s) => s.id === d.id)) SECRETS.push(d);
}
