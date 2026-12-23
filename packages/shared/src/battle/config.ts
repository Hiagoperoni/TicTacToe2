/** Números da luta (SPEC-014 §2). Calibrar SÓ aqui; ver scripts/simulate-battle.ts. */

import type { BattleConfig, BattleLoadout, RelicId, RelicLevel, Techniques } from '../contracts/battle';

export const BATTLE_CONFIG: BattleConfig = {
  playerLife: 4,
  bossLife: 600,
  relicSlots: 3,
  openingPieces: 1,
  quadrantDamage: 1,
  lineDamage: 3,
  base: {
    straight: { force: 30, mult: 1 },
    diagonal: { force: 30, mult: 2 },
    double: { force: 60, mult: 3 },
    execution: { force: 100, mult: 3 },
  },
  velha: { max: 3, mult: 1 },
  greed: null,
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
};

/** Mult extra ao fechar no turno em que usou uma técnica afiada. */
export const SHARP_MULT = 3;

export const techniquesWith = (uses: number): Techniques => ({
  invert: { uses, sharp: false },
  rotate: { uses, sharp: false },
  swap: { uses, sharp: false },
});

/** Relíquias no nível 1 e os mesmos usos para as três técnicas. */
export const simpleLoadout = (relics: readonly RelicId[], uses = 1): BattleLoadout => ({
  relics: relics.map((id) => ({ id, level: 1 })),
  techniques: techniquesWith(uses),
});
