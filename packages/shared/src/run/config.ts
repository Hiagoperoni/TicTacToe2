/** Números da run (SPEC-015 §2). Calibrar SÓ aqui; ver scripts/simulate-run.ts. */

import type { BattlePhase, EnemyId, StrikeKind } from '../contracts';
import type { Difficulty } from '../ai/difficulty';

export interface EnemyConfig {
  readonly life: number;
  readonly phases: readonly BattlePhase[];
}

const phase = (strike: StrikeKind, strikeEvery: number, difficulty: Difficulty): BattlePhase => ({ strike, strikeEvery, difficulty });
const thrice = (p: BattlePhase): readonly BattlePhase[] => [p, p, p];

export const ENEMIES: Readonly<Record<EnemyId, EnemyConfig>> = {
  aprendiz: { life: 90, phases: thrice(phase('none', 0, 'iniciante')) },
  sentinela: { life: 180, phases: thrice(phase('none', 0, 'casual')) },
  moinho: { life: 300, phases: thrice(phase('rotate', 4, 'casual')) },
  moinho2: { life: 450, phases: thrice(phase('rotate', 3, 'competitivo')) },
  espelho: { life: 600, phases: [phase('invert', 4, 'casual'), phase('invert', 3, 'competitivo'), phase('invert', 3, 'competitivo')] },
};

export const RUN_CONFIG = {
  /** Prêmio das lutas 1 a 4; a 5ª encerra a run. */
  prizes: [8, 6, 7, 8],
  flawless: 2,
  interestStep: 5,
  interestMax: 5,
  shopSize: 4,
  maxTechniqueUses: 2,
  price: { relic: 5, technique: 4, upgrade: { 2: 4, 3: 6 }, sharpen: 5 },
  /** Chance relativa de cada tipo de carta. */
  weight: { relic: 4, technique: 2, upgrade: 3, sharpen: 2 },
} as const;
