/**
 * Reducer da sala (SPEC-004 §3 · ADR-009 §2): entrada já verificada ⇒ novo snapshot +
 * efeitos. Síncrono e puro — tempo e sorteio chegam pelo contexto; o alarme único é
 * sempre recalculado no fim (R4.10).
 */

import type { ClientEvent } from '@ttt/shared/contracts';
import { flagDeadline, pauseClock, resumeClock } from '../clock/fischer';
import type { ConnectionId, RoomEffect } from '../ports';
import type { Move } from '@ttt/shared/domain';
import { botDue, onBotMove, scheduleBot } from './bot-turn';
import { transition } from './fsm';
import { finish, keep, onClientEvent, type StepContext, type StepResult } from './play';
import {
  ROOM_TIMINGS,
  otherIndex,
  playerOfSeat,
  isBotSeat,
  seatIndexBy,
  snapshotEvent,
  withSeat,
  type InternalEffect,
  type RoomSnapshot,
  type Seat,
} from './snapshot';

export type RoomInput =
  | { readonly kind: 'join'; readonly conn: ConnectionId; readonly playerId: string; readonly resumed: boolean }
  | { readonly kind: 'client'; readonly conn: ConnectionId; readonly event: Exclude<ClientEvent, { type: 'JOIN_ROOM' }> }
  | { readonly kind: 'close'; readonly conn: ConnectionId }
  | { readonly kind: 'alarm' }
  /** SPEC-008: jogada escolhida pelo cérebro do bot (efeito `bot-think`). */
  | { readonly kind: 'bot-move'; readonly move: Move };

/** Assento ocupado por alguém presente: humano conectado ou o Ghost Bot (SPEC-008). */
const present = (seat: Seat | null | undefined): boolean => Boolean(seat?.connectionId) || isBotSeat(seat);

const refuse = (s: RoomSnapshot, conn: ConnectionId, code: string): StepResult =>
  keep(s, { kind: 'send', to: conn, event: { type: 'ERROR', code } }, { kind: 'close', to: conn, code: 1008 });

function onJoin(s: RoomSnapshot, conn: ConnectionId, playerId: string, resumed: boolean, ctx: StepContext): StepResult {
  const idx = seatIndexBy(s, (seat) => seat.playerId === playerId);
  if (idx !== -1) {
    const seat = s.seats[idx];
    if (seat === null) return refuse(s, conn, 'UNKNOWN_PLAYER');
    const effects: InternalEffect[] = [];
    if (seat.connectionId !== null && seat.connectionId !== conn) effects.push({ kind: 'close', to: seat.connectionId, code: 1000 });
    let next: RoomSnapshot = { ...s, seats: withSeat(s.seats, idx, { ...seat, connectionId: conn }) };
    const other = next.seats[otherIndex(idx)];
    if (s.status === 'DISCONNECTED_GRACE_PERIOD' && present(other)) {
      const status = transition(s.status, 'RESUME');
      if (status !== null && next.clock !== null) {
        next = { ...next, status, graceDeadline: null, clock: resumeClock(next.clock, ctx.now) };
        if (other?.connectionId) {
          effects.push({ kind: 'send', to: other.connectionId, event: { type: 'OPPONENT_STATUS', status: 'RECONNECTED', graceMs: 0 } });
        }
      }
    }
    if (next.status === 'IN_PROGRESS' || next.status === 'DISCONNECTED_GRACE_PERIOD') {
      effects.push({ kind: 'issue-token', to: conn, player: playerOfSeat(idx), playerId });
    }
    effects.push({ kind: 'send', to: conn, event: snapshotEvent(next, ctx.now) });
    return keep(next, ...effects);
  }
  if (resumed) return refuse(s, conn, 'UNKNOWN_PLAYER');
  const free = s.seats[0] === null ? 0 : s.seats[1] === null ? 1 : -1;
  if (s.status !== 'WAITING_PLAYERS' || free === -1) return refuse(s, conn, 'ROOM_FULL');
  const seats = withSeat(s.seats, free, { playerId, connectionId: conn, ready: false, latencyMs: 0 });
  if (seats[0] === null || seats[1] === null) {
    const waiting = { ...s, seats };
    return keep(waiting, { kind: 'send', to: conn, event: snapshotEvent(waiting, ctx.now) });
  }
  const status = transition(s.status, 'SEATS_FILLED') ?? s.status;
  const filled: RoomSnapshot = { ...s, seats, status, readyDeadline: ctx.now + ROOM_TIMINGS.readyCheckMs };
  return keep(filled, { kind: 'broadcast', event: snapshotEvent(filled, ctx.now) });
}

