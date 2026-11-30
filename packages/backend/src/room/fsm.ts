/**
 * Máquina de estados da sala (SPEC-004 §3). Tabela pura: (fase, gatilho) ⇒ fase
 * ou `null` (gatilho fora de fase é descartado sem alterar estado — R4.2).
 */

import type { RoomStatus } from '@ttt/shared/contracts';

export type RoomTrigger =
  | 'SEATS_FILLED'
  | 'BOTH_READY'
  | 'READY_TIMEOUT'
  | 'SEAT_LEFT'
  | 'DISCONNECT'
  | 'RESUME'
  | 'GRACE_EXPIRED'
  | 'GAME_ENDED';

const TABLE: Readonly<Record<RoomStatus, Partial<Record<RoomTrigger, RoomStatus>>>> = {
  WAITING_PLAYERS: { SEATS_FILLED: 'READY_CHECK', SEAT_LEFT: 'WAITING_PLAYERS' },
  READY_CHECK: { BOTH_READY: 'IN_PROGRESS', READY_TIMEOUT: 'FINISHED', SEAT_LEFT: 'WAITING_PLAYERS' },
  IN_PROGRESS: { DISCONNECT: 'DISCONNECTED_GRACE_PERIOD', GAME_ENDED: 'FINISHED' },
  DISCONNECTED_GRACE_PERIOD: { RESUME: 'IN_PROGRESS', GRACE_EXPIRED: 'FINISHED', GAME_ENDED: 'FINISHED' },
  FINISHED: {},
};

export function transition(from: RoomStatus, trigger: RoomTrigger): RoomStatus | null {
  return TABLE[from][trigger] ?? null;
}
