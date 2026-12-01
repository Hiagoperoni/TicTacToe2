/**
 * Cliente do lobby de matchmaking (SPEC-008 A1 · §2.2/§2.4). Conectar entra na fila;
 * `cancel` sai. Sem reconexão: cair antes do match é `UNREACHABLE` (a UI oferece
 * tentar de novo ou jogar contra a IA). Todo evento passa pelo contrato.
 */

import { LOBBY_ERRORS, LobbyServerEventSchema, type LobbyServerEvent, type TimeControlId } from '@ttt/shared/contracts';
import { lobbyUrl } from './config';
import type { SocketFactory, SocketHandle } from './room-client';

export type LobbyFailure = 'UNREACHABLE' | 'QUEUE_FULL' | 'BOT_UNAVAILABLE';

export interface LobbyClient {
  start(): void;
  cancel(): void;
  onEvent(listener: (event: LobbyServerEvent) => void): () => void;
  onFailure(listener: (reason: LobbyFailure) => void): () => void;
  /** Frames recebidos fora do contrato (descartados). */
  protocolErrors(): number;
}

export interface LobbyClientOptions {
  readonly serverUrl: string;
  readonly timeControl: TimeControlId;
  readonly socketFactory: SocketFactory;
}

const FAILURE_BY_CODE: Readonly<Record<string, LobbyFailure>> = {
  [LOBBY_ERRORS.queueFull]: 'QUEUE_FULL',
  [LOBBY_ERRORS.botUnavailable]: 'BOT_UNAVAILABLE',
};

export function createLobbyClient(opts: LobbyClientOptions): LobbyClient {
  const eventListeners = new Set<(event: LobbyServerEvent) => void>();
  const failureListeners = new Set<(reason: LobbyFailure) => void>();
  let socket: SocketHandle | null = null;
  /** Encerrado (match, falha ou cancelamento): ignora o resto do socket. */
  let done = false;
  let errors = 0;

  const finish = () => {
    done = true;
    const s = socket;
    socket = null;
    s?.close(1000);
  };

  const fail = (reason: LobbyFailure) => {
    if (done) return;
    finish();
    for (const l of failureListeners) l(reason);
  };

  const onMessage = (raw: string) => {
    if (done) return;
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      errors += 1;
      return;
    }
    const parsed = LobbyServerEventSchema.safeParse(json);
    if (!parsed.success) {
      errors += 1;
      return;
    }
    const event = parsed.data;
    if (event.type === 'ERROR') return fail(FAILURE_BY_CODE[event.code] ?? 'UNREACHABLE');
    // Fecha sozinho no match: não depende do close 1000 do servidor (SPEC-008 §8).
    if (event.type === 'MATCH_FOUND') finish();
    for (const l of eventListeners) l(event);
  };

  return {
    start() {
      if (socket !== null) return;
      done = false;
      socket = opts.socketFactory(lobbyUrl(opts.serverUrl, opts.timeControl), {
        onOpen: () => undefined,
        onMessage,
        onClose: () => fail('UNREACHABLE'),
      });
    },
    cancel() {
      if (!done) finish();
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => void eventListeners.delete(listener);
    },
    onFailure(listener) {
      failureListeners.add(listener);
      return () => void failureListeners.delete(listener);
    },
    protocolErrors: () => errors,
  };
}
