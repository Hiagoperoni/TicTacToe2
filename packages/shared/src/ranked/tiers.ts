/** Elos e divisões (SPEC-034 §2.2): dezenove degraus, de Papel III (0) a Último X (18). */

import { TIER_IDS, type Division, type TierId } from '../contracts/ranked';
import { RANKED_CONFIG, TIER_FLOOR } from './config';

const { division: STEP } = RANKED_CONFIG;
export const TOP_RANK = 18;

export interface RankInfo {
  readonly tier: TierId;
  /** `null` no Último X. */
  readonly division: Division | null;
  /** Primeiro ponto deste degrau. */
  readonly floor: number;
  /** Linha do degrau de cima; `null` no topo. */
  readonly next: number | null;
}

/** Linha de entrada do degrau; a do primeiro é zero. */
const floorOf = (rank: number): number => (rank === 0 ? 0 : rank === TOP_RANK ? TIER_FLOOR.last : TIER_FLOOR.bronze - 3 * STEP + rank * STEP);

export function rankInfo(rank: number): RankInfo {
  const tier = TIER_IDS[Math.floor(rank / 3)]!;
  return { tier, division: rank === TOP_RANK ? null : ((3 - (rank % 3)) as Division), floor: floorOf(rank), next: rank === TOP_RANK ? null : floorOf(rank + 1) };
}

export const tierOf = (rank: number): TierId => rankInfo(rank).tier;

export function rankOf(points: number): number {
  let rank = TOP_RANK;
  while (points < floorOf(rank)) rank--;
  return rank;
}

/** Primeiro degrau (divisão III) do elo de `rank`. */
export const tierEntry = (rank: number): number => rank - (rank % 3);

/** Pontos em que se desce deste degrau; `null` no primeiro. */
export const dropLine = (rank: number): number | null => (rank === 0 ? null : floorOf(rank) - RANKED_CONFIG.slack);
