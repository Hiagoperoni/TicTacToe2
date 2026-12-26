/**
 * Cérebro do Ghost Bot (SPEC-008 §2.5): o MCTS da casa com teto de iterações e sem
 * corte por relógio (`timeBudgetMs: 0`). Mesma semente ⇒ mesma jogada.
 */

import { search } from '@ttt/shared/ai/mcts';
import { legalMoves, type GameState, type Move } from '@ttt/shared/domain';
import { GHOST_BOT_CONFIG, GHOST_BOT_ITERATION_CAP, type GhostBotConfig } from './config';

export type BotBrain = (state: GameState, seed: number) => Move;

/** Iterações efetivas: a config nunca passa do teto do plano Free. */
export function effectiveIterations(cfg: Pick<GhostBotConfig, 'iterations'> | { readonly iterations: number }): number {
  return Math.max(1, Math.min(cfg.iterations, GHOST_BOT_ITERATION_CAP));
}

export function createMctsBrain(cfg: GhostBotConfig = GHOST_BOT_CONFIG): BotBrain {
  const iterations = effectiveIterations(cfg);
  return (state, seed) => {
    const result = search(state, {
      iterations,
      timeBudgetMs: 0,
      rollout: cfg.rollout,
      exploration: cfg.exploration,
      temperature: cfg.temperature,
      seed,
      now: () => 0,
    });
    const move = result.move ?? legalMoves(state)[0];
    if (move === undefined) throw new RangeError('bot sem jogada legal');
    return move;
  };
}
