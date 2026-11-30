/**
 * Regras de pareamento do lobby (SPEC-008 §2.5 · ADR-010 §1). Puro. Hoje FIFO:
 * não há contas nem rating confiável; a janela ΔMMR (base03 §6.2) entra aqui na
 * SPEC de rating sem mudar o lobby.
 */

import type { ConnectionId } from '../ports';

export interface Ticket {
  readonly conn: ConnectionId;
  readonly joinedAt: number;
  /** Já pareado ou com sala de bot em criação: não entra em novo pareamento. */
  readonly matched?: boolean;
}

export type CanPair = (a: Ticket, b: Ticket, now: number) => boolean;

/** FIFO: qualquer par serve; a ordem de chegada decide. */
export const fifo: CanPair = () => true;

export const LOBBY_CONFIG = {
  /** Espera máxima antes do Ghost Bot (PRD §5.2: 15 s). */
  fallbackAfterMs: 15_000,
  /** Tickets simultâneos por lobby antes de `QUEUE_FULL`. */
  maxWaiting: 1_000,
} as const;

export interface LobbyConfig {
  readonly fallbackAfterMs: number;
  readonly maxWaiting: number;
}

/** Tickets ainda na fila, em ordem de chegada. */
export function waiting(tickets: readonly Ticket[]): Ticket[] {
  return tickets.filter((t) => t.matched !== true).sort((a, b) => a.joinedAt - b.joinedAt);
}
