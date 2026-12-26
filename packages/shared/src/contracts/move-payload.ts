/**
 * `Move` do domínio ⇒ `MovePayload` da rede (SPEC-004 §1.1). Em `shared` desde a
 * SPEC-008: o servidor também monta payloads (jogada do Ghost Bot).
 */

import type { Move } from '../domain';
import type { MovePayload } from './server-protocol';

const SIDE = 3;
const MACRO_ROWS = 'ABC';
const MICRO_ROWS = 'abc';

/** Campo reservado `dan`: linha do macro e do micro (`A..C`.`a..c`). */
export function danOf(move: Move): string {
  return `${MACRO_ROWS[Math.floor(move.board / SIDE)]}.${MICRO_ROWS[Math.floor(move.cell / SIDE)]}`;
}

export function toMovePayload(move: Move): MovePayload {
  return { cellIndex: move.board * 9 + move.cell, macroIndex: move.board, microIndex: move.cell, dan: danOf(move), pieSwap: false };
}
