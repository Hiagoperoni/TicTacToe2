/**
 * Fluxo online (SPEC-008 A3 · §2.4): fila ⇒ sala, convite (anfitrião/convidado),
 * presença confirmada automaticamente e "jogar de novo". Controller puro sobre
 * portas injetáveis (sockets, timers, relógio, ids): o mesmo código roda com o
 * servidor real, com os mocks e nos testes.
 */

import { DEFAULT_TIME_CONTROL, type OnlineSession, type OpponentKind, type TimeControlId } from '@ttt/shared/contracts';
import { createLobbyClient, type LobbyClient, type LobbyFailure } from '../net/lobby-client';
import { createRoomClient, type RoomClient, type SocketFactory, type Timers, type TokenStore } from '../net/room-client';
import { buildInviteLink } from '../net/room-link';
import { createOnlineSession } from './online-session';

export type OnlineEntry =
  | { readonly kind: 'quick'; readonly timeControl: TimeControlId }
  | { readonly kind: 'invite-host'; readonly timeControl: TimeControlId }
  | { readonly kind: 'invite-guest'; readonly roomId: string; readonly timeControl: TimeControlId }
  /** Retomada após recarregar a página (token ainda vivo na aba). */
  | { readonly kind: 'resume'; readonly roomId: string; readonly timeControl: TimeControlId; readonly opponent: OpponentKind };

/** `EXPIRED`: a sala expirou antes do jogo (ninguém confirmou a tempo). */
export type OnlineFailure = LobbyFailure | 'ROOM_FULL' | 'BAD_INVITE' | 'EXPIRED';

export type OnlineFlowState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'searching'; readonly timeControl: TimeControlId; readonly startedAt: number; readonly fallbackAt: number | null }
  | { readonly phase: 'inviting'; readonly roomId: string; readonly timeControl: TimeControlId; readonly link: string }
  | { readonly phase: 'playing'; readonly roomId: string; readonly timeControl: TimeControlId; readonly opponent: OpponentKind; /** Você mandou o link desta sala. */ readonly hosting: boolean }
  | { readonly phase: 'failed'; readonly reason: OnlineFailure; readonly entry: OnlineEntry };

export interface OnlineEnv {
  readonly serverUrl: string;
  readonly roomSocketFactory: (roomId: string) => SocketFactory;
  readonly lobbySocketFactory: SocketFactory;
  readonly tokens: TokenStore;
  readonly timers: Timers;
  readonly now: () => number;
  readonly newRoomId: () => string;
  readonly pageHref: () => string;
  /** Mock do convite: avisa quando a sala do anfitrião abriu (o amigo "chega"). */
  readonly onInviteOpened?: (roomId: string) => void;
}

export interface OnlineFlow {
  subscribe(listener: () => void): () => void;
  getState(): OnlineFlowState;
  /** Sessão da sala atual (convite ou partida), `null` fora dela. */
  session(): OnlineSession | null;
  start(entry: OnlineEntry): void;
  /** Link de convite estragado: diz o que houve em vez de ignorar. */
  reject(): void;
  /** Repete a última entrada (convidado volta pela fila rápida). */
  again(): void;
  /** Conexão dada por perdida: tenta de novo a mesma sala. */
  reconnect(): void;
  cancel(): void;
  dispose(): void;
}

/** Erros da sala que encerram o fluxo antes do jogo. */
const ROOM_FAILURES: Readonly<Record<string, OnlineFailure>> = { ROOM_FULL: 'ROOM_FULL', READY_TIMEOUT: 'EXPIRED', BAD_TOKEN: 'EXPIRED' };

