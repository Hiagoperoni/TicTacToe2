/**
 * Portas do runtime (SPEC-004 §1.5 · ADR-009). O núcleo da sala só fala com o
 * mundo por estes contratos; adaptadores (memória, Durable Object) os implementam.
 */

import type { ServerEvent } from '@ttt/shared/contracts';

/** Identificador opaco do socket (Zero-PII). */
export type ConnectionId = string;

/** Código de fechamento WebSocket usado pelo servidor. */
export type CloseCode = 1000 | 1008 | 1009;

/** Efeitos que o núcleo devolve; os adaptadores executam. */
export type RoomEffect =
  | { readonly kind: 'send'; readonly to: ConnectionId; readonly event: ServerEvent }
  | { readonly kind: 'broadcast'; readonly event: ServerEvent }
  | { readonly kind: 'close'; readonly to: ConnectionId; readonly code: CloseCode }
  | { readonly kind: 'schedule'; readonly at: number | null }
  | { readonly kind: 'purge' };

export interface RoomTransport {
  send(to: ConnectionId, event: ServerEvent): void;
  broadcast(event: ServerEvent): void;
  close(to: ConnectionId, code: CloseCode): void;
}

export interface RoomScheduler {
  /** Um único alarme pendente por sala (semântica de Alarms do DO); `null` cancela. */
  setAlarm(at: number | null): Promise<void>;
}

export interface RoomStore<TSnapshot> {
  load(): Promise<TSnapshot | null>;
  save(snapshot: TSnapshot): Promise<void>;
  purge(): Promise<void>;
}

/** Relógio injetado (determinismo em teste). */
export type Now = () => number;
