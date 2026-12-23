/** Números da run (SPEC-015 §2). Calibrar SÓ aqui; ver scripts/simulate-run.ts. */

import type { BattlePhase, EnemyId, FinishId, Greed, RelicId, StrikeKind, SupplyId } from '../contracts';
import type { Difficulty } from '../ai/difficulty';

export interface EnemyConfig {
  readonly life: number;
  readonly phases: readonly BattlePhase[];
  readonly greed?: Greed;
  /** Multiplica os juros (e o teto) pagos ao vencer. */
  readonly interestFactor?: number;
  /** Divide a Força de quem fecha do mesmo jeito duas vezes seguidas. */
  readonly repeatDivisor?: number;
}

const phase = (strike: StrikeKind, strikeEvery: number, difficulty: Difficulty): BattlePhase => ({ strike, strikeEvery, difficulty });
const thrice = (p: BattlePhase): readonly BattlePhase[] => [p, p, p];

export const ENEMIES: Readonly<Record<EnemyId, EnemyConfig>> = {
  aprendiz: { life: 90, phases: thrice(phase('none', 0, 'iniciante')) },
  moinho: { life: 220, phases: thrice(phase('rotate', 4, 'casual')) },
  agiota: { life: 300, phases: thrice(phase('none', 0, 'casual')), greed: { steal: 3, brokeDamage: 1 }, interestFactor: 2 },
  apressado: { life: 380, phases: [phase('rush', 4, 'competitivo'), phase('rush', 3, 'competitivo'), phase('rush', 3, 'competitivo')] },
  espelho: { life: 850, phases: [phase('echo', 4, 'casual'), phase('echo', 3, 'competitivo'), phase('echo', 3, 'competitivo')] },
  traca: { life: 200, phases: thrice(phase('nibble', 4, 'casual')) },
  carteiro: { life: 300, phases: thrice(phase('redirect', 3, 'casual')) },
  professora: { life: 380, phases: thrice(phase('none', 0, 'competitivo')), repeatDivisor: 2 },
  autor: { life: 800, phases: [phase('erase', 5, 'casual'), phase('erase', 4, 'competitivo'), phase('erase', 4, 'competitivo')] },
};

/** Quem pode vir em cada luta (SPEC-019 §2.1): vencer o primeiro abre o segundo. */
export const CAMPAIGN: readonly (readonly [EnemyId, EnemyId?])[] = [['aprendiz'], ['moinho', 'traca'], ['agiota', 'carteiro'], ['apressado', 'professora'], ['espelho', 'autor']];

export const RUN_CONFIG = {
  /** Prêmio de cada luta; daí em diante, nas páginas em branco, vale o último. */
  prizes: [8, 6, 7, 8, 8],
  flawless: 2,
  interestStep: 5,
  interestMax: 5,
  shopSize: 5,
  maxTechniqueUses: 2,
  price: { technique: 5, upgrade: { 2: 4, 3: 6 }, sharpen: 5 },
  /** Chance relativa de cada tipo de carta. */
  weight: { relic: 4, technique: 2, upgrade: 3, sharpen: 2, finish: 2, supply: 2 },
  /** Páginas em branco (SPEC-018 §2.3). */
  endless: { life: 600, lifeGrowth: 1.35, soonerEvery: 3 },
  /** Nenhum golpe especial chega em menos turnos que isto. */
  minStrikeEvery: 2,
} as const;

/** Preço conforme a força (SPEC-020 §2.4). Calibrar com scripts/simulate-items.ts. */
export const RELIC_PRICE: Readonly<Record<RelicId, number>> = {
  esquadro: 5, cantoneira: 5, emboscada: 5, brasa: 5, cicatriz: 5, miolo: 5, clipe: 5, margem: 5, cofrinho: 5, borracha: 5, ultimafolha: 5,
  regua: 5, lupa: 5, fita: 6, bilhete: 4, elastico: 5, carimbo: 5, grampeador: 5,
};
export const FINISH_PRICE: Readonly<Record<FinishId, number>> = { verniz: 5, purpurina: 6, folhadeouro: 3, vegetal: 7 };
export const SUPPLY_PRICE: Readonly<Record<SupplyId, number>> = { cafe: 3, cola: 2, apontador: 3, mataborrao: 2, rascunho: 3 };
