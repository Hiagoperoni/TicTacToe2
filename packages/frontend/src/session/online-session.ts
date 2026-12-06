/**
 * Controller `OnlineSession` sobre `RoomClient` (SPEC-004 A3 · §4.2 itens 1 e 4).
 * Jogada otimista com rollback; o servidor é sempre a verdade. Compatível com
 * `useSyncExternalStore` (snapshot estável entre mudanças).
 */

import { decodeGameState, type OnlineSession, type OnlineSnapshot, type ServerEvent } from '@ttt/shared/contracts';
import { applyMove, createInitialState, decodeMove, isLegalMove, type GameState, type Move } from '@ttt/shared/domain';
import { toMovePayload } from '../net/move-payload';
import type { RoomClient } from '../net/room-client';

export interface OnlineSessionDeps {
  readonly client: RoomClient;
  readonly now: () => number;
}

/** Erros locais (não vêm do servidor). */
export const LOCAL_ERRORS = { notConnected: 'NOT_CONNECTED' } as const;

/** Erros do servidor que significam "sua jogada pendente não valeu". */
const PENDING_KILLERS: ReadonlySet<string> = new Set(['OUT_OF_ORDER', 'OUT_OF_PHASE', 'NOT_JOINED']);

export function createOnlineSession(deps: OnlineSessionDeps): OnlineSession {
  const { client } = deps;
  const listeners = new Set<() => void>();
  /** Último estado confirmado pelo servidor (base do rollback). */
  let confirmed: GameState = createInitialState();
  let confirmedLastMove: Move | null = null;
  let snap: OnlineSnapshot = {
    state: confirmed,
    status: 'WAITING_PLAYERS',
    myPlayer: null,
    turn: confirmed.player,
    clocks: { p1: 0, p2: 0 },
    clocksAt: deps.now(),
    sequence: 0,
    opponentConnected: false,
    pending: 'idle',
    connection: client.connection(),
    result: null,
    lastError: null,
    lastMove: null,
    moves: [],
  };

  const update = (patch: Partial<OnlineSnapshot>) => {
    snap = { ...snap, ...patch };
    for (const l of listeners) l();
  };

  const rollback = (): Partial<OnlineSnapshot> =>
    snap.pending === 'awaiting-server' ? { state: confirmed, turn: confirmed.player, pending: 'idle', lastMove: confirmedLastMove } : {};

  const confirm = (state: GameState, lastMove: Move | null = confirmedLastMove): Partial<OnlineSnapshot> => {
    confirmed = state;
    confirmedLastMove = lastMove;
    return { state, turn: state.player, pending: 'idle', lastMove };
  };

  const onEvent = (event: ServerEvent) => {
    switch (event.type) {
      case 'ROOM_STATE_SNAPSHOT': {
        // SPEC-009 I12: o histórico autoritativo reconstrói os lances (e o último) após o F5.
        const moves = event.history !== undefined ? event.history.map(decodeMove) : event.sequence === 0 ? [] : snap.moves;
        const last = moves.length > 0 && moves.length === event.sequence ? (moves.at(-1) ?? null) : event.sequence === 0 ? null : confirmedLastMove;
        return update({
          ...confirm(decodeGameState(event.state), last),
          moves,
          status: event.status,
          turn: event.turn,
          clocks: event.clocks,
          clocksAt: deps.now(),
          sequence: event.sequence,
          opponentConnected: event.status !== 'WAITING_PLAYERS' && event.status !== 'DISCONNECTED_GRACE_PERIOD',
        });
      }
      case 'SESSION_ISSUED':
        return update({ myPlayer: event.player });
      case 'MOVE_ACCEPTED': {
        const move = { board: event.move.macroIndex, cell: event.move.microIndex };
        return update({
          ...confirm(decodeGameState(event.state), move),
          moves: event.sequence === snap.moves.length + 1 ? [...snap.moves, move] : snap.moves,
          turn: event.turn,
          clocks: event.clocks,
          clocksAt: deps.now(),
          sequence: event.sequence,
        });
      }
      case 'MOVE_REJECTED':
        return update({ ...confirm(decodeGameState(event.state)), lastError: event.reason });
      case 'CLOCK_UPDATE':
        return update({ clocks: { p1: event.p1, p2: event.p2 }, clocksAt: deps.now() });
      case 'GAME_OVER':
        return update({ ...rollback(), status: 'FINISHED', result: { winner: event.winner, reason: event.reason } });
      case 'OPPONENT_STATUS':
        return update(
          event.status === 'DISCONNECTED'
            ? { opponentConnected: false, status: 'DISCONNECTED_GRACE_PERIOD' }
            : { opponentConnected: true, status: 'IN_PROGRESS' },
        );
      case 'ERROR':
        return update({ ...(PENDING_KILLERS.has(event.code) ? rollback() : {}), lastError: event.code });
      case 'PONG_SYNC':
        return undefined; // RTT ainda não é enviado ao servidor (SPEC-004 §9)
    }
  };

  const offEvent = client.onEvent(onEvent);
  const offConn = client.onConnection((connection) =>
    update({ ...(connection === 'open' ? {} : rollback()), connection }),
  );

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => snap,

    ready() {
      if (snap.status !== 'READY_CHECK') return;
      if (!client.send({ type: 'READY' })) update({ lastError: LOCAL_ERRORS.notConnected });
    },

    submit(move) {
      const s = snap;
      const canPlay =
        s.connection === 'open' &&
        s.status === 'IN_PROGRESS' &&
        s.pending === 'idle' &&
        s.myPlayer !== null &&
        confirmed.player === s.myPlayer &&
        isLegalMove(confirmed, move);
      if (!canPlay) return;
      const sent = client.send({ type: 'SUBMIT_MOVE', sequence: s.sequence + 1, clientTime: deps.now(), payload: toMovePayload(move) });
      if (!sent) return update({ lastError: LOCAL_ERRORS.notConnected });
      const optimistic = applyMove(confirmed, move);
      update({ state: optimistic, turn: optimistic.player, pending: 'awaiting-server', lastError: null, lastMove: move });
    },

    surrender() {
      if (snap.status !== 'IN_PROGRESS' && snap.status !== 'DISCONNECTED_GRACE_PERIOD') return;
      if (!client.send({ type: 'SURRENDER' })) update({ lastError: LOCAL_ERRORS.notConnected });
    },

    dispose() {
      offEvent();
      offConn();
      client.close();
      listeners.clear();
    },
  };
}
