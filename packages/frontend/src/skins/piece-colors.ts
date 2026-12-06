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

export const PIECE_COLOR_CATALOG: Record<Exclude<PieceColorId, 'default'>, { readonly name: string; readonly hex: string }> = {
  blue: { name: 'Azul', hex: '#2f6fdc' },
  red: { name: 'Vermelho', hex: '#d6402f' },
  green: { name: 'Verde', hex: '#2f9e55' },
  teal: { name: 'Turquesa', hex: '#169c9c' },
  purple: { name: 'Roxo', hex: '#7b4bd1' },
  pink: { name: 'Rosa', hex: '#e0508f' },
  orange: { name: 'Laranja', hex: '#e07a1f' },
  gold: { name: 'Dourado', hex: '#c9a227' },
  graphite: { name: 'Grafite', hex: '#3c3f46' },
};

/** Como cada skin "pinta" uma matiz base no seu material. */
const MATERIAL: Record<SkinId, (hex: string) => string> = {
  classic: (hex) => hex,
  wood: (hex) => `color-mix(in oklab, ${hex} 58%, #4a2a14)`,
  pixel: (hex) => `color-mix(in oklab, ${hex} 80%, #ffffff)`,
  paper: (hex) => `color-mix(in oklab, ${hex} 80%, #3c3f46)`,
};

export function pieceColorName(id: PieceColorId): string {
  return id === 'default' ? 'Padrão da skin' : PIECE_COLOR_CATALOG[id].name;
}

/** Cor final da peça nesta skin, ou `null` para a cor nativa da skin. */
export function pieceTint(skin: SkinId, id: PieceColorId): string | null {
  return id === 'default' ? null : MATERIAL[skin](PIECE_COLOR_CATALOG[id].hex);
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
