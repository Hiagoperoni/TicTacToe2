import { describe, expect, it } from 'vitest';
import {
  DRIFT_TOLERANCE_MS,
  TIME_CONTROLS,
  chargedElapsed,
  flagDeadline,
  pauseClock,
  resumeClock,
  startClock,
  switchTurn,
} from '../src/clock/fischer';

describe('relógio Fischer autoritativo (SPEC-004 R4.5)', () => {
  it('controles de tempo do PRD §4.1 como dados', () => {
    expect(TIME_CONTROLS.bullet).toEqual({ baseMs: 60_000, incrementMs: 1_000 });
    expect(TIME_CONTROLS.competitive).toEqual({ baseMs: 300_000, incrementMs: 5_000 });
  });

  it('desconta o tempo do jogador da vez e soma o incremento', () => {
    const c0 = startClock(TIME_CONTROLS.blitz, 1, 1_000);
    const { clock, flagged } = switchTurn(c0, 11_000);
    expect(flagged).toBe(false);
    expect(clock.remaining[1]).toBe(120_000 - 10_000 + 2_000);
    expect(clock.active).toBe(2);
    expect(clock.turnStartedAt).toBe(11_000);
  });

  it('compensa L_oneway e usa o tempo do cliente só dentro da tolerância de drift', () => {
    expect(chargedElapsed(1_000, 100)).toBe(900);
    expect(chargedElapsed(1_000, 100, 950)).toBe(950);
    expect(chargedElapsed(1_000, 100, 900 - DRIFT_TOLERANCE_MS - 1)).toBe(900);
    expect(chargedElapsed(50, 100)).toBe(0);
  });

  it('bandeira: tempo esgotado marca flagged e nunca fica negativo', () => {
    const c0 = startClock(TIME_CONTROLS.bullet, 1, 0);
    const { clock, flagged } = switchTurn(c0, 70_000);
    expect(flagged).toBe(true);
    expect(clock.remaining[1]).toBe(0);
  });

  it('prazo da bandeira e pausa/retomada na desconexão', () => {
    const c0 = startClock(TIME_CONTROLS.bullet, 1, 0);
    expect(flagDeadline(c0)).toBe(60_000);
    const paused = pauseClock(c0, 20_000);
    expect(paused.remaining[1]).toBe(40_000);
    expect(paused.turnStartedAt).toBeNull();
    expect(flagDeadline(paused)).toBeNull();
    const resumed = resumeClock(paused, 50_000);
    expect(flagDeadline(resumed)).toBe(90_000);
  });
});
