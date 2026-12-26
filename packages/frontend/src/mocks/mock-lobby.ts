/**
 * Lobby fake em memória (SPEC-008 A2 · guardrail de mocks). `SocketFactory` que
 * responde como o `LobbyDO`: `QUEUE_STATUS` ao entrar e, depois do atraso
 * configurado, `MATCH_FOUND` (humano ou bot) ou um `ERROR`. Todo evento passa
 * pelo `LobbyServerEventSchema`.
 */

import { LobbyServerEventSchema, isTimeControl, type LobbyServerEvent, type OpponentKind } from '@ttt/shared/contracts';
import { LOBBY_CLIENT_CONFIG } from '../net/config';
import type { SocketFactory, Timers } from '../net/room-client';

export type MockLobbyOutcome =
  | { readonly kind: 'match'; readonly opponent: OpponentKind; readonly afterMs: number }
  | { readonly kind: 'error'; readonly code: string }
  /** Queda de rede antes do match (servidor fora do ar). */
  | { readonly kind: 'drop' };

export interface MockLobbyOptions {
  readonly outcome: MockLobbyOutcome;
  readonly timers: Timers;
  readonly newRoomId: () => string;
  readonly fallbackMs?: number;
}

const later = (fn: () => void) => void Promise.resolve().then(fn);

export class MockLobby {
  /** Salas entregues em `MATCH_FOUND`, em ordem. */
  readonly matches: string[] = [];

  constructor(private readonly opts: MockLobbyOptions) {}

  readonly factory: SocketFactory = (url, handlers) => {
    let open = true;
    let timer: unknown = null;
    const push = (event: LobbyServerEvent) => {
      const raw = JSON.stringify(LobbyServerEventSchema.parse(event));
      later(() => open && handlers.onMessage(raw));
    };
    const tc = new URL(url).searchParams.get('tc');
    const timeControl = isTimeControl(tc) ? tc : 'blitz';
    const { outcome } = this.opts;
    later(() => {
      if (!open) return;
      if (outcome.kind === 'drop') {
        open = false;
        return handlers.onClose(1006);
      }
      handlers.onOpen();
      push({ type: 'QUEUE_STATUS', timeControl, fallbackInMs: this.opts.fallbackMs ?? LOBBY_CLIENT_CONFIG.defaultFallbackMs });
      if (outcome.kind === 'error') return push({ type: 'ERROR', code: outcome.code });
      timer = this.opts.timers.setTimeout(() => {
        const roomId = this.opts.newRoomId();
        this.matches.push(roomId);
        push({ type: 'MATCH_FOUND', roomId, timeControl, opponent: outcome.opponent });
      }, outcome.afterMs);
    });
    return {
      send: () => undefined,
      close: () => {
        open = false;
        if (timer !== null) this.opts.timers.clearTimeout(timer);
      },
    };
  };
}
