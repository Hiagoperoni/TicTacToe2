/** Contrato da ranqueada (SPEC-034 · ADR-023): um perfil por regra, com pontos, elo e proteção. */

import { z } from 'zod';
import type { RuleSet } from './versus';

export const TIER_IDS = ['paper', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'last'] as const;
export type TierId = (typeof TIER_IDS)[number];
export type Division = 1 | 2 | 3;

export type RankedOutcome = 'win' | 'loss' | 'draw';

/** Força de alguém no Glicko-2, na escala à mostra (1500 = começo). */
export interface Rating {
  readonly points: number;
  /** Incerteza: cai jogando, cresce parado. */
  readonly deviation: number;
  readonly volatility: number;
}

const count = z.number().int().min(0);

export const RankedProfileSchema = z.object({
  points: z.number().min(100).max(4_000),
  deviation: z.number().min(1).max(350),
  volatility: z.number().min(0.001).max(1),
  wins: count,
  losses: count,
  draws: count,
  /** Degrau de 0 (Papel III) a 18 (Último X); `null` até o fim da classificação. */
  rank: count.max(18).nullable(),
  best: count.max(18).nullable(),
  /** Partidas em que ainda não se cai de elo. */
  shield: count.max(3),
  /** Dia da última partida, em dias desde 1970; `null` = nunca jogou. */
  lastDay: count.nullable(),
  /** As últimas partidas, da mais nova para a mais velha. */
  recent: z.array(z.object({ outcome: z.enum(['win', 'loss', 'draw']), delta: z.number().int(), points: z.number().int() }).readonly()).max(10).readonly(),
});
export type RankedProfile = Readonly<z.infer<typeof RankedProfileSchema>>;

export type RankMove = 'placing' | 'placed' | 'tier-up' | 'division-up' | 'stay' | 'shielded' | 'division-down' | 'tier-down';

/** O que uma partida mudou. */
export interface RankedChange {
  readonly outcome: RankedOutcome;
  readonly before: RankedProfile;
  readonly after: RankedProfile;
  /** Diferença dos pontos à mostra. */
  readonly delta: number;
  readonly move: RankMove;
  /** O bot não dá mais pontos a partir daqui. */
  readonly capped: boolean;
}

/** De onde vêm os perfis: hoje o aparelho; com o servidor no ar, ele. */
export interface RankedPort {
  readonly load: (rules: RuleSet) => RankedProfile;
  readonly save: (rules: RuleSet, profile: RankedProfile) => void;
}
