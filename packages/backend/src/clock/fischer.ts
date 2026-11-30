/**
 * Relógio Fischer autoritativo (SPEC-004 R4.5 · PRD §4.1). Funções puras com tempo
 * injetado; o servidor é a única fonte de verdade — `clientTime` só é aceito
 * dentro da tolerância de drift.
 */

import type { Player } from '@ttt/shared/domain';

export interface TimeControl {
  readonly baseMs: number;
  readonly incrementMs: number;
}

/** Modos do PRD §4.1 como dados (Bullet 60+1, Blitz 120+2, Rápido 180+3, Competitivo 300+5). */
export const TIME_CONTROLS = {
  bullet: { baseMs: 60_000, incrementMs: 1_000 },
  blitz: { baseMs: 120_000, incrementMs: 2_000 },
  rapid: { baseMs: 180_000, incrementMs: 3_000 },
  competitive: { baseMs: 300_000, incrementMs: 5_000 },
} as const satisfies Record<string, TimeControl>;

export type TimeControlId = keyof typeof TIME_CONTROLS;

export const DRIFT_TOLERANCE_MS = 200;

export interface ClockState {
  readonly remaining: Readonly<Record<Player, number>>;
  readonly active: Player;
  /** `null` = relógio pausado (desconexão). */
  readonly turnStartedAt: number | null;
  readonly incrementMs: number;
}

export function startClock(control: TimeControl, first: Player, now: number): ClockState {
  return { remaining: { 1: control.baseMs, 2: control.baseMs }, active: first, turnStartedAt: now, incrementMs: control.incrementMs };
}

/** Tempo cobrado: Δservidor − L_oneway, ou o Δ do cliente se estiver dentro do drift tolerado. */
export function chargedElapsed(serverElapsed: number, latencyMs: number, clientElapsed?: number): number {
  const server = Math.max(0, serverElapsed - latencyMs);
  if (clientElapsed === undefined || !Number.isFinite(clientElapsed)) return server;
  return Math.abs(server - clientElapsed) <= DRIFT_TOLERANCE_MS ? Math.max(0, clientElapsed) : server;
}

/** Encerra o turno do jogador ativo: desconta, aplica incremento e passa a vez. */
export function switchTurn(
  clock: ClockState,
  now: number,
  latencyMs = 0,
  clientElapsed?: number,
): { readonly clock: ClockState; readonly flagged: boolean } {
  const started = clock.turnStartedAt ?? now;
  const spent = chargedElapsed(now - started, latencyMs, clientElapsed);
  const left = clock.remaining[clock.active] - spent;
  if (left <= 0) {
    return { clock: { ...clock, remaining: { ...clock.remaining, [clock.active]: 0 } }, flagged: true };
  }
  const next: Player = clock.active === 1 ? 2 : 1;
  return {
    clock: {
      ...clock,
      remaining: { ...clock.remaining, [clock.active]: left + clock.incrementMs },
      active: next,
      turnStartedAt: now,
    },
    flagged: false,
  };
}

/** Instante em que o jogador ativo perde por tempo; `null` se pausado. */
export function flagDeadline(clock: ClockState): number | null {
  return clock.turnStartedAt === null ? null : clock.turnStartedAt + clock.remaining[clock.active];
}

export function pauseClock(clock: ClockState, now: number): ClockState {
  if (clock.turnStartedAt === null) return clock;
  const left = Math.max(0, clock.remaining[clock.active] - (now - clock.turnStartedAt));
  return { ...clock, remaining: { ...clock.remaining, [clock.active]: left }, turnStartedAt: null };
}

export function resumeClock(clock: ClockState, now: number): ClockState {
  return clock.turnStartedAt === null ? { ...clock, turnStartedAt: now } : clock;
}

/** Tempo restante de cada lado neste instante (para snapshots). */
export function remainingNow(clock: ClockState, now: number): { readonly p1: number; readonly p2: number } {
  const live = clock.turnStartedAt === null ? 0 : now - clock.turnStartedAt;
  const active = Math.max(0, clock.remaining[clock.active] - live);
  return {
    p1: clock.active === 1 ? active : clock.remaining[1],
    p2: clock.active === 2 ? active : clock.remaining[2],
  };
}
