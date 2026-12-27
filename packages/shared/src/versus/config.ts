/** Números da partida com poderes (SPEC-032 §2 e §8). Calibrar SÓ aqui; ver scripts/simulate-versus.ts. */

import type { TechniqueId } from '../contracts/battle';

export const VERSUS_CONFIG = {
  /** Turnos de cada um em que as cartas aparecem. */
  offerTurns: [4, 9, 14],
  cards: 4,
  /** O que se sorteia. Rasgo e Inversão ficam só na História: deram 78% e 72% de vitória (SPEC-032 §8). */
  pool: ['rotate', 'swap', 'shuffle', 'gravity', 'carousel', 'detour', 'lock', 'bomb'],
  /** No máximo uma por oferta, e nenhuma volta: é o que garante que a partida acaba. */
  strong: ['bomb'],
  /** Chance de a partida ter cada carta forte. */
  strongChance: 0.7,
  /** Turnos do dono entre escolher e poder usar. */
  wait: 1,
  /** Lances que a tranca dura, contando o de quem a pôs. */
  lockPlies: 4,
} as const satisfies { readonly pool: readonly TechniqueId[]; readonly strong: readonly TechniqueId[]; readonly [key: string]: unknown };

export const isStrong = (id: TechniqueId): boolean => (VERSUS_CONFIG.strong as readonly TechniqueId[]).includes(id);
