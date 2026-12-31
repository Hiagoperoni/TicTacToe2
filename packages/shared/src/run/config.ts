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
  aprendiz: { life: 150, phases: thrice(phase('shuffle', 4, 'iniciante')) },
  moinho: { life: 340, phases: thrice(phase('rotate', 4, 'casual')) },
  agiota: { life: 280, phases: thrice(phase('none', 0, 'casual')), greed: { steal: 3, brokeDamage: 1 }, interestFactor: 2 },
  apressado: { life: 280, phases: [phase('rush', 4, 'competitivo'), phase('rush', 3, 'competitivo'), phase('rush', 3, 'competitivo')] },
  espelho: { life: 800, phases: [phase('echo', 4, 'casual'), phase('echo', 3, 'competitivo'), phase('echo', 3, 'competitivo')] },
  traca: { life: 285, phases: thrice(phase('nibble', 4, 'casual')) },
  carteiro: { life: 410, phases: thrice(phase('redirect', 3, 'casual')) },
  professora: { life: 270, phases: thrice(phase('none', 0, 'competitivo')), repeatDivisor: 1.5 },
  autor: { life: 760, phases: [phase('erase', 6, 'casual'), phase('erase', 5, 'competitivo'), phase('erase', 5, 'competitivo')] },
  gato: { life: 150, phases: thrice(phase('paw', 4, 'iniciante')) },
  panela: { life: 340, phases: thrice(phase('bomb', 5, 'casual')) },
  diario: { life: 350, phases: thrice(phase('lock', 4, 'casual')) },
  branco: { life: 350, phases: thrice(phase('blank', 4, 'casual')) },
  trofeu: { life: 320, phases: thrice(phase('shine', 4, 'casual')) },
  bicho: { life: 600, phases: [phase('redo', 4, 'casual'), phase('redo', 3, 'competitivo'), phase('redo', 3, 'competitivo')] },
  ioio: { life: 150, phases: thrice(phase('gravity', 4, 'iniciante')) },
  meia: { life: 150, phases: thrice(phase('swap', 4, 'iniciante')) },
  chiclete: { life: 150, phases: thrice(phase('stick', 5, 'iniciante')) },
  sombra: { life: 630, phases: [phase('haunt', 5, 'casual'), phase('haunt', 4, 'competitivo'), phase('haunt', 4, 'competitivo')] },
  ferro: { life: 680, phases: [phase('press', 4, 'casual'), phase('press', 3, 'competitivo'), phase('press', 3, 'competitivo')] },
};

/** Vencer o primeiro abre o segundo (SPEC-019 §2.1 · SPEC-030 §2.4 · SPEC-039). */
export const RIVALS: readonly (readonly [EnemyId, EnemyId])[] = [
  ['moinho', 'traca'], ['agiota', 'carteiro'], ['apressado', 'professora'], ['espelho', 'autor'],
  ['aprendiz', 'gato'], ['aprendiz', 'panela'], ['carteiro', 'diario'], ['professora', 'branco'], ['espelho', 'trofeu'], ['autor', 'bicho'],
  ['gato', 'ioio'], ['moinho', 'meia'], ['panela', 'chiclete'], ['trofeu', 'sombra'], ['bicho', 'ferro'],
];

/** Chefes que podem ser ilha em cada etapa (SPEC-023 §2.1). */
export const STAGE_BOSSES: readonly (readonly EnemyId[])[] = [['aprendiz', 'gato', 'ioio', 'meia', 'chiclete'], ['moinho', 'traca', 'agiota', 'carteiro', 'apressado', 'professora', 'panela', 'diario', 'branco', 'trofeu'], ['espelho', 'autor', 'bicho', 'sombra', 'ferro']];

/** Do mais difícil ao mais fácil para o jogador médio, medido (SPEC-036 §4): é o que torna uma ilha perigosa. */
export const DANGER_ORDER: readonly EnemyId[] = ['sombra', 'espelho', 'ferro', 'bicho', 'agiota', 'apressado', 'autor', 'professora', 'trofeu', 'carteiro', 'traca', 'panela', 'branco', 'moinho', 'diario', 'gato', 'chiclete', 'ioio', 'meia', 'aprendiz'];

