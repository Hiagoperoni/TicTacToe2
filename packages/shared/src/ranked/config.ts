/** Números da ranqueada (SPEC-034 §2). Calibrar SÓ aqui. */

import { TIER_IDS, type TierId } from '../contracts/ranked';

export const RANKED_CONFIG = {
  start: { points: 1_500, deviation: 350, volatility: 0.06 },
  /** Quanto a volatilidade pode mudar de uma vez (Glicko-2). */
  tau: 0.5,
  /** Partidas antes de o elo aparecer. */
  placement: 5,
  /** Entre iguais já firmes, a partida vale perto de 10 pontos. */
  minDeviation: 60,
  maxDeviation: 350,
  /** Parado, a incerteza cresce: um ano sem jogar volta quase ao começo. */
  idlePerDay: 18,
  minPoints: 100,
  division: 50,
  /** Quanto se pode cair abaixo da linha antes de descer. */
  slack: 25,
  /** Partidas sem cair de elo, depois de subir. */
  shield: 3,
  recent: 10,
  /** Último elo que se alcança vencendo o bot (decisão do dono, ADR-023). */
  botTop: 'gold',
} as const satisfies { readonly botTop: TierId } & Readonly<Record<string, unknown>>;

/** Linha de entrada de cada elo; o Papel não tem. */
export const TIER_FLOOR: Readonly<Record<TierId, number>> = { paper: 0, bronze: 1_200, silver: 1_350, gold: 1_500, platinum: 1_650, diamond: 1_800, last: 1_950 };

/** Os pontos em que as vitórias contra o bot param: o fim do elo `botTop`. */
export const BOT_CEILING = TIER_FLOOR[TIER_IDS[TIER_IDS.indexOf(RANKED_CONFIG.botTop) + 1]!] - 1;
