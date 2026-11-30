/**
 * Resultado tipado para entradas externas (SPEC-009 §2.1): PGN, FEN e links chegam
 * de fora, então nunca lançam — devolvem `{ ok: false, error }` com código estável.
 */

export type NotationErrorCode =
  | 'BAD_FORMAT'
  | 'BAD_GRID'
  | 'BAD_TARGET'
  | 'BAD_SIDE'
  | 'BAD_PIE'
  | 'BAD_PLY'
  | 'INCONSISTENT'
  | 'ILLEGAL_MOVE'
  | 'PIE_UNSUPPORTED'
  | 'RESULT_MISMATCH'
  | 'TOO_LONG';

export interface NotationError {
  readonly code: NotationErrorCode;
  readonly detail: string;
}

export type Parsed<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: NotationError };

export const ok = <T>(value: T): Parsed<T> => ({ ok: true, value });

export const fail = <T>(code: NotationErrorCode, detail: string): Parsed<T> => ({ ok: false, error: { code, detail } });
