/**
 * Cores de peça (SPEC-013 §2.1): item cosmético comprado POR SÍMBOLO (X e O
 * separados) e aplicado por cima de QUALQUER skin — cada skin traduz a cor no
 * seu material (verniz na madeira, lápis de cor no papel, pixel aceso no fliperama).
 * `default` = a cor nativa da skin. Só identidade aqui; o render vive no frontend.
 */

export const PIECE_COLOR_IDS = [
  'default',
  'blue',
  'red',
  'green',
  'teal',
  'purple',
  'pink',
  'orange',
  'gold',
  'graphite',
] as const;
export type PieceColorId = (typeof PIECE_COLOR_IDS)[number];

export interface PieceColors {
  readonly x: PieceColorId;
  readonly o: PieceColorId;
}

export const DEFAULT_PIECE_COLORS: PieceColors = { x: 'default', o: 'default' };

export function isPieceColorId(value: unknown): value is PieceColorId {
  return typeof value === 'string' && (PIECE_COLOR_IDS as readonly string[]).includes(value);
}

/** Lê um valor salvo qualquer; campo inválido volta para `default`, campo a campo. */
export function parsePieceColors(value: unknown): PieceColors {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  return {
    x: isPieceColorId(raw.x) ? raw.x : 'default',
    o: isPieceColorId(raw.o) ? raw.o : 'default',
  };
}
