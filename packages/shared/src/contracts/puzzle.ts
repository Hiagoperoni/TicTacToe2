/**
 * Contrato de puzzles táticos (SPEC-010 §2.1 · ADR-012). Puzzle = posição real com
 * vitória forçada PROVADA em `winIn` lances do lado da vez, com lance inicial único.
 */

import type { GameState, Move, Player } from '../domain';

/** Vence em k lances: 1 Fácil · 2 Médio · 3 Difícil · 4 Mestre. */
export const PUZZLE_LEVELS = [1, 2, 3, 4] as const;
export type PuzzleLevel = (typeof PUZZLE_LEVELS)[number];

export interface Puzzle {
  /** Estável dentro do pacote ('p001'…). */
  readonly id: string;
  /** UTTT-FEN v1 (SPEC-009); quem está na vez resolve. */
  readonly fen: string;
  readonly winIn: PuzzleLevel;
  /**
   * Linha principal em DAN separada por espaço: 2·winIn − 1 jogadas, ou 2·winIn − 2
   * quando toda defesa do último turno trava o tabuleiro a favor do atacante (desempate).
   */
  readonly line: string;
}

export type PuzzleRunStatus = 'playing' | 'solved' | 'failed';

export interface PuzzleRunState {
  readonly puzzle: Puzzle;
  readonly state: GameState;
  readonly attacker: Player;
  /** Lances do atacante que ainda pode usar. */
  readonly movesLeft: number;
  readonly status: PuzzleRunStatus;
  /** Jogadas desde a FEN (atacante e defesa). */
  readonly played: readonly Move[];
  readonly lastMove: Move | null;
}

export const isPuzzleLevel = (n: number): n is PuzzleLevel => (PUZZLE_LEVELS as readonly number[]).includes(n);
