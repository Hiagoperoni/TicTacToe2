/** Pontos, elos e proteção da ranqueada (SPEC-034 · ADR-023). Puro: sem relógio, rede ou armazenamento. */

export { BOT_CEILING, RANKED_CONFIG, TIER_FLOOR } from './config';
export { rate, type Opponent } from './glicko2';
export { NEW_PROFILE, atRisk, equalTo, gamesOf, placementLeft, rested, settle, shownPoints, stakes } from './profile';
export { TOP_RANK, dropLine, rankInfo, rankOf, tierEntry, tierOf, type RankInfo } from './tiers';
