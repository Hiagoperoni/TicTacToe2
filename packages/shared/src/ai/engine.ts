/**
 * Motor da IA com memória entre turnos (SPEC-011 I5): guarda a última árvore e a
 * oferece à próxima busca quando o nível pede (`reuseTree`). O worker só transporta
 * mensagens; a regra de quando herdar ou descartar mora aqui, pura e testável.
 */

import type { GameState } from '../domain';
import { DIFFICULTY_PRESETS, optionsFor, type Difficulty } from './difficulty';
import { search, type MctsOptions, type MctsResult } from './mcts';
import type { SearchTree } from './tree';

export interface AiEngine {
  /** Busca no nível pedido, herdando a árvore anterior se o nível permitir. */
  readonly think: (state: GameState, difficulty: Difficulty, seed: number, overrides?: Partial<MctsOptions>) => MctsResult;
  /** Esquece a árvore (partida nova não precisa: posição fora dela já é descartada). */
  readonly reset: () => void;
}

export function createAiEngine(): AiEngine {
  let memory: { readonly difficulty: Difficulty; readonly tree: SearchTree } | null = null;
  return {
    think(state, difficulty, seed, overrides = {}) {
      const reuse = DIFFICULTY_PRESETS[difficulty].reuseTree;
      const previous = reuse && memory?.difficulty === difficulty ? memory.tree : null;
      const result = search(state, { ...optionsFor(difficulty, seed), ...overrides }, previous);
      memory = reuse ? { difficulty, tree: result.tree } : null;
      return result;
    },
    reset() {
      memory = null;
    },
  };
}
