/**
 * `Move` do domínio ⇒ `MovePayload` da rede (SPEC-004 §1.1 · §4.2 item 5).
 */

import type { MovePayload } from '@ttt/shared/contracts';
import type { Move } from '@ttt/shared/domain';

const SIDE = 3;
const MACRO_ROWS = 'ABC';
const MICRO_ROWS = 'abc';

/** Campo reservado `dan`: linha do macro e do micro (`A..C`.`a..c`). */
export function danOf(move: Move): string {
  return `${MACRO_ROWS[Math.floor(move.board / SIDE)]}.${MICRO_ROWS[Math.floor(move.cell / SIDE)]}`;
}

export function toMovePayload(move: Move): MovePayload {
  return {
    cellIndex: move.board * 9 + move.cell,
    macroIndex: move.board,
    microIndex: move.cell,
    dan: danOf(move),
    pieSwap: false,
  };
}
