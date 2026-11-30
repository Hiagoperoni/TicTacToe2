/**
 * Eventos de jogo da sala (SPEC-004 §2–3): READY, SUBMIT_MOVE, PING_SYNC, SURRENDER.
 * Puro: `(snapshot, evento, contexto) ⇒ resultado` — validação autoritativa com o
 * domínio compartilhado (R4.7).
 */

import type { ClientEvent, MovePayload, ServerEvent } from '@ttt/shared/contracts';
import { decodeGameState, encodeGameState } from '@ttt/shared/contracts';
import { applyMove, createInitialState, isLegalMove, moveCode, type Player } from '@ttt/shared/domain';
import { TIME_CONTROLS, remainingNow, startClock, switchTurn } from '../clock/fischer';
import { transition } from './fsm';
import { otherIndex, playerOfSeat, snapshotEvent, withSeat, type InternalEffect, type RoomSnapshot } from './snapshot';

export interface StepContext {
  readonly now: number;
  readonly random: () => number;
}

export interface StepResult {
  readonly snapshot: RoomSnapshot | null;
  readonly effects: readonly InternalEffect[];
}

export const keep = (s: RoomSnapshot, ...effects: InternalEffect[]): StepResult => ({ snapshot: s, effects });

const errorTo = (s: RoomSnapshot, to: string, code: string): StepResult =>
  keep(s, { kind: 'send', to, event: { type: 'ERROR', code } });

export function finish(winner: Player | null, reason: Extract<ServerEvent, { type: 'GAME_OVER' }>['reason']): StepResult {
  return { snapshot: null, effects: [{ kind: 'broadcast', event: { type: 'GAME_OVER', winner, reason } }, { kind: 'purge' }] };
}

function onReady(s: RoomSnapshot, seatIdx: 0 | 1, conn: string, ctx: StepContext): StepResult {
  const seat = s.seats[seatIdx];
  if (s.status !== 'READY_CHECK' || seat === null) return errorTo(s, conn, 'OUT_OF_PHASE');
  let seats = withSeat(s.seats, seatIdx, { ...seat, ready: true });
  const other = seats[otherIndex(seatIdx)];
  if (other === null || !other.ready) return keep({ ...s, seats });
  const status = transition(s.status, 'BOTH_READY');
  if (status === null) return keep(s);
  if (ctx.random() < 0.5) seats = [seats[1], seats[0]]; // sorteio do lado inicial (SPEC-004 §3)
  const started: RoomSnapshot = {
    ...s,
    status,
    seats,
    readyDeadline: null,
    game: encodeGameState(createInitialState()),
    seq: 0,
    history: [],
    clock: startClock(TIME_CONTROLS[s.timeControl], 1, ctx.now),
  };
  const tokens: InternalEffect[] = [];
  seats.forEach((p, i) => {
    if (p?.connectionId) tokens.push({ kind: 'issue-token', to: p.connectionId, player: playerOfSeat(i), playerId: p.playerId });
  });
  return keep(started, ...tokens, { kind: 'broadcast', event: snapshotEvent(started, ctx.now) });
}

function onSubmit(
  s: RoomSnapshot,
  seatIdx: 0 | 1,
  conn: string,
  event: Extract<ClientEvent, { type: 'SUBMIT_MOVE' }>,
  ctx: StepContext,
): StepResult {
  if (s.status !== 'IN_PROGRESS' || s.clock === null) return errorTo(s, conn, 'OUT_OF_PHASE');
  if (event.sequence !== s.seq + 1) return errorTo(s, conn, 'OUT_OF_ORDER');
  const reject = (reason: string) => keep(s, { kind: 'send', to: conn, event: { type: 'MOVE_REJECTED', reason, state: s.game } });
  const { cellIndex, macroIndex, microIndex } = event.payload;
  if (cellIndex !== macroIndex * 9 + microIndex) return reject('MALFORMED_MOVE');
  if (playerOfSeat(seatIdx) !== s.game.player) return reject('NOT_YOUR_TURN');
  const state = decodeGameState(s.game);
  const move = { board: macroIndex, cell: microIndex };
  if (!isLegalMove(state, move)) return reject('ILLEGAL_MOVE');

  return playMove(s, seatIdx, event.payload, ctx);
}

/**
 * Aplica uma jogada já validada (humana ou do Ghost Bot — SPEC-008 invariante 3):
 * cobra o relógio, avança `seq` e emite `MOVE_ACCEPTED`/`GAME_OVER`.
 */
export function playMove(s: RoomSnapshot, seatIdx: 0 | 1, payload: MovePayload, ctx: StepContext): StepResult {
  if (s.clock === null) return keep(s);
  const seat = s.seats[seatIdx];
  const turn = switchTurn(s.clock, ctx.now, seat?.latencyMs ?? 0);
  if (turn.flagged) return finish(playerOfSeat(otherIndex(seatIdx)), 'TIMEOUT');

  const move = { board: payload.macroIndex, cell: payload.microIndex };
  const next = applyMove(decodeGameState(s.game), move);
  const history = [...(s.history ?? []), moveCode(move)];
  const played: RoomSnapshot = { ...s, game: encodeGameState(next), seq: s.seq + 1, history, clock: turn.clock, botMoveAt: null };
  const accepted: InternalEffect = {
    kind: 'broadcast',
    event: {
      type: 'MOVE_ACCEPTED',
      move: payload,
      state: played.game,
      turn: next.player,
      clocks: remainingNow(turn.clock, ctx.now),
      sequence: played.seq,
    },
  };
  if (next.status === 'in_progress') return keep(played, accepted);
  const winner: Player | null = next.status === 'wonX' ? 1 : next.status === 'wonO' ? 2 : null;
  const over = finish(winner, 'WIN');
  return { snapshot: null, effects: [accepted, ...over.effects] };
}

/** Eventos de cliente já validados pelo Zod, exceto JOIN_ROOM (tratado no reducer). */
export function onClientEvent(
  s: RoomSnapshot,
  seatIdx: 0 | 1,
  conn: string,
  event: Exclude<ClientEvent, { type: 'JOIN_ROOM' }>,
  ctx: StepContext,
): StepResult {
  switch (event.type) {
    case 'READY':
      return onReady(s, seatIdx, conn, ctx);
    case 'SUBMIT_MOVE':
      return onSubmit(s, seatIdx, conn, event, ctx);
    case 'PING_SYNC':
      return keep(s, { kind: 'send', to: conn, event: { type: 'PONG_SYNC', serverTime: ctx.now } });
    case 'SURRENDER':
      if (s.status !== 'IN_PROGRESS' && s.status !== 'DISCONNECTED_GRACE_PERIOD') return errorTo(s, conn, 'OUT_OF_PHASE');
      return finish(playerOfSeat(otherIndex(seatIdx)), 'RESIGNATION');
  }
}
