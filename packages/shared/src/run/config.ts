/** Números da run (SPEC-015 §2). Calibrar SÓ aqui; ver scripts/simulate-run.ts. */

import type { BattlePhase, EnemyId, Greed, StrikeKind } from '../contracts';
import type { Difficulty } from '../ai/difficulty';

export interface EnemyConfig {
  readonly life: number;
  readonly phases: readonly BattlePhase[];
  readonly greed?: Greed;
  /** Multiplica os juros (e o teto) pagos ao vencer. */
  readonly interestFactor?: number;
}

const phase = (strike: StrikeKind, strikeEvery: number, difficulty: Difficulty): BattlePhase => ({ strike, strikeEvery, difficulty });
const thrice = (p: BattlePhase): readonly BattlePhase[] => [p, p, p];

export const ENEMIES: Readonly<Record<EnemyId, EnemyConfig>> = {
  aprendiz: { life: 90, phases: thrice(phase('none', 0, 'iniciante')) },
  moinho: { life: 220, phases: thrice(phase('rotate', 4, 'casual')) },
  agiota: { life: 300, phases: thrice(phase('none', 0, 'casual')), greed: { steal: 3, brokeDamage: 1 }, interestFactor: 2 },
  apressado: { life: 380, phases: [phase('rush', 4, 'competitivo'), phase('rush', 3, 'competitivo'), phase('rush', 3, 'competitivo')] },
  espelho: { life: 850, phases: [phase('echo', 4, 'casual'), phase('echo', 3, 'competitivo'), phase('echo', 3, 'competitivo')] },
};

export const RUN_CONFIG = {
  /** Prêmio de cada luta; daí em diante, nas páginas em branco, vale o último. */
  prizes: [8, 6, 7, 8, 8],
  flawless: 2,
  interestStep: 5,
  interestMax: 5,
  shopSize: 4,
  maxTechniqueUses: 2,
  price: { relic: 5, technique: 5, upgrade: { 2: 4, 3: 6 }, sharpen: 5 },
  /** Chance relativa de cada tipo de carta. */
  weight: { relic: 4, technique: 2, upgrade: 3, sharpen: 2 },
  /** Páginas em branco (SPEC-018 §2.3). */
  endless: { life: 600, lifeGrowth: 1.35, soonerEvery: 3 },
  /** Nenhum golpe especial chega em menos turnos que isto. */
  minStrikeEvery: 2,
} as const;
