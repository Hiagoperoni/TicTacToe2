/** Números da run (SPEC-015 §2). Calibrar SÓ aqui; ver scripts/simulate-map.ts. */

import type { BattlePhase, EnemyId, FinishId, Greed, IslandRisk, RelicId, SheetId, StallId, StrikeKind, SupplyId } from '../contracts';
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
  aprendiz: { life: 120, phases: thrice(phase('shuffle', 4, 'iniciante')) },
  moinho: { life: 290, phases: thrice(phase('rotate', 4, 'casual')) },
  agiota: { life: 420, phases: thrice(phase('none', 0, 'casual')), greed: { steal: 3, brokeDamage: 1 }, interestFactor: 2 },
  apressado: { life: 280, phases: [phase('rush', 4, 'competitivo'), phase('rush', 3, 'competitivo'), phase('rush', 3, 'competitivo')] },
  espelho: { life: 1030, phases: [phase('echo', 4, 'casual'), phase('echo', 3, 'competitivo'), phase('echo', 3, 'competitivo')] },
  traca: { life: 270, phases: thrice(phase('nibble', 4, 'casual')) },
  carteiro: { life: 460, phases: thrice(phase('redirect', 3, 'casual')) },
  professora: { life: 310, phases: thrice(phase('none', 0, 'competitivo')), repeatDivisor: 2 },
  autor: { life: 1050, phases: [phase('erase', 5, 'casual'), phase('erase', 4, 'competitivo'), phase('erase', 4, 'competitivo')] },
};

/** Vencer o primeiro abre o segundo (SPEC-019 §2.1). */
export const RIVALS: readonly (readonly [EnemyId, EnemyId])[] = [['moinho', 'traca'], ['agiota', 'carteiro'], ['apressado', 'professora'], ['espelho', 'autor']];

/** Chefes que podem ser ilha em cada etapa (SPEC-023 §2.1). */
export const STAGE_BOSSES: readonly (readonly EnemyId[])[] = [['aprendiz'], ['moinho', 'traca', 'agiota', 'carteiro', 'apressado', 'professora'], ['espelho', 'autor']];

/** Lacaios e minibosses (SPEC-023 §2.3), por etapa. */
export const FOES = {
  minion: { life: [80, 140, 300], difficulty: ['iniciante', 'casual', 'casual'], headStart: 4, prize: 4 },
  /** `slower`: turnos a mais entre golpes; `steal`: ouro que o do Agiota leva. */
  elite: { life: [150, 260, 580], difficulty: 'casual', slower: 2, steal: 1, prize: 5 },
  boss: { prize: 8 },
  /** Vida do lacaio nas páginas em branco, em relação ao chefe. */
  pageMinion: 0.14,
} as const;

/** Ilha perigosa: chefe com mais vida e, em troca, mais ouro no miniboss. */
export const RISK: Readonly<Record<IslandRisk, { readonly life: number; readonly prize: number }>> = { calm: { life: 1, prize: 0 }, dangerous: { life: 1.2, prize: 3 } };

export const RUN_CONFIG = {
  flawless: 2,
  interestStep: 5,
  interestMax: 5,
  /** Cartas em cada loja, somando as duas bancas, e o máximo de uma banca. */
  shopSize: 5,
  stallMax: 4,
  maxTechniqueUses: 2,
  /** Técnicas diferentes que se pode ter. */
  techniqueSlots: 3,
  price: { technique: 5, upgrade: { 2: 4, 3: 6 }, sharpen: 5, heal: 4 },
  /** Chance relativa de cada tipo de carta dentro da banca. */
  weight: { relic: 4, technique: 2, upgrade: 3, sharpen: 2, finish: 2, supply: 2, heal: 1, sheet: 1 },
  /** Chance relativa de cada banca. */
  stallWeight: { novelty: 4, level: 3, care: 3, velha: 2, chain: 2, plays: 3 } satisfies Record<StallId, number>,
  /** Páginas em branco (SPEC-018 §2.3). */
  endless: { life: 600, lifeGrowth: 1.35, soonerEvery: 3 },
  /** Nenhum golpe especial chega em menos turnos que isto. */
  minStrikeEvery: 2,
} as const;

/** Combo afiado (SPEC-024 §2.2), por etapa. Calibrar com scripts/simulate-combo.ts. */
export const COMBO = {
  sharpAt: [1.4, 2.2, 3.5],
  /** Quanto uma carta ainda pode aumentar a força de um combo afiado. */
  maxGain: 0.1,
  /** Cartas entre as quais cada banca sorteia, no mínimo. */
  stallMin: 3,
} as const;

/** Preço conforme a força (SPEC-020 §2.4). Calibrar com scripts/simulate-items.ts. */
export const RELIC_PRICE: Readonly<Record<RelicId, number>> = {
  esquadro: 5, cantoneira: 5, emboscada: 5, brasa: 5, cicatriz: 5, miolo: 5, clipe: 5, margem: 5, cofrinho: 5, borracha: 5, ultimafolha: 5,
  regua: 5, lupa: 5, fita: 5, bilhete: 4, elastico: 5, carimbo: 5, grampeador: 5,
};
/** Etapa (0 a 2) em que a relíquia começa a aparecer. A Fita Adesiva anula o começo, onde pouco quadrante se perde. */
export const RELIC_STAGE: Readonly<Partial<Record<RelicId, number>>> = { fita: 1 };
export const FINISH_PRICE: Readonly<Record<FinishId, number>> = { verniz: 5, purpurina: 6, folhadeouro: 3, vegetal: 7 };
export const SUPPLY_PRICE: Readonly<Record<SupplyId, number>> = { cafe: 3, cola: 2, apontador: 3, mataborrao: 2, rascunho: 3 };
/** Preço de cada nível de folha; o tamanho da lista é o nível máximo (SPEC-023 §2.6). */
export const SHEET_PRICE: Readonly<Record<SheetId, readonly number[]>> = {
  straight: [5, 8], diagonal: [4, 5, 6], double: [3, 4, 5], execution: [4, 5, 6], velhaMult: [6, 9], velhaMax: [3, 4, 5], chainMult: [6, 9], chainStart: [4],
};
