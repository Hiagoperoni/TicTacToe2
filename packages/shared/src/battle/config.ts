/** Números da luta (SPEC-014 §2). Calibrar SÓ aqui; ver scripts/simulate-battle.ts. */

import { TECHNIQUE_IDS } from '../contracts/battle';
import type { BattleConfig, BattleLoadout, FinishId, OwnedRelic, RelicId, RelicLevel, SheetId, Sheets, Techniques } from '../contracts/battle';

export const NO_SHEETS: Sheets = { straight: 0, diagonal: 0, double: 0, execution: 0, velhaMult: 0, velhaMax: 0, chainMult: 0, chainStart: 0 };

/** O que cada nível de folha soma (SPEC-023 §2.6). */
export const SHEET_STEP: Readonly<Record<SheetId, number>> = { straight: 1, diagonal: 1, double: 1, execution: 2, velhaMult: 1, velhaMax: 1, chainMult: 1, chainStart: 1 };

export const BATTLE_CONFIG: BattleConfig = {
  playerLife: 4,
  startLife: 4,
  bossLife: 600,
  relicSlots: 3,
  openingPieces: 1,
  headStart: 0,
  quadrantDamage: 1,
  lineDamage: 3,
  base: {
    straight: { force: 30, mult: 1 },
    diagonal: { force: 30, mult: 2 },
    double: { force: 60, mult: 3 },
    execution: { force: 100, mult: 3 },
  },
  chainMult: true,
  startChain: 0,
  sheets: NO_SHEETS,
  velha: { max: 3, mult: 1 },
  greed: null,
  repeatDivisor: 1,
  grip: 0,
  boons: { velha: 0, strikeDelay: 0, firstHit: 1 },
  quirk: null,
  secondPage: false,
  phases: [
    { strike: 'invert', strikeEvery: 4, difficulty: 'casual' },
    { strike: 'invert', strikeEvery: 3, difficulty: 'competitivo' },
    { strike: 'invert', strikeEvery: 3, difficulty: 'competitivo' },
  ],
};

/** Número de cada relíquia nos níveis 1, 2 e 3 (SPEC-015 §2.4). */
export const RELIC_LEVELS: Readonly<Record<RelicId, Readonly<Record<RelicLevel, number>>>> = {
  esquadro: { 1: 4, 2: 6, 3: 9 },
  cantoneira: { 1: 2, 2: 3, 3: 4 },
  emboscada: { 1: 2, 2: 4, 3: 7 },
  brasa: { 1: 2, 2: 3, 3: 5 },
  cicatriz: { 1: 10, 2: 20, 3: 35 },
  miolo: { 1: 4, 2: 5, 3: 6 },
  clipe: { 1: 3, 2: 4, 3: 6 },
  margem: { 1: 2, 2: 4, 3: 7 },
  cofrinho: { 1: 1, 2: 2, 3: 3 },
  borracha: { 1: 50, 2: 80, 3: 120 },
  ultimafolha: { 1: 3, 2: 4, 3: 5 },
  regua: { 1: 20, 2: 35, 3: 55 },
  lupa: { 1: 3, 2: 6, 3: 10 },
  fita: { 1: 1, 2: 2, 3: 3 },
  bilhete: { 1: 3, 2: 5, 3: 7 },
  elastico: { 1: 2, 2: 3, 3: 5 },
  carimbo: { 1: 2, 2: 3, 3: 5 },
  grampeador: { 1: 2, 2: 4, 3: 7 },
  carbono: { 1: 1, 2: 2, 3: 3 },
  compasso: { 1: 10, 2: 20, 3: 35 },
  tesoura: { 1: 1, 2: 2, 3: 3 },
  matamoscas: { 1: 5, 2: 4, 3: 3 },
  caneta: { 1: 3, 2: 5, 3: 7 },
  rabisco: { 1: 1, 2: 2, 3: 3 },
};

/** Número de cada acabamento (SPEC-020 §2.2); o Papel Vegetal só libera o espaço. */
export const FINISHES: Readonly<Record<FinishId, number>> = { verniz: 10, purpurina: 1, folhadeouro: 2, vegetal: 0 };

/** Espaços que estas relíquias ocupam. */
/** Soma do número de uma relíquia no nível em que se tem; o Papel-carbono à esquerda dela conta de novo. 0 sem ela. */
export const relicPower = (relics: readonly OwnedRelic[], id: RelicId): number =>
  relics.reduce((n, r, i) => (r.id === id ? n + RELIC_LEVELS[id][r.level] * (relics[i - 1]?.id === 'carbono' ? 2 : 1) : n), 0);

export const slotsUsed = (relics: readonly OwnedRelic[]): number => relics.filter((r) => r.finish !== 'vegetal').length;

/** Ouro guardado por ponto de Mult do Cofrinho. */
export const COFRINHO_STEP = 4;

/** Bombinha: dano por peça que ela explode. */
export const BLAST_PER_PIECE = 20;
/** Rodadas de tranca (a do jogador e a do chefe) e de quadrante escondido. */
export const TURNS = { lock: 2, bossLock: 3, blank: 3, quirk: 3 } as const;
/** Fechar o quadrante em que a panela ia estourar. */
export const DEFUSE_MULT = 2;

/** Fechar em linha com outro quadrante seu, com o terceiro ainda em jogo (SPEC-036 §6). */
export const ROW_MULT = 2;

/** Mult extra ao fechar no turno em que usou uma técnica afiada. */
export const SHARP_MULT = 3;

export const techniquesWith = (uses: number): Techniques => Object.fromEntries(TECHNIQUE_IDS.map((id) => [id, { uses, sharp: false }])) as unknown as Techniques;

/** Relíquias no nível 1 e os mesmos usos para todas as técnicas. */
export const simpleLoadout = (relics: readonly RelicId[], uses = 1): BattleLoadout => ({
  relics: relics.map((id) => ({ id, level: 1 })),
  techniques: techniquesWith(uses),
});
