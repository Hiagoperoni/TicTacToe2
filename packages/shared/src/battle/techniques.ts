/**
 * Técnicas (SPEC-014 §2.4): transformações puras do tabuleiro. Devolvem `null` quando
 * o alvo é ilegal ou nada mudaria. Não gastam o turno: `player` e `moveCount` ficam.
 */

import type { TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, CELL_BITS, hasLine, isBoardResolved, isFull, stateFromBoards, type GameState } from '../domain';

/** Destino de cada célula no giro de 90° horário: (r, c) → (c, 2 − r). */
const CLOCKWISE: readonly number[] = Array.from({ length: CELL_BITS }, (_, cell) => (cell % 3) * 3 + 2 - Math.floor(cell / 3));

const rotateMask = (mask: number): number => CLOCKWISE.reduce((out, to, from) => out | (((mask >> from) & 1) << to), 0);

const isBoard = (n: number): boolean => Number.isInteger(n) && n >= 0 && n < BOARD_COUNT;

export function applyTechnique(game: GameState, use: TechniqueUse): GameState | null {
  const x = Array.from(game.x);
  const o = Array.from(game.o);

  if (use.id === 'swap') {
    const { a, b } = use;
    if (!isBoard(a) || !isBoard(b)) return null;
    [x[a], x[b]] = [x[b]!, x[a]!];
    [o[a], o[b]] = [o[b]!, o[a]!];
  } else {
    const { board } = use;
    if (!isBoard(board) || isBoardResolved(game, board)) return null;
    const mine = x[board]!;
    const theirs = o[board]!;
    x[board] = use.id === 'invert' ? theirs : rotateMask(mine);
    o[board] = use.id === 'invert' ? mine : rotateMask(theirs);
  }
  if (x.every((m, i) => m === game.x[i]) && o.every((m, i) => m === game.o[i])) return null;

  // O destino é a posição: se o conteúdo novo dela já está resolvido, a jogada fica livre.
  const target = game.activeBoard;
  const closed = target !== null && (hasLine(x[target]!) || hasLine(o[target]!) || isFull(x[target]! | o[target]!));
  const next = stateFromBoards({ x, o, activeBoard: closed ? null : target, player: game.player, moveCount: game.moveCount });
  return next.status === 'in_progress' ? next : { ...next, activeBoard: null };
}
