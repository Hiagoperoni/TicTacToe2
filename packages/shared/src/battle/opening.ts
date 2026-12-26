/**
 * Abertura em disputa (SPEC-014 §2.6): todo tabuleiro começa com peças dos dois lados
 * em cada quadrante, para a luta não gastar metade dos lances antes do 1º fechamento.
 */

import { createRng } from '../ai/rng';
import { BOARD_COUNT, CELL_BITS, stateFromBoards, type GameState } from '../domain';

/** Separa as sementes dos tabuleiros de uma mesma luta. */
const BOARD_STRIDE = 7_919;
/** Com 3 peças no quadrante já poderia nascer uma trinca pronta. */
const MAX_PIECES = 2;

export function openingState(seed: number, boardNumber: number, pieces: number, headStart = 0): GameState {
  if (!Number.isInteger(pieces) || pieces < 0 || pieces + (headStart > 0 ? 1 : 0) > MAX_PIECES) throw new RangeError(`abertura aceita de 0 a ${MAX_PIECES} peças por lado`);
  const rng = createRng(seed + boardNumber * BOARD_STRIDE);
  // Quadrantes com uma peça a mais do jogador. Sem vantagem, o sorteio é o de sempre.
  const all = Array.from({ length: BOARD_COUNT }, (_, board) => board);
  const ahead = Array.from({ length: headStart }, () => all.splice(rng.nextInt(all.length), 1)[0]!);
  const x: number[] = [];
  const o: number[] = [];
  for (let board = 0; board < BOARD_COUNT; board++) {
    const free = Array.from({ length: CELL_BITS }, (_, cell) => cell);
    const draw = (length: number): number => Array.from({ length }, () => 1 << free.splice(rng.nextInt(free.length), 1)[0]!).reduce((m, bit) => m | bit, 0);
    x.push(draw(pieces + (ahead.includes(board) ? 1 : 0)));
    o.push(draw(pieces));
  }
  return stateFromBoards({ x, o, player: 1 });
}
