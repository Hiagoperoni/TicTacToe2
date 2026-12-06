/**
 * Contrato da sessão local (SPEC-003 §1.2 / SPEC-005 §1.2, Task 0).
 * Estado apenas em memória: nenhum Storage, nenhum dado pessoal (Zero-PII).
 */

import type { GameState, Move, Player } from '../domain';
import type { Difficulty } from '../ai/difficulty';

export type MatchMode = 'vs-ai' | 'local-2p';

export interface GameSnapshot {
  readonly state: GameState;
  readonly mode: MatchMode;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
  readonly turn: Player;
  /** true enquanto a IA calcula: a UI bloqueia toques do jogador humano. */
  readonly aiPending: boolean;
  readonly aiError: string | null;
  readonly canUndo: boolean;
  readonly lastMove: Move | null;
  readonly lastCapturedBoard: number | null;
  /** SPEC-009 B0: lances desde o início, em ordem (fonte do replay). */
  readonly moves: readonly Move[];
}

export interface ResetOptions {
  readonly seed?: number;
  readonly difficulty?: Difficulty;
  readonly mode?: MatchMode;
  readonly humanPlayer?: Player;
}

export interface GameSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => GameSnapshot;
  /** Jogada do jogador atual. Ilegal lança RangeError e não muda o snapshot. */
  readonly play: (move: Move) => void;
  readonly undo: () => void;
  readonly reset: (options?: ResetOptions) => void;
  readonly setDifficulty: (difficulty: Difficulty) => void;
}
