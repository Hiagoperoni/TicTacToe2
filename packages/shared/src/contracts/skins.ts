/**
 * Catálogo de skins do tabuleiro (SPEC-012 §2.1, ADR-014).
 * Só identidade: o render (tokens CSS + geometria SVG) vive no frontend.
 */

export const SKIN_IDS = ['classic', 'wood', 'pixel', 'paper'] as const;
export type SkinId = (typeof SKIN_IDS)[number];
export const DEFAULT_SKIN: SkinId = 'classic';

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && (SKIN_IDS as readonly string[]).includes(value);
}
