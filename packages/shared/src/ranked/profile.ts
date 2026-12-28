/** O que uma partida ranqueada muda no perfil (SPEC-034 §2): pontos, degrau, proteção e histórico. */

import type { RankMove, RankedChange, RankedOutcome, RankedProfile, Rating } from '../contracts/ranked';
import { BOT_CEILING, RANKED_CONFIG as C } from './config';
import { rate } from './glicko2';
import { dropLine, rankOf, tierEntry, tierOf } from './tiers';

export const NEW_PROFILE: RankedProfile = { ...C.start, wins: 0, losses: 0, draws: 0, rank: null, best: null, shield: 0, lastDay: null, recent: [] };

const EQUAL_DEVIATION = 80;
const SCORE: Readonly<Record<RankedOutcome, number>> = { win: 1, draw: 0.5, loss: 0 };
const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

export const gamesOf = (p: Pick<RankedProfile, 'wins' | 'losses' | 'draws'>): number => p.wins + p.losses + p.draws;
/** Os pontos à mostra: são eles que cruzam as linhas. */
export const shownPoints = (p: Pick<Rating, 'points'>): number => Math.round(p.points);
export const placementLeft = (p: RankedProfile): number => Math.max(0, C.placement - gamesOf(p));

/** Ficar parado não tira ponto: só deixa o número menos certo. */
export function rested(p: RankedProfile, today: number): RankedProfile {
  const days = p.lastDay === null ? 0 : Math.max(0, today - p.lastDay);
  return days === 0 ? p : { ...p, deviation: Math.min(C.maxDeviation, Math.sqrt(p.deviation ** 2 + C.idlePerDay ** 2 * days)) };
}

/** Só se sobe sem perder, e só se cai perdendo: nem empate nem fim de proteção derrubam. */
function step(p: RankedProfile, points: number, outcome: RankedOutcome): Pick<RankedProfile, 'rank' | 'shield'> & { readonly move: RankMove } {
  const { rank } = p;
  if (rank === null) return gamesOf(p) + 1 < C.placement ? { rank, shield: 0, move: 'placing' } : { rank: rankOf(points), shield: 0, move: 'placed' };
  const shield = Math.max(0, p.shield - 1);
  const target = rankOf(points);
  if (target > rank && outcome !== 'loss') {
    const tierUp = tierOf(target) !== tierOf(rank);
    return { rank: target, shield: tierUp ? C.shield : shield, move: tierUp ? 'tier-up' : 'division-up' };
  }
  let low = rank;
  while (points < (dropLine(low) ?? -Infinity)) low--;
  if (low === rank || outcome !== 'loss') return { rank, shield, move: 'stay' };
  if (p.shield > 0 && low < tierEntry(rank)) return { rank: tierEntry(rank), shield, move: 'shielded' };
  return tierOf(low) === tierOf(rank) ? { rank: low, shield, move: 'division-down' } : { rank: low, shield: 0, move: 'tier-down' };
}

/** `bot`: ganhar pontos dele só vale até `BOT_CEILING`; perder custa sempre, e quem já passou não volta. */
export function settle(profile: RankedProfile, foe: Pick<Rating, 'points' | 'deviation'> & { readonly bot?: boolean }, outcome: RankedOutcome, today: number): RankedChange {
  const before = rested(profile, today);
  const next = rate(before, [{ points: foe.points, deviation: foe.deviation, score: SCORE[outcome] }]);
  const ceiling = foe.bot === true ? Math.max(BOT_CEILING, before.points) : 4_000;
  const capped = foe.bot === true && next.points > ceiling;
  const points = clamp(next.points, C.minPoints, ceiling);
  const { move, rank, shield } = step(before, shownPoints({ points }), outcome);
  const delta = shownPoints({ points }) - shownPoints(before);
  const after: RankedProfile = {
    points,
    deviation: clamp(next.deviation, C.minDeviation, C.maxDeviation),
    volatility: next.volatility,
    wins: before.wins + (outcome === 'win' ? 1 : 0),
    losses: before.losses + (outcome === 'loss' ? 1 : 0),
    draws: before.draws + (outcome === 'draw' ? 1 : 0),
    rank,
    best: rank === null ? before.best : Math.max(rank, before.best ?? 0),
    shield,
    lastDay: today,
    recent: [{ outcome, delta, points: shownPoints({ points }) }, ...before.recent].slice(0, C.recent),
  };
  return { outcome, before: profile, after, delta, move, capped };
}

/** Alguém com os mesmos pontos e já firme: a referência de "um igual". */
export const equalTo = (profile: RankedProfile): Pick<Rating, 'points' | 'deviation'> => ({ points: profile.points, deviation: EQUAL_DEVIATION });

/** A próxima derrota derruba: a proteção acabou com os pontos já abaixo da linha. */
export const atRisk = (p: RankedProfile): boolean => p.rank !== null && p.shield === 0 && shownPoints(p) < (dropLine(p.rank) ?? -Infinity);

/** Quanto vale a próxima, contra alguém do mesmo nível. */
export function stakes(profile: RankedProfile, today: number): { readonly win: number; readonly loss: number } {
  const against = (outcome: RankedOutcome): number => settle(profile, equalTo(profile), outcome, today).delta;
  return { win: against('win'), loss: against('loss') };
}
