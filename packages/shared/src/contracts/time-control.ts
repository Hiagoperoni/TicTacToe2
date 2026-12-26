/**
 * Catálogo único dos modos de tempo (SPEC-008 §2.1 · PRD §4.1). Vive em `shared`
 * porque frontend (seletor, relógio) e backend (Fischer, rota, lobby) o usam.
 */

import { z } from 'zod';

export interface TimeControl {
  readonly baseMs: number;
  readonly incrementMs: number;
}

/** Bullet 60+1, Blitz 120+2, Rápido 180+3, Competitivo 300+5. */
export const TIME_CONTROLS = {
  bullet: { baseMs: 60_000, incrementMs: 1_000 },
  blitz: { baseMs: 120_000, incrementMs: 2_000 },
  rapid: { baseMs: 180_000, incrementMs: 3_000 },
  competitive: { baseMs: 300_000, incrementMs: 5_000 },
} as const satisfies Record<string, TimeControl>;

export type TimeControlId = keyof typeof TIME_CONTROLS;

export const TIME_CONTROL_IDS = Object.keys(TIME_CONTROLS) as readonly TimeControlId[];

export const TimeControlIdSchema = z.enum(['bullet', 'blitz', 'rapid', 'competitive']);

export const DEFAULT_TIME_CONTROL: TimeControlId = 'blitz';

export function isTimeControl(value: unknown): value is TimeControlId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(TIME_CONTROLS, value);
}
