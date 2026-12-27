/**
 * Cliente WebSocket da sala (SPEC-004 A1 · §4.2 itens 2–3). Só fala por portas
 * injetáveis (socket, token, timers, relógio): o mesmo código roda contra o
 * servidor real, o `mock-room` e os testes. Todo evento é validado pelo contrato.
 */

import { ClientEventSchema, ServerEventSchema, type ClientEvent, type ConnectionState, type ServerEvent } from '@ttt/shared/contracts';
import { ROOM_CLIENT_CONFIG, roomUrl } from './config';

export interface SocketHandlers {
  onOpen(): void;
  onMessage(data: string): void;
  onClose(code: number): void;
}

export interface SocketHandle {
  send(data: string): void;
  close(code?: number): void;
}

export type SocketFactory = (url: string, handlers: SocketHandlers) => SocketHandle;

export interface TokenStore {
  get(roomId: string): string | null;
  set(roomId: string, token: string): void;
  clear(roomId: string): void;
}

export interface Timers {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface RoomClientOptions {
  readonly serverUrl: string;
  readonly roomId: string;
  readonly timeControl?: string;
  readonly socketFactory: SocketFactory;
  readonly tokens: TokenStore;
  readonly timers: Timers;
  readonly now: () => number;
}

export interface RoomClient {
  connect(): void;
  /** Valida e envia; `false` se não houver conexão aberta. */
  send(event: ClientEvent): boolean;
  close(): void;
  onEvent(listener: (event: ServerEvent) => void): () => void;
  onConnection(listener: (state: ConnectionState) => void): () => void;
  connection(): ConnectionState;
  /** Eventos recebidos fora do contrato (descartados). */
  protocolErrors(): number;
}

export const browserSocketFactory: SocketFactory = (url, handlers) => {
  const ws = new WebSocket(url);
  ws.onopen = () => handlers.onOpen();
  ws.onmessage = (e: MessageEvent) => handlers.onMessage(typeof e.data === 'string' ? e.data : '');
  ws.onclose = (e: CloseEvent) => handlers.onClose(e.code);
  return { send: (data) => ws.send(data), close: (code) => ws.close(code) };
};

export const browserTimers: Timers = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof globalThis.setTimeout>),
};

type KeyValue = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Token por sala em `sessionStorage` (some ao fechar a aba; nada de PII). */
export function storageTokenStore(storage: KeyValue): TokenStore {
  const key = (roomId: string) => `${ROOM_CLIENT_CONFIG.tokenKeyPrefix}${roomId}`;
  return {
    get: (roomId) => storage.getItem(key(roomId)),
    set: (roomId, token) => storage.setItem(key(roomId), token),
    clear: (roomId) => storage.removeItem(key(roomId)),
  };
}

export function memoryTokenStore(): TokenStore {
  const map = new Map<string, string>();
  return {
    get: (roomId) => map.get(roomId) ?? null,
    set: (roomId, token) => void map.set(roomId, token),
    clear: (roomId) => void map.delete(roomId),
  };
}

const NO_RETRY: ReadonlySet<number> = new Set(ROOM_CLIENT_CONFIG.noRetryCloseCodes);
const BAD_TOKEN: ReadonlySet<string> = new Set(ROOM_CLIENT_CONFIG.tokenInvalidatingErrors);

export function createRoomClient(opts: RoomClientOptions): RoomClient {
  const eventListeners = new Set<(event: ServerEvent) => void>();
  const connListeners = new Set<(state: ConnectionState) => void>();
  let state: ConnectionState = 'closed';
  let socket: SocketHandle | null = null;
  let generation = 0;
  let open = false;
  let attempt = 0;
  let lostAt: number | null = null;
  let retryTimer: unknown = null;
  let stopped = false;
  let finished = false;
  let invalid = 0;
  const backoff = ROOM_CLIENT_CONFIG.backoffMs;

  const setState = (next: ConnectionState) => {
    if (next === state) return;
    state = next;
    for (const l of connListeners) l(next);
  };

  const handleMessage = (raw: string) => {
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      invalid += 1;
      return;
    }
    const parsed = ServerEventSchema.safeParse(json);
    if (!parsed.success) {
      invalid += 1;
      return;
    }
    const event = parsed.data;
    if (event.type === 'SESSION_ISSUED') opts.tokens.set(opts.roomId, event.resumeToken);
    if (event.type === 'GAME_OVER') {
      finished = true;
      opts.tokens.clear(opts.roomId);
    }
    if (event.type === 'ERROR' && BAD_TOKEN.has(event.code)) opts.tokens.clear(opts.roomId);
    for (const l of eventListeners) l(event);
  };

  const scheduleRetry = () => {
    const now = opts.now();
    lostAt ??= now;
    if (now - lostAt >= ROOM_CLIENT_CONFIG.reconnectWindowMs) return setState('closed');
    const delay = backoff[Math.min(attempt, backoff.length - 1)] ?? 0;
    attempt += 1;
    setState('reconnecting');
    retryTimer = opts.timers.setTimeout(() => {
      retryTimer = null;
      dial();
    }, delay);
  };

  const dial = () => {
    const mine = (generation += 1);
    const live = () => mine === generation;
    if (state !== 'reconnecting') setState('connecting');
    socket = opts.socketFactory(roomUrl(opts.serverUrl, opts.roomId, opts.timeControl), {
      onOpen: () => {
        if (!live()) return;
        open = true;
        attempt = 0;
        lostAt = null;
        setState('open');
        send({ type: 'JOIN_ROOM', roomId: opts.roomId, token: opts.tokens.get(opts.roomId) ?? '' });
      },
      onMessage: (data) => {
        if (live()) handleMessage(data);
      },
      onClose: (code) => {
        if (!live()) return;
        open = false;
        socket = null;
        if (stopped || finished || NO_RETRY.has(code)) return setState('closed');
        scheduleRetry();
      },
    });
  };

  const send = (event: ClientEvent): boolean => {
    if (!open || socket === null) return false;
    socket.send(JSON.stringify(ClientEventSchema.parse(event)));
    return true;
  };

  return {
    connect() {
      if (socket !== null || retryTimer !== null) return;
      stopped = false;
      finished = false;
      attempt = 0;
      lostAt = null;
      dial();
    },
    send,
    close() {
      stopped = true;
      if (retryTimer !== null) opts.timers.clearTimeout(retryTimer);
      retryTimer = null;
      open = false;
      const current = socket;
      socket = null;
      generation += 1;
      current?.close(1000);
      setState('closed');
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => void eventListeners.delete(listener);
    },
    onConnection(listener) {
      connListeners.add(listener);
      return () => void connListeners.delete(listener);
    },
    connection: () => state,
    protocolErrors: () => invalid,
  };
}
