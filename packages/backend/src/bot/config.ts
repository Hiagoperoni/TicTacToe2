/**
 * Configuração do Ghost Bot (SPEC-008 §4.2 · ADR-010 §3). Todos os números são dados.
 * Orçamento por iterações, nunca por tempo: no runtime da Cloudflare o relógio não
 * avança durante CPU, então `timeBudgetMs` não cortaria.
 */

/** Teto que cabe nos 10 ms de CPU do plano Free (p95 ≈ 3,8 ms com 300, bench do ADR-010). */
export const GHOST_BOT_ITERATION_CAP = 300;

export const GHOST_BOT_CONFIG = {
  /** Busca: MCTS da casa, rollout leve (o heurístico estoura o Free). */
  iterations: 200,
  rollout: 'light',
  exploration: 1.414,
  temperature: 0.6,
  /** Média da reflexão: de `min` (posição restrita) a `max` (jogada livre/complexa). */
  meanMs: { min: 1_500, max: 4_000 },
  sdMs: 800,
  /** Latência sintética somada à reflexão (uniforme). */
  latencyMs: { min: 40, max: 160 },
  /** Nº de jogadas legais que conta como complexidade máxima. */
  complexityRefMoves: 27,
  minThinkMs: 500,
  maxThinkMs: 8_000,
  /** Nunca gasta mais que esta fração do relógio restante (SPEC-008 invariante 4). */
  maxClockFraction: 0.1,
} as const;

export type GhostBotConfig = typeof GHOST_BOT_CONFIG;
