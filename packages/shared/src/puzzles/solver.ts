/**
 * Solver exato de vitória forçada (SPEC-010 · ADR-012): busca E-OU com limite de
 * lances do atacante e orçamento de nós. Diferente do MCTS (estatístico), aqui
 * "vence em k" é PROVA: existe lance que vence contra TODA defesa em até k lances.
 *
 * SPEC-011: a resposta de cada nó OU é guardada numa tabela de transposição pelo
 * hash de Zobrist da posição. Como "vence em k" é monotônico em k, a entrada guarda
 * dois limites: `a` = menor k já provado vencedor (0 = nenhum) e `b` = maior k já
 * provado sem vitória. Mesma resposta, menos nós (ver ADR-013 §3).
 */

import { applyMove, legalMoves, type GameState, type Move, type Player } from '../domain';
import { hashAfter, hashOf, type ZobristHash } from '../domain/zobrist';
import { analyzeCandidate } from '../ai/policy';
import { TranspositionTable } from '../ai/transposition';

/** Orçamento esgotado: a resposta é "não sei", nunca um palpite. */
export class BudgetExceeded extends Error {
  constructor() {
    super('orçamento de nós do solver esgotado');
  }
}

export const SOLVER_CONFIG = {
  /** 2^13 entradas ≈ 90 KB: alocar mais custa mais tempo do que economiza (medido, ADR-013 §3). */
  tableBits: 13,
} as const;

export interface SolverBudget {
  nodes: number;
  readonly maxNodes: number;
  /** Memória de posições já resolvidas (mesmo orçamento ⇒ mesma tabela); `null` = desligada. */
  readonly table: TranspositionTable | null;
}

/** `tableBits = 0` desliga a tabela (base de comparação em testes e benchmark). */
export const newBudget = (maxNodes: number, tableBits: number = SOLVER_CONFIG.tableBits): SolverBudget => ({
  nodes: 0,
  maxNodes,
  table: tableBits === 0 ? null : new TranspositionTable(tableBits),
});

function tick(b: SolverBudget): void {
  b.nodes += 1;
  if (b.nodes > b.maxNodes) throw new BudgetExceeded();
}

/** Ordem de busca: lances que vencem o jogo / fecham quadrante / bloqueiam primeiro. */
export function orderedMoves(state: GameState): Move[] {
  const scored = legalMoves(state).map((m) => {
    const c = analyzeCandidate(state, m.board, m.cell);
    const score = (c.winsGame ? 8 : 0) + (c.winsBoard ? 4 : 0) + (c.blocks ? 2 : 0);
    return { m, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.m);
}

function winsFrom(state: GameState, hash: ZobristHash, k: number, budget: SolverBudget): boolean {
  if (k <= 0 || state.status !== 'in_progress') return false;
  const known = budget.table?.get(hash) ?? null;
  if (known !== null) {
    if (known.a !== 0 && known.a <= k) return true;
    if (known.b >= k) return false;
  }
  const me: Player = state.player;
  let won = false;
  for (const move of orderedMoves(state)) {
    tick(budget);
    const next = applyMove(state, move);
    if (next.winner === me) {
      won = true;
      break;
    }
    if (next.status !== 'in_progress') continue;
    if (k > 1 && losesFrom(next, hashAfter(hash, state, move, next), me, k - 1, budget)) {
      won = true;
      break;
    }
  }
  const a = known?.a ?? 0;
  const b = known?.b ?? 0;
  budget.table?.set(hash, won ? (a === 0 ? k : Math.min(a, k)) : a, won ? b : Math.max(b, k));
  return won;
}

function losesFrom(state: GameState, hash: ZobristHash, attacker: Player, k: number, budget: SolverBudget): boolean {
  for (const move of orderedMoves(state)) {
    tick(budget);
    const next = applyMove(state, move);
    if (next.status !== 'in_progress') {
      if (next.winner === attacker) continue;
      return false;
    }
    if (!winsFrom(next, hashAfter(hash, state, move, next), k, budget)) return false;
  }
  return true;
}

/** O jogador da vez força vitória em até `k` lances seus? */
export function attackerWins(state: GameState, k: number, budget: SolverBudget): boolean {
  return winsFrom(state, hashOf(state), k, budget);
}

/** Toda defesa da vez perde: o atacante vence em até `k` lances depois de qualquer resposta. */
export function defenderLoses(state: GameState, attacker: Player, k: number, budget: SolverBudget): boolean {
  return losesFrom(state, hashOf(state), attacker, k, budget);
}

/** Menor k ≤ maxK em que o lado da vez força vitória; `null` se não houver. */
export function minimalWin(state: GameState, maxK: number, budget: SolverBudget): number | null {
  for (let k = 1; k <= maxK; k++) if (attackerWins(state, k, budget)) return k;
  return null;
}

/** O lance vence em até k (na hora ou deixando toda defesa perdida)? */
export function moveWins(state: GameState, move: Move, k: number, budget: SolverBudget): boolean {
  tick(budget);
  const me = state.player;
  const next = applyMove(state, move);
  if (next.winner === me) return true;
  return next.status === 'in_progress' && k > 1 && defenderLoses(next, me, k - 1, budget);
}

/** Todos os primeiros lances que vencem em até k (ordem canônica de `orderedMoves`). */
export function winningMoves(state: GameState, k: number, budget: SolverBudget): Move[] {
  return orderedMoves(state).filter((m) => moveWins(state, m, k, budget));
}