export function createOnlineFlow(env: OnlineEnv): OnlineFlow {
  const listeners = new Set<() => void>();
  let state: OnlineFlowState = { phase: 'idle' };
  let lobby: LobbyClient | null = null;
  let current: OnlineSession | null = null;
  let room: RoomClient | null = null;
  let offSession: (() => void) | null = null;
  let lastEntry: OnlineEntry | null = null;

  const set = (next: OnlineFlowState) => {
    state = next;
    for (const l of listeners) l();
  };

  const teardown = () => {
    lobby?.cancel();
    lobby = null;
    offSession?.();
    offSession = null;
    current?.dispose();
    current = null;
    room = null;
  };

  const fail = (reason: OnlineFailure, entry: OnlineEntry) => {
    teardown();
    set({ phase: 'failed', reason, entry });
  };

  /** Abre a sala; confirma presença sozinho e promove o convite a partida. */
  const openRoom = (roomId: string, timeControl: TimeControlId, entry: OnlineEntry, opponent: OpponentKind) => {
    const client = createRoomClient({
      serverUrl: env.serverUrl,
      roomId,
      timeControl,
      socketFactory: env.roomSocketFactory(roomId),
      tokens: env.tokens,
      timers: env.timers,
      now: env.now,
    });
    const session = createOnlineSession({ client, now: env.now });
    current = session;
    room = client;
    let readySent = false;
    offSession = session.subscribe(() => {
      const s = session.getSnapshot();
      if (s.status === 'READY_CHECK' && !readySent) {
        readySent = true;
        session.ready();
      } else if (s.status !== 'READY_CHECK') {
        readySent = false;
      }
      const started = s.status !== 'WAITING_PLAYERS' && s.status !== 'READY_CHECK';
      const failure = s.lastError === null ? undefined : ROOM_FAILURES[s.lastError];
      if (failure !== undefined && !started) return fail(failure, entry);
      if (s.connection === 'closed' && !started && s.result === null) return fail('UNREACHABLE', entry);
      if (state.phase === 'inviting' && s.status !== 'WAITING_PLAYERS') {
        set({ phase: 'playing', roomId, timeControl, opponent: 'human', hosting: true });
      }
    });
    client.connect();
    if (entry.kind !== 'invite-host') set({ phase: 'playing', roomId, timeControl, opponent, hosting: false });
  };

  const startQuick = (entry: Extract<OnlineEntry, { kind: 'quick' }>) => {
    const startedAt = env.now();
    set({ phase: 'searching', timeControl: entry.timeControl, startedAt, fallbackAt: null });
    const client = createLobbyClient({ serverUrl: env.serverUrl, timeControl: entry.timeControl, socketFactory: env.lobbySocketFactory });
    lobby = client;
    client.onFailure((reason) => {
      if (lobby === client) fail(reason, entry);
    });
    client.onEvent((event) => {
      if (lobby !== client) return;
      if (event.type === 'QUEUE_STATUS') {
        set({ phase: 'searching', timeControl: entry.timeControl, startedAt, fallbackAt: env.now() + event.fallbackInMs });
      } else if (event.type === 'MATCH_FOUND') {
        lobby = null;
        openRoom(event.roomId, event.timeControl, entry, event.opponent);
      }
    });
    client.start();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getState: () => state,
    session: () => current,

    start(entry) {
      teardown();
      lastEntry = entry;
      if (entry.kind === 'quick') return startQuick(entry);
      if (entry.kind === 'invite-guest') return openRoom(entry.roomId, entry.timeControl, entry, 'human');
      if (entry.kind === 'resume') return openRoom(entry.roomId, entry.timeControl, entry, entry.opponent);
      const roomId = env.newRoomId();
      const link = buildInviteLink(env.pageHref(), { roomId, timeControl: entry.timeControl });
      set({ phase: 'inviting', roomId, timeControl: entry.timeControl, link });
      openRoom(roomId, entry.timeControl, entry, 'human');
      env.onInviteOpened?.(roomId);
    },

    reject() {
      fail('BAD_INVITE', { kind: 'quick', timeControl: DEFAULT_TIME_CONTROL });
    },

    again() {
      if (lastEntry === null) return;
      const guestLike = lastEntry.kind === 'invite-guest' || lastEntry.kind === 'resume';
      const entry: OnlineEntry = guestLike ? { kind: 'quick', timeControl: lastEntry.timeControl } : lastEntry;
      this.start(entry);
    },

    reconnect() {
      if (room?.connection() === 'closed') room.connect();
    },

    cancel() {
      teardown();
      set({ phase: 'idle' });
    },

    dispose() {
      teardown();
      listeners.clear();
    },
  };
}
