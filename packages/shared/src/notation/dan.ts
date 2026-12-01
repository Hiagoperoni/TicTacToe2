/**
 * Notação Algébrica Dual completa `Cn.cn` (SPEC-009 R9.1 · ADR-011 §1): coluna em
 * letra, linha em número; macro maiúsculo, micro minúsculo; `A1` = canto superior
 * esquerdo; índices em ordem de linhas (`3·linha + coluna`).
 */

import type { Move } from '../domain';

const SIDE = 3;
const MACRO_COLS = 'ABC';
const MICRO_COLS = 'abc';
const BOARD_NAME = /^([A-C])([1-3])$/;
const DAN = /^([A-C])([1-3])\.([a-c])([1-3])$/;

const name = (cols: string, index: number): string => `${cols[index % SIDE]}${Math.floor(index / SIDE) + 1}`;
const indexOf = (cols: string, col: string, row: string): number => (Number(row) - 1) * SIDE + cols.indexOf(col);

/** Quadrante ⇒ `A1..C3`. */
export const boardName = (board: number): string => name(MACRO_COLS, board);

/** `A1..C3` ⇒ quadrante; `null` se inválido. */
export function parseBoardName(text: string): number | null {
  const m = BOARD_NAME.exec(text);
  return m === null ? null : indexOf(MACRO_COLS, m[1] as string, m[2] as string);
}

/** `{board:4, cell:4}` ⇒ `'B2.b2'`. */
export const toDan = (move: Move): string => `${name(MACRO_COLS, move.board)}.${name(MICRO_COLS, move.cell)}`;

/** Inverso de `toDan`; `null` se o texto não for uma casa válida. */
export function parseDan(text: string): Move | null {
  const m = DAN.exec(text);
  if (m === null) return null;
  return { board: indexOf(MACRO_COLS, m[1] as string, m[2] as string), cell: indexOf(MICRO_COLS, m[3] as string, m[4] as string) };
}
