/**
 * Navegação por setas no grid 9x9 (a11y SPEC-003): move o foco entre células
 * vizinhas na malha visual 9×9 (o Tab entra e sai do tabuleiro). Só apresentação —
 * nenhuma regra de jogo aqui.
 */

import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { isLegalMove, type GameState, type Move } from '@ttt/shared/domain';

const DELTA_BY_KEY: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
};

/** Converte (quadrante, célula) em coordenada visual (linha, coluna) em 0..8. */
function toVisualCell(board: number, cell: number): readonly [number, number] {
  return [Math.floor(board / 3) * 3 + Math.floor(cell / 3), (board % 3) * 3 + (cell % 3)];
}

/** Converte (linha, coluna) visuais de volta em (quadrante, célula). */
function toBoardCell(row: number, col: number): readonly [number, number] {
  return [Math.floor(row / 3) * 3 + Math.floor(col / 3), (row % 3) * 3 + (col % 3)];
}

/**
 * Manipulador de `keydown` para o container do grid: setas levam o foco à
 * célula vizinha; retorna `true` quando a tecla foi consumida.
 */
export function handleGridKeyDown(event: ReactKeyboardEvent<HTMLElement>): boolean {
  const delta = DELTA_BY_KEY[event.key];
  if (delta === undefined) return false;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  const board = active.dataset['board'];
  const cell = active.dataset['cell'];
  if (board === undefined || cell === undefined) return false;

  const [row, col] = toVisualCell(Number(board), Number(cell));
  const nextRow = row + delta[0];
  const nextCol = col + delta[1];
  if (nextRow < 0 || nextRow > 8 || nextCol < 0 || nextCol > 8) return true;

  const [nextBoard, nextCell] = toBoardCell(nextRow, nextCol);
  // Só neste tabuleiro: pode haver outro atrás de uma camada.
  event.currentTarget.querySelector<HTMLElement>(`[data-board="${nextBoard}"][data-cell="${nextCell}"]`)?.focus();
  return true;
}

/** Célula que recebe o Tab: a última usada ou a primeira em que dá para jogar. */
export function tabStopOf(state: GameState, cursor: Move | null, onlyBoard: number | null): Move {
  if (cursor !== null && (onlyBoard === null || cursor.board === onlyBoard)) return cursor;
  for (let i = 0; i < 81; i += 1) {
    const move = { board: Math.floor(i / 9), cell: i % 9 };
    if ((onlyBoard === null || move.board === onlyBoard) && isLegalMove(state, move)) return move;
  }
  return { board: onlyBoard ?? 0, cell: 0 };
}
