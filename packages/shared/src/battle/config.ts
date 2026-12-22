/** Números da luta (SPEC-014 §2). Calibrar SÓ aqui; ver scripts/simulate-battle.ts. */

import type { BattleConfig } from '../contracts/battle';

export const BATTLE_CONFIG: BattleConfig = {
  playerLife: 4,
  bossLife: 600,
  relicSlots: 3,
  openingPieces: 1,
  techniqueUses: { invert: 1, rotate: 1, swap: 1 },
  quadrantDamage: 1,
  lineDamage: 3,
  base: {
    straight: { force: 30, mult: 1 },
    diagonal: { force: 30, mult: 2 },
    double: { force: 60, mult: 3 },
    execution: { force: 100, mult: 3 },
  },
  phases: [
    { strikeEvery: 4, difficulty: 'casual' },
    { strikeEvery: 3, difficulty: 'competitivo' },
    { strikeEvery: 3, difficulty: 'competitivo' },
  ],
};
