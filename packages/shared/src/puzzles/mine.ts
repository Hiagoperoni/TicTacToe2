/**
 * Mineração determinística de puzzles (SPEC-010 §4.2 · ADR-012 §2–3): auto-jogo MCTS
 * com sementes fixas; das últimas posições de cada partida, fica quem tem vitória
 * forçada mínima em k ≤ 4 com UM único primeiro lance vencedor (provado).
 */

import type { Puzzle, PuzzleLevel } from '../contracts';
import { isPuzzleLevel } from '../contracts/puzzle';
import { search } from '../ai/mcts';
import { optionsFor } from '../ai/difficulty';
import { applyMove, createInitialState, type GameState } from '../domain';
import { toDan, toFen } from '../notation';
import { mainLine } from './run';
import { BudgetExceeded, minimalWin, newBudget, winningMoves } from './solver';

export const MINE_CONFIG = {
  games: 240,
  seedBase: 20_261_130,
  /** Iterações do MCTS de auto-jogo (sem relógio: determinístico). */
  iterations: 400,
  /** Posições analisadas no fim de cada partida. */
  tailPlies: 20,
  maxWinIn: 4,
  /** Orçamento por posição; estourou ⇒ descarta ("não sei"). */
  maxNodes: 500_000,
  perLevel: 60,
} as const;

export interface MineOptions {
  readonly games: number;
  readonly seedBase: number;
  readonly iterations: number;
  readonly tailPlies: number;
  readonly maxWinIn: number;
  readonly maxNodes: number;
  readonly perLevel: number;
}

export interface Candidate {
  readonly fen: string;
  readonly winIn: PuzzleLevel;
  readonly line: string;
}

/** Partida MCTS casual × casual, determinística pela semente. */
export function selfPlay(seed: number, iterations: number): GameState[] {
  let state = createInitialState();
  const states = [state];
  while (state.status === 'in_progress') {
    const r = search(state, { ...optionsFor('casual', seed + state.moveCount), iterations, timeBudgetMs: 0, now: () => 0 });
    if (r.move === null) break;
    state = applyMove(state, r.move);
    states.push(state);
  }
  return states;
}

/** Puzzle da posição, ou `null` (sem vitória forçada, várias soluções ou orçamento estourado). */
export function candidateOf(state: GameState, maxWinIn: number, maxNodes: number): Candidate | null {
  if (state.status !== 'in_progress') return null;
  try {
    const budget = newBudget(maxNodes);
    const k = minimalWin(state, maxWinIn, budget);
    if (k === null || !isPuzzleLevel(k)) return null;
    if (winningMoves(state, k, budget).length !== 1) return null;
    return { fen: toFen(state), winIn: k, line: mainLine(state, k, budget).map(toDan).join(' ') };
  } catch (cause) {
    if (cause instanceof BudgetExceeded) return null;
    throw cause;
  }
}

export function minePuzzles(opts: MineOptions): Puzzle[] {
  const seen = new Set<string>();
  const byLevel = new Map<PuzzleLevel, Candidate[]>();
  for (let g = 0; g < opts.games; g++) {
    const states = selfPlay(opts.seedBase + g * 1_000, opts.iterations);
    for (const state of states.slice(-opts.tailPlies - 1, -1)) {
      const c = candidateOf(state, opts.maxWinIn, opts.maxNodes);
      if (c === null || seen.has(c.fen)) continue;
      const list = byLevel.get(c.winIn) ?? [];
      if (list.length >= opts.perLevel) continue;
      seen.add(c.fen);
      list.push(c);
      byLevel.set(c.winIn, list);
    }
  }
  return [...byLevel.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([level, list]) => list.map((c, i) => ({ id: `p${level}${String(i + 1).padStart(3, '0')}`, ...c })));
}