function onClose(s: RoomSnapshot, conn: ConnectionId, ctx: StepContext): StepResult {
  const idx = seatIndexBy(s, (seat) => seat.connectionId === conn);
  const seat = idx === -1 ? null : s.seats[idx];
  if (idx === -1 || seat === null) return keep(s);
  if (s.status === 'WAITING_PLAYERS' || s.status === 'READY_CHECK') {
    const status = transition(s.status, 'SEAT_LEFT') ?? s.status;
    const remaining = s.seats[otherIndex(idx)];
    const left: RoomSnapshot = {
      ...s,
      status,
      // sala do bot sem o humano: volta a expirar se ele não retornar (SPEC-008)
      readyDeadline: isBotSeat(remaining) ? ctx.now + ROOM_TIMINGS.botRoomJoinMs : null,
      seats: withSeat(withSeat(s.seats, idx, null), otherIndex(idx), remaining === null ? null : { ...remaining, ready: isBotSeat(remaining) }),
    };
    return keep(left, { kind: 'broadcast', event: snapshotEvent(left, ctx.now) });
  }
  const seats = withSeat(s.seats, idx, { ...seat, connectionId: null });
  if (s.status === 'DISCONNECTED_GRACE_PERIOD') return keep({ ...s, seats });
  const status = transition(s.status, 'DISCONNECT');
  if (status === null || s.clock === null) return keep({ ...s, seats });
  const paused: RoomSnapshot = {
    ...s,
    seats,
    status,
    clock: pauseClock(s.clock, ctx.now),
    graceDeadline: ctx.now + ROOM_TIMINGS.graceMs,
  };
  const other = seats[otherIndex(idx)];
  const notify: InternalEffect[] = other?.connectionId
    ? [{ kind: 'send', to: other.connectionId, event: { type: 'OPPONENT_STATUS', status: 'DISCONNECTED', graceMs: ROOM_TIMINGS.graceMs } }]
    : [];
  return keep(paused, ...notify);
}

function onAlarm(s: RoomSnapshot, ctx: StepContext): StepResult {
  if ((s.status === 'READY_CHECK' || s.status === 'WAITING_PLAYERS') && s.readyDeadline !== null && s.readyDeadline <= ctx.now) {
    const closes: InternalEffect[] = s.seats.flatMap((seat) =>
      seat?.connectionId ? [{ kind: 'close', to: seat.connectionId, code: 1000 } as const] : [],
    );
    return { snapshot: null, effects: [{ kind: 'broadcast', event: { type: 'ERROR', code: 'READY_TIMEOUT' } }, ...closes, { kind: 'purge' }] };
  }
  if (s.status === 'DISCONNECTED_GRACE_PERIOD' && s.graceDeadline !== null && s.graceDeadline <= ctx.now) {
    const online = [0, 1].filter((i) => present(s.seats[i]));
    return finish(online.length === 1 ? playerOfSeat(online[0] as number) : null, 'WO');
  }
  const flag = s.status === 'IN_PROGRESS' && s.clock !== null ? flagDeadline(s.clock) : null;
  if (s.clock !== null && flag !== null && flag <= ctx.now) {
    return finish(s.clock.active === 1 ? 2 : 1, 'TIMEOUT');
  }
  if (botDue(s, ctx.now)) return keep(s, { kind: 'bot-think' });
  return keep(s);
}

/** Próximo instante que exige o alarme (o mais próximo dos prazos ativos). */
export function nextAlarm(s: RoomSnapshot | null): number | null {
  if (s === null) return null;
  const flag = s.status === 'IN_PROGRESS' && s.clock !== null ? flagDeadline(s.clock) : null;
  const candidates = [s.readyDeadline, s.graceDeadline, flag, s.botMoveAt ?? null].filter((t): t is number => t !== null);
  return candidates.length === 0 ? null : Math.min(...candidates);
}

export function reduce(s: RoomSnapshot, input: RoomInput, ctx: StepContext): StepResult {
  let result: StepResult;
  switch (input.kind) {
    case 'join':
      result = onJoin(s, input.conn, input.playerId, input.resumed, ctx);
      break;
    case 'close':
      result = onClose(s, input.conn, ctx);
      break;
    case 'alarm':
      result = onAlarm(s, ctx);
      break;
    case 'bot-move':
      result = onBotMove(s, input.move, ctx);
      break;
    case 'client': {
      const idx = seatIndexBy(s, (seat) => seat.connectionId === input.conn);
      result =
        idx === -1
          ? input.event.type === 'PING_SYNC'
            ? keep(s, { kind: 'send', to: input.conn, event: { type: 'PONG_SYNC', serverTime: ctx.now } })
            : keep(s, { kind: 'send', to: input.conn, event: { type: 'ERROR', code: 'NOT_JOINED' } })
          : onClientEvent(s, idx, input.conn, input.event, ctx);
    }
  }
  const snapshot = scheduleBot(result.snapshot, ctx);
  const schedule: RoomEffect = { kind: 'schedule', at: nextAlarm(snapshot) };
  return { snapshot, effects: [...result.effects, schedule] };
}
