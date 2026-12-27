/**
 * Registro de partida (SPEC-009 §2.2 · ADR-011): fonte única do replay, do PGN e do
 * link compartilhável. Só rótulos genéricos e o dia da partida (Zero-PII, base 07).
 */

import { z } from 'zod';
import type { Move, Player } from '../domain';
import type { OnlineResult } from './online-session';
import type { TimeControlId } from './time-control';
import type { VersusAction } from './versus';

export const MATCH_TERMINATIONS = ['line', 'deadlock', 'draw', 'time', 'resignation', 'abandon'] as const;
export const MatchTerminationSchema = z.enum(MATCH_TERMINATIONS);
export type MatchTermination = z.infer<typeof MatchTerminationSchema>;

export interface MatchEnding {
  readonly winner: Player | null;
  readonly termination: MatchTermination;
}

/** `shared`: veio de um link de replay (origem desconhecida); `puzzle`: solução de puzzle (SPEC-010). */
export type MatchKind = 'vs-ai' | 'local-2p' | 'online' | 'shared' | 'puzzle';

export interface MatchMeta {
  readonly kind: MatchKind;
  /** 'AAAA-MM-DD' — só o dia; `null` quando desconhecido (ex.: link de replay). */
  readonly date: string | null;
  readonly timeControl: TimeControlId | null;
  /** Rótulos genéricos ('Você', 'IA (Casual)', 'Bot', 'Oponente'): nunca nome real. */
  readonly x: string;
  readonly o: string;
}

export interface MatchRecord {
  /** `null` = posição inicial padrão. */
  readonly startFen: string | null;
  readonly moves: readonly Move[];
  /** `null` = partida inacabada. */
  readonly ending: MatchEnding | null;
  readonly meta: MatchMeta;
  /** Partida com poderes (SPEC-032 §5): é a fonte do replay; `moves` guarda só os lances. */
  readonly versus?: { readonly seed: number; readonly actions: readonly VersusAction[] };
}

const ONLINE_TERMINATION: Record<OnlineResult['reason'], MatchTermination> = {
  WIN: 'line',
  TIMEOUT: 'time',
  RESIGNATION: 'resignation',
  WO: 'abandon',
};

/** Resultado autoritativo do servidor ⇒ fim do registro. */
export function endingFromOnline(result: OnlineResult): MatchEnding {
  return { winner: result.winner, termination: ONLINE_TERMINATION[result.reason] };
}
