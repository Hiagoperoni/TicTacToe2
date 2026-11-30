/**
 * Limites de rede (SPEC-004 R4.6 · PRD §7.2). Funções puras com tempo injetado.
 * Nada aqui guarda IP: o chamador usa uma chave opaca e o estado é volátil.
 */

import type { CloseCode } from '../ports';

export const LIMITS = {
  maxFrameBytes: 16 * 1024,
  messagesPerSecond: 10,
  connectionsPerSecondPerIp: 5,
  windowMs: 1_000,
} as const;

const encoder = new TextEncoder();

/** `null` = frame aceito; `1009` = grande demais. Mede bytes UTF-8. */
export function checkFrame(raw: string): Extract<CloseCode, 1009> | null {
  if (raw.length * 3 <= LIMITS.maxFrameBytes) return null; // nem no pior caso UTF-8 estoura
  return encoder.encode(raw).byteLength > LIMITS.maxFrameBytes ? 1009 : null;
}

export interface RateWindow {
  readonly hits: readonly number[];
}

export function createRateWindow(): RateWindow {
  return { hits: [] };
}

/** Janela deslizante de `LIMITS.windowMs`: registra o evento se couber no limite. */
export function hit(window: RateWindow, now: number, limit: number): { readonly allowed: boolean; readonly window: RateWindow } {
  const recent = window.hits.filter((t) => now - t < LIMITS.windowMs);
  if (recent.length >= limit) return { allowed: false, window: { hits: recent } };
  return { allowed: true, window: { hits: [...recent, now] } };
}
