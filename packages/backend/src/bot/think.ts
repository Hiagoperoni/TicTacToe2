/**
 * Tempo de reflexão do Ghost Bot (SPEC-008 §4.2 · base03 §6.3). Puro e determinístico:
 * gaussiana (Box-Muller) sobre o PRNG semeado + latência sintética, limitada pelo
 * relógio restante para o bot nunca perder por tempo de reflexão (invariante 4).
 */

import { createRng } from '@ttt/shared/ai/rng';
import { legalMoves, type GameState } from '@ttt/shared/domain';
import { GHOST_BOT_CONFIG, type GhostBotConfig } from './config';

/** Semente de uma jogada: mistura a semente da sala com a sequência (determinismo). */
export function moveSeed(roomSeed: number, seq: number): number {
  return (roomSeed ^ Math.imul(seq + 1, 0x9e3779b1)) >>> 0 || 1;
}

/** Complexidade 0..1: quantas jogadas legais existem, relativo à referência. */
export function complexity(state: GameState, cfg: GhostBotConfig = GHOST_BOT_CONFIG): number {
  return Math.min(1, legalMoves(state).length / cfg.complexityRefMoves);
}

export function thinkMs(state: GameState, remainingMs: number, seed: number, cfg: GhostBotConfig = GHOST_BOT_CONFIG): number {
  const rng = createRng(seed);
  const mean = cfg.meanMs.min + (cfg.meanMs.max - cfg.meanMs.min) * complexity(state, cfg);
  const u1 = Math.max(rng.next(), Number.EPSILON);
  const gauss = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rng.next());
  const latency = cfg.latencyMs.min + (cfg.latencyMs.max - cfg.latencyMs.min) * rng.next();
  const raw = mean + gauss * cfg.sdMs + latency;
  const cap = Math.max(0, Math.min(cfg.maxThinkMs, Math.floor(remainingMs * cfg.maxClockFraction)));
  const floor = Math.min(cfg.minThinkMs, cap);
  return Math.round(Math.min(cap, Math.max(floor, raw)));
}
