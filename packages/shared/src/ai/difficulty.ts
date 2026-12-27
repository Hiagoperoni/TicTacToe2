/**
 * Presets de dificuldade (SPEC-002 §3).
 * `iterations` é teto; `timeBudgetMs` é o corte por relógio do turno.
 */

import type { MctsOptions } from './mcts';

export type Difficulty = 'iniciante' | 'casual' | 'competitivo' | 'mestre';

export interface DifficultyPreset extends Required<Pick<MctsOptions, 'iterations'>> {
  readonly timeBudgetMs: number;
  readonly exploration: number | 'dynamic';
  readonly rollout: 'light' | 'heuristic';
  readonly temperature: number;
  /**
   * Reaproveita a árvore do turno anterior (SPEC-011 · ADR-013): a posição nova é
   * achada pelo hash de Zobrist. Desligado nos níveis fracos de propósito (base 02 §3).
   */
  readonly reuseTree: boolean;
}

export const DIFFICULTY_PRESETS: Readonly<Record<Difficulty, DifficultyPreset>> = Object.freeze({
  iniciante: {
    iterations: 300,
    timeBudgetMs: 20,
    exploration: 2.0,
    rollout: 'light',
    temperature: 2.0,
    reuseTree: false,
  },
  casual: {
    iterations: 3_000,
    timeBudgetMs: 35,
    exploration: 1.414,
    rollout: 'light',
    temperature: 1.0,
    reuseTree: false,
  },
  competitivo: {
    iterations: 30_000,
    timeBudgetMs: 45,
    exploration: 1.0,
    rollout: 'heuristic',
    temperature: 0.3,
    reuseTree: true,
  },
  mestre: {
    iterations: 120_000,
    // Com o tempo do Difícil, empatava com ele; assim, vence 9 em 10 (SPEC-036 §6).
    timeBudgetMs: 300,
    exploration: 'dynamic',
    rollout: 'heuristic',
    temperature: 0.05,
    reuseTree: true,
  },
});

/** Converte um preset em opções de `search`, preservando a semente. */
export function optionsFor(difficulty: Difficulty, seed: number): MctsOptions {
  const preset = DIFFICULTY_PRESETS[difficulty];
  return {
    iterations: preset.iterations,
    timeBudgetMs: preset.timeBudgetMs,
    exploration: preset.exploration,
    rollout: preset.rollout,
    temperature: preset.temperature,
    seed,
  };
}
