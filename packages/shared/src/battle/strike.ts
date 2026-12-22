/** Alvo do golpe do chefe (SPEC-014 §2.7 · SPEC-015 §2.1): o mesmo para inverter e girar. */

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
