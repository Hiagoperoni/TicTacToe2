/**
 * Relógios exibidos na partida online (SPEC-008 R8.5 · A3). Puro: interpola a partir
 * do último valor autoritativo (`clocks` + `clocksAt`) sem inventar tempo — só o lado
 * que o servidor está cobrando desconta, e nada corre fora de `IN_PROGRESS`.
 */

import type { OnlineSnapshot } from '@ttt/shared/contracts';
import type { Player } from '@ttt/shared/domain';

export const CLOCK_DISPLAY = {
  /** Abaixo disto o relógio entra em alerta e mostra décimos. */
  lowTimeMs: 10_000,
  /** Intervalo de redesenho do relógio na tela. */
  tickMs: 100,
} as const;

type ClockInput = Pick<OnlineSnapshot, 'clocks' | 'clocksAt' | 'status' | 'turn' | 'pending' | 'myPlayer' | 'result'>;

/** Lado que o servidor está cobrando agora (a otimista ainda não trocou a vez lá). */
export function chargedSide(s: ClockInput): Player | null {
  if (s.status !== 'IN_PROGRESS' || s.result !== null) return null;
  return s.pending === 'awaiting-server' && s.myPlayer !== null ? s.myPlayer : s.turn;
}

export function liveClocks(s: ClockInput, now: number): { readonly p1: number; readonly p2: number } {
  const active = chargedSide(s);
  const elapsed = Math.max(0, now - s.clocksAt);
  const live = (p: Player, ms: number) => Math.max(0, active === p ? ms - elapsed : ms);
  return { p1: live(1, s.clocks.p1), p2: live(2, s.clocks.p2) };
}

/** `m:ss`; abaixo do alerta, `s.d` (ex.: `9.4`). */
export function formatClock(ms: number): string {
  const safe = Math.max(0, ms);
  if (safe < CLOCK_DISPLAY.lowTimeMs) return (Math.floor(safe / 100) / 10).toFixed(1);
  const total = Math.ceil(safe / 1_000);
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

export const isLowTime = (ms: number): boolean => ms < CLOCK_DISPLAY.lowTimeMs;
