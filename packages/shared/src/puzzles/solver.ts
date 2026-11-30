/**
 * Solver exato de vitória forçada (SPEC-010 · ADR-012): busca E-OU com limite de
 * lances do atacante e orçamento de nós. Diferente do MCTS (estatístico), aqui
 * "vence em k" é PROVA: existe lance que vence contra TODA defesa em até k lances.
 */

import { applyMove, legalMoves, type GameState, type Move, type Player } from '../domain';
import { analyzeCandidate } from '../ai/policy';

/** Orçamento esgotado: a resposta é "não sei", nunca um palpite. */
export class BudgetExceeded extends Error {
  constructor() {
    super('orçamento de nós do solver esgotado');
  }
}

export interface SolverBudget {
  nodes: number;
  readonly maxNodes: number;
}

export const newBudget = (maxNodes: number): SolverBudget => ({ nodes: 0, maxNodes });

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

/** O jogador da vez força vitória em até `k` lances seus? */
export function attackerWins(state: GameState, k: number, budget: SolverBudget): boolean {
  if (k <= 0 || state.status !== 'in_progress') return false;
  const me: Player = state.player;
  for (const move of orderedMoves(state)) {
    tick(budget);
    const next = applyMove(state, move);
    if (next.winner === me) return true;
    if (next.status !== 'in_progress') continue;
    if (k > 1 && defenderLoses(next, me, k - 1, budget)) return true;
  }
  return false;
}

/** Toda defesa da vez perde: o atacante vence em até `k` lances depois de qualquer resposta. */
export function defenderLoses(state: GameState, attacker: Player, k: number, budget: SolverBudget): boolean {
  for (const move of orderedMoves(state)) {
    tick(budget);
    const next = applyMove(state, move);
    if (next.status !== 'in_progress') {
      if (next.winner === attacker) continue;
      return false;
    }
    if (!attackerWins(next, k, budget)) return false;
  }
  return true;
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
