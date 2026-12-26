import { describe, expect, it } from 'vitest';
import type { OnlineSnapshot } from '@ttt/shared/contracts';
import { chargedSide, formatClock, isLowTime, liveClocks } from '../../src/ui/clock-display';

type In = Parameters<typeof liveClocks>[0];
const base: In = {
  clocks: { p1: 60_000, p2: 50_000 },
  clocksAt: 1_000,
  status: 'IN_PROGRESS',
  turn: 1,
  pending: 'idle',
  myPlayer: 1,
  result: null,
};
const at = (over: Partial<OnlineSnapshot>, now: number) => liveClocks({ ...base, ...over }, now);

describe('relógios da partida online (SPEC-008 A3)', () => {
  it('só o lado cobrado desconta, a partir de clocksAt', () => {
    expect(at({}, 4_000)).toEqual({ p1: 57_000, p2: 50_000 });
    expect(at({ turn: 2 }, 4_000)).toEqual({ p1: 60_000, p2: 47_000 });
  });

  it('jogada otimista pendente: o servidor ainda cobra o meu lado', () => {
    expect(chargedSide({ ...base, turn: 2, pending: 'awaiting-server' })).toBe(1);
    expect(at({ turn: 2, pending: 'awaiting-server' }, 2_000)).toEqual({ p1: 59_000, p2: 50_000 });
  });

  it('nunca negativo; congela na graça, no fim e antes do jogo', () => {
    expect(at({}, 999_999).p1).toBe(0);
    for (const status of ['DISCONNECTED_GRACE_PERIOD', 'FINISHED', 'READY_CHECK', 'WAITING_PLAYERS'] as const) {
      expect(at({ status }, 30_000)).toEqual({ p1: 60_000, p2: 50_000 });
    }
    expect(at({ result: { winner: 1, reason: 'WIN' } }, 30_000)).toEqual({ p1: 60_000, p2: 50_000 });
    expect(at({}, 0)).toEqual({ p1: 60_000, p2: 50_000 }); // relógio local atrás de clocksAt
  });

  it('formatação m:ss e décimos no alerta', () => {
    expect(formatClock(125_000)).toBe('2:05');
    expect(formatClock(60_000)).toBe('1:00');
    expect(formatClock(10_000)).toBe('0:10');
    expect(formatClock(9_460)).toBe('9.4');
    expect(formatClock(-5)).toBe('0.0');
    expect(isLowTime(9_999)).toBe(true);
    expect(isLowTime(10_000)).toBe(false);
  });
});
