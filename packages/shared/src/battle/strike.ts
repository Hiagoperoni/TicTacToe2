/** Golpe do chefe O Espelho (SPEC-014 §2.7): qual quadrante seria invertido agora. */

import { BOARD_COUNT, bitCount, isBoardResolved, type GameState } from '../domain';

/** Quadrante aberto com mais peças do jogador (empate: menor índice), ou `null`. */
export function mirrorTarget(game: GameState): number | null {
  let target: number | null = null;
  let most = 0;
  for (let board = 0; board < BOARD_COUNT; board++) {
    if (isBoardResolved(game, board)) continue;
    const pieces = bitCount(game.x[board]!);
    if (pieces > most) {
      most = pieces;
      target = board;
    }
  }
  return target;
}
