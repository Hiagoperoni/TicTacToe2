/**
 * Cores de peça × skin (SPEC-013 §3 — padrão obrigatório para toda skin nova).
 *
 * A cor comprada é UMA matiz base; cada skin a traduz no próprio material:
 *   classic → a cor pura · wood → verniz (cor tingindo a madeira escura)
 *   pixel → pixel aceso (cor clareada) · paper → lápis de cor (cor com grafite)
 * O resultado vira `--tint-x/-o` (+ `-soft`), que a skin lê como
 * `--piece-x: var(--tint-x, <cor nativa da skin>)`. `default` ⇒ `initial`,
 * e o fallback da skin assume.
 */

import type { PieceColorId, PieceColors, SkinId } from '@ttt/shared/contracts';

export const PIECE_COLOR_CATALOG: Record<Exclude<PieceColorId, 'default'>, string> = {
  blue: '#2f6fdc',
  red: '#d6402f',
  green: '#2f9e55',
  teal: '#169c9c',
  purple: '#7b4bd1',
  pink: '#e0508f',
  orange: '#e07a1f',
  gold: '#c9a227',
  graphite: '#3c3f46',
};

/** Como cada skin "pinta" uma matiz base no seu material. */
const MATERIAL: Record<SkinId, (hex: string) => string> = {
  classic: (hex) => hex,
  wood: (hex) => `color-mix(in oklab, ${hex} 42%, #2a1608)`,
  pixel: (hex) => `color-mix(in oklab, ${hex} ${hex === PIECE_COLOR_CATALOG.graphite ? 50 : 80}%, #ffffff)`,
  paper: (hex) => `color-mix(in oklab, ${hex} 70%, #3c3f46)`,
};

/** Cor final da peça nesta skin, ou `null` para a cor nativa da skin. */
export function pieceTint(skin: SkinId, id: PieceColorId): string | null {
  return id === 'default' ? null : MATERIAL[skin](PIECE_COLOR_CATALOG[id]);
}

/** Variáveis CSS das duas peças; sempre as 4 chaves (`initial` corta herança do ancestral). */
export function tintVars(skin: SkinId, colors: PieceColors): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const side of ['x', 'o'] as const) {
    const tint = pieceTint(skin, colors[side]);
    vars[`--tint-${side}`] = tint ?? 'initial';
    vars[`--tint-${side}-soft`] = tint === null ? 'initial' : `color-mix(in srgb, ${tint} 16%, transparent)`;
  }
  return vars;
}
