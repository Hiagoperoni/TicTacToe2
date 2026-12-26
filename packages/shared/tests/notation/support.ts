/** Partidas aleatórias semeadas para os testes de propriedade da notação (SPEC-009). */

import { createRng } from '@ttt/shared/ai/rng';
import { applyMove, createInitialState, legalMoveAt, legalMoveCount, type GameState, type Move } from '@ttt/shared/domain';

export interface RandomGame {
  readonly moves: readonly Move[];
  readonly states: readonly GameState[];
}

/** Joga até o fim (ou até `maxPlies`) escolhendo lances legais com PRNG determinístico. */
export function randomGame(seed: number, maxPlies = Number.POSITIVE_INFINITY): RandomGame {
  const rng = createRng(seed);
  let state = createInitialState();
  const moves: Move[] = [];
  const states: GameState[] = [state];
  while (state.status === 'in_progress' && moves.length < maxPlies) {
    const move = legalMoveAt(state, rng.nextInt(legalMoveCount(state)));
    state = applyMove(state, move);
    moves.push(move);
    states.push(state);
  }
  return { moves, states };
}

export const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
