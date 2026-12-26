/**
 * Estado serializável da sala (SPEC-004 §1.5 · ADR-009 §4). JSON puro: sobrevive à
 * hibernação do Durable Object. Zero-PII: só ids opacos.
 */

import type { GameStatePayload, RoomStatus, ServerEvent } from '@ttt/shared/contracts';
import { encodeGameState } from '@ttt/shared/contracts';
import { createInitialState, type Player } from '@ttt/shared/domain';
import { TIME_CONTROLS, remainingNow, type ClockState, type TimeControlId } from '../clock/fischer';
import type { ConnectionId, RoomEffect } from '../ports';

/** Prazos da sala como dados (SPEC-004 §2.5 e §3). */
export const ROOM_TIMINGS = {
  readyCheckMs: 10_000,
  graceMs: 30_000,
  resumeTokenTtlMs: 2 * 60 * 60 * 1_000,
  /** SPEC-008: prazo para o humano chegar à sala que o lobby criou com o bot. */
  botRoomJoinMs: 30_000,
} as const;

export interface Seat {
  /** SPEC-008: `bot` = Ghost Bot da sala. Ausente (snapshot antigo) ⇒ humano. */
  readonly kind?: 'human' | 'bot';
  readonly playerId: string;
  readonly connectionId: ConnectionId | null;
  readonly ready: boolean;
  /** L_oneway estimado (SPEC-004 §9: 0 até o protocolo levar o RTT). */
  readonly latencyMs: number;
}

/** Índice 0 = jogador 1 (X), índice 1 = jogador 2 (O). */
export type Seats = readonly [Seat | null, Seat | null];

export interface RoomSnapshot {
  readonly roomId: string;
  readonly timeControl: TimeControlId;
  readonly status: RoomStatus;
  readonly seats: Seats;
  readonly game: GameStatePayload;
  readonly seq: number;
  readonly clock: ClockState | null;
  readonly readyDeadline: number | null;
  readonly graceDeadline: number | null;
  /** SPEC-008: semente do Ghost Bot (`null`/ausente = sala só de humanos). */
  readonly botSeed?: number | null;
  /** SPEC-008: instante em que o bot joga (entregue pelo alarme único). */
  readonly botMoveAt?: number | null;
  /** SPEC-009: códigos (`moveCode`) das jogadas aceitas; ausente em salas antigas = []. */
  readonly history?: readonly number[];
}

/** Efeito interno: o engine assina o token (async) e envia `SESSION_ISSUED`. */
export type InternalEffect =
  | RoomEffect
  | { readonly kind: 'issue-token'; readonly to: ConnectionId; readonly player: Player; readonly playerId: string }
  /** SPEC-008: o engine consulta o cérebro do bot e reinjeta `bot-move`. */
  | { readonly kind: 'bot-think' };

export function createRoom(roomId: string, timeControl: TimeControlId): RoomSnapshot {
  return {
    roomId,
    timeControl,
    status: 'WAITING_PLAYERS',
    seats: [null, null],
    game: encodeGameState(createInitialState()),
    seq: 0,
    clock: null,
    readyDeadline: null,
    graceDeadline: null,
  };
}

/** Playerid fixo do assento do bot (opaco; nunca vira token). */
export const BOT_PLAYER_ID = 'ghost-bot';

export const isBotSeat = (seat: Seat | null | undefined): boolean => seat?.kind === 'bot';

/** Sala criada pelo lobby já com o Ghost Bot sentado e pronto (SPEC-008 §4.2). */
export function createBotRoom(roomId: string, timeControl: TimeControlId, seed: number, now: number): RoomSnapshot {
  const bot: Seat = { kind: 'bot', playerId: BOT_PLAYER_ID, connectionId: null, ready: true, latencyMs: 0 };
  return {
    ...createRoom(roomId, timeControl),
    seats: [null, bot],
    botSeed: seed,
    botMoveAt: null,
    readyDeadline: now + ROOM_TIMINGS.botRoomJoinMs, // humano não veio ⇒ sala expira (purge)
  };
}

export const playerOfSeat = (index: number): Player => (index === 0 ? 1 : 2);
export const otherIndex = (index: number): 0 | 1 => (index === 0 ? 1 : 0);

export function seatIndexBy(s: RoomSnapshot, match: (seat: Seat) => boolean): 0 | 1 | -1 {
  if (s.seats[0] !== null && match(s.seats[0])) return 0;
  if (s.seats[1] !== null && match(s.seats[1])) return 1;
  return -1;
}

export function withSeat(seats: Seats, index: 0 | 1, seat: Seat | null): Seats {
  return index === 0 ? [seat, seats[1]] : [seats[0], seat];
}

export function snapshotEvent(s: RoomSnapshot, now: number): ServerEvent {
  const base = TIME_CONTROLS[s.timeControl].baseMs;
  return {
    type: 'ROOM_STATE_SNAPSHOT',
    roomId: s.roomId,
    state: s.game,
    turn: s.game.player,
    clocks: s.clock === null ? { p1: base, p2: base } : remainingNow(s.clock, now),
    sequence: s.seq,
    status: s.status,
    history: [...(s.history ?? [])],
  };
}
