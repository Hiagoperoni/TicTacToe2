import { describe, expect, it } from 'vitest';
import { transition, type RoomTrigger } from '../src/room/fsm';

describe('FSM da sala (SPEC-004 §3)', () => {
  const cases: ReadonlyArray<[Parameters<typeof transition>[0], RoomTrigger, ReturnType<typeof transition>]> = [
    ['WAITING_PLAYERS', 'SEATS_FILLED', 'READY_CHECK'],
    ['READY_CHECK', 'BOTH_READY', 'IN_PROGRESS'],
    ['READY_CHECK', 'READY_TIMEOUT', 'FINISHED'],
    ['READY_CHECK', 'SEAT_LEFT', 'WAITING_PLAYERS'],
    ['WAITING_PLAYERS', 'SEAT_LEFT', 'WAITING_PLAYERS'],
    ['IN_PROGRESS', 'DISCONNECT', 'DISCONNECTED_GRACE_PERIOD'],
    ['DISCONNECTED_GRACE_PERIOD', 'RESUME', 'IN_PROGRESS'],
    ['DISCONNECTED_GRACE_PERIOD', 'GRACE_EXPIRED', 'FINISHED'],
    ['IN_PROGRESS', 'GAME_ENDED', 'FINISHED'],
    ['DISCONNECTED_GRACE_PERIOD', 'GAME_ENDED', 'FINISHED'],
  ];

  it.each(cases)('%s --%s--> %s', (from, trigger, to) => {
    expect(transition(from, trigger)).toBe(to);
  });

  it('descarta gatilho fora de fase (null) e FINISHED é absorvente', () => {
    expect(transition('WAITING_PLAYERS', 'BOTH_READY')).toBeNull();
    expect(transition('IN_PROGRESS', 'SEATS_FILLED')).toBeNull();
    expect(transition('FINISHED', 'RESUME')).toBeNull();
    expect(transition('FINISHED', 'GAME_ENDED')).toBeNull();
  });
});