/** Lacaios e minibosses (SPEC-023 §2.3), por etapa. */
export const FOES = {
  minion: { life: [110, 200, 340], difficulty: ['iniciante', 'casual', 'casual'], headStart: [4, 2, 1], prize: 5, detour: 4, heal: 1 },
  /** Nunca pensa melhor que o chefe que imita. `slower`: turnos a mais entre golpes; `steal`: ouro que o do Agiota leva. */
  elite: { life: [170, 260, 380], difficulty: ['casual', 'casual', 'casual'], slower: 2, steal: 1, prize: 8 },
  boss: { prize: 8 },
  /** Vida do lacaio nas páginas em branco, em relação ao chefe. */
  pageMinion: 0.35,
} as const;

/** Ilha perigosa: chefe com mais vida e, em troca, mais ouro no miniboss; sem miniboss, no chefe. */
export const RISK: Readonly<Record<IslandRisk, { readonly life: number; readonly prize: number }>> = { calm: { life: 1, prize: 2 }, dangerous: { life: 1.2, prize: 6 } };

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
  /** Folhas que uma banca mostra, no máximo: loja só de folha não anima ninguém. */
  sheetMax: 2,
  /** Páginas em branco (SPEC-018 §2.3). */
  endless: { life: 1200, lifeGrowth: 1.4, soonerEvery: 3 },
  /** Nenhum golpe especial chega em menos turnos que isto. */
  minStrikeEvery: 2,
  /** Chance de o inimigo fechar um quadrante pronto que a IA deixou passar, por etapa. A primeira ensina. */
  grip: [0, 0.6, 0.85],
} as const;

/** Combo afiado (SPEC-024 §2.2), por etapa. Calibrar com scripts/simulate-combo.ts. */
export const COMBO = {
  sharpAt: [1.8, 3, 4.5],
  /** Quanto uma carta ainda pode aumentar a força de um combo afiado. */
  maxGain: 0.1,
  /** Cartas entre as quais cada banca sorteia, no mínimo. */
  stallMin: 3,
} as const;

/** Preço conforme a força (SPEC-020 §2.4). Calibrar com scripts/simulate-items.ts. */
export const RELIC_PRICE: Readonly<Record<RelicId, number>> = {
  esquadro: 5, cantoneira: 5, emboscada: 5, brasa: 5, cicatriz: 5, miolo: 5, clipe: 5, margem: 5, cofrinho: 5, borracha: 5, ultimafolha: 5,
  regua: 5, lupa: 5, fita: 5, bilhete: 4, elastico: 5, carimbo: 5, grampeador: 5,
  carbono: 5, compasso: 5, tesoura: 5, matamoscas: 6, caneta: 5, rabisco: 5,
};
/** Etapa (0 a 2) em que a relíquia começa a aparecer. A Fita Adesiva anula o começo, onde pouco quadrante se perde. */
export const RELIC_STAGE: Readonly<Partial<Record<RelicId, number>>> = { fita: 1 };
export const FINISH_PRICE: Readonly<Record<FinishId, number>> = { verniz: 5, purpurina: 7, folhadeouro: 3, vegetal: 7 };
export const SUPPLY_PRICE: Readonly<Record<SupplyId, number>> = { cafe: 3, cola: 2, apontador: 3, mataborrao: 2, rascunho: 3 };
/** Preço de cada nível de folha; o tamanho da lista é o nível máximo (SPEC-023 §2.6). */
export const SHEET_PRICE: Readonly<Record<SheetId, readonly number[]>> = {
  straight: [6, 9], diagonal: [4, 5, 6], double: [4, 5, 6], execution: [4, 5, 6], velhaMult: [6, 9], velhaMax: [3, 4, 5], chainMult: [6, 9], chainStart: [4],
};
