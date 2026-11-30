import type { GameState, Move, Player } from '../domain';
import type { RoomStatus } from './server-protocol';

/** Estado do transporte visto pela UI (SPEC-004 §4.2 item 3). */
export type ConnectionState = 'connecting' | 'open' | 'reconnecting' | 'closed';

/** Resultado vindo do `GAME_OVER` autoritativo. */
export interface OnlineResult {
  readonly winner: Player | null;
  readonly reason: 'WIN' | 'TIMEOUT' | 'RESIGNATION' | 'WO';
}

/** Revisão de 30/11/2026 (SPEC-004 §4.2 item 1). */
export interface OnlineSnapshot {
  readonly state: GameState;
  readonly status: RoomStatus;
  /** Lado do jogador; `null` até o `SESSION_ISSUED`. */
  readonly myPlayer: Player | null;
  readonly turn: Player;
  readonly clocks: { readonly p1: number; readonly p2: number }; // ms autoritativos
  /** Relógio local (ms) quando `clocks` chegou: a UI interpola a partir daqui. */
  readonly clocksAt: number;
  /** Última `sequence` confirmada pelo servidor. */
  readonly sequence: number;
  readonly opponentConnected: boolean;
  readonly pending: 'idle' | 'awaiting-server'; // optimistic UI
  readonly connection: ConnectionState;
  readonly result: OnlineResult | null;
  readonly lastError: string | null;
  /** SPEC-008 §2.3: última jogada (confirmada ou a otimista pendente); `null` no início. */
  readonly lastMove: Move | null;
  /**
   * SPEC-009 §2.3: lances confirmados pelo servidor, em ordem (fonte do replay).
   * Completo quando `moves.length === state.moveCount` (fora a jogada otimista).
   */
  readonly moves: readonly Move[];
}

export interface OnlineSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => OnlineSnapshot;
  /** Confirma presença no `READY_CHECK`. */
  readonly ready: () => void;
  readonly submit: (move: Move) => void; // otimista; MOVE_REJECTED ⇒ rollback
  readonly surrender: () => void;
  /** Fecha a conexão e solta os listeners. */
  readonly dispose: () => void;
}
