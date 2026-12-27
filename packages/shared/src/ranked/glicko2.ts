/** Glicko-2 (Glickman, 2012), passo a passo como no artigo; cada partida é um período. */

import type { Rating } from '../contracts/ranked';
import { RANKED_CONFIG } from './config';

const SCALE = 173.7178;
const CENTER = 1_500;
const EPSILON = 0.000001;

export interface Opponent {
  readonly points: number;
  readonly deviation: number;
  /** 1 = venceu, 0,5 = empatou, 0 = perdeu. */
  readonly score: number;
}

const weight = (phi: number): number => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));

/** Passo 5: a volatilidade nova, pelo método de Illinois. */
function newVolatility(delta: number, phi: number, v: number, sigma: number): number {
  const { tau } = RANKED_CONFIG;
  const a = Math.log(sigma * sigma);
  const f = (x: number): number => {
    const e = Math.exp(x);
    return (e * (delta * delta - phi * phi - v - e)) / (2 * (phi * phi + v + e) ** 2) - (x - a) / (tau * tau);
  };
  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else {
    let k = 1;
    while (f(a - k * tau) < 0) k++;
    B = a - k * tau;
  }
  let [fA, fB] = [f(A), f(B)];
  while (Math.abs(B - A) > EPSILON) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) [A, fA] = [B, fB];
    else fA /= 2;
    [B, fB] = [C, fC];
  }
  return Math.exp(A / 2);
}

export function rate(player: Rating, opponents: readonly Opponent[]): Rating {
  if (opponents.length === 0) return player;
  const mu = (player.points - CENTER) / SCALE;
  const phi = player.deviation / SCALE;
  let [precision, pull] = [0, 0];
  for (const o of opponents) {
    const g = weight(o.deviation / SCALE);
    const expected = 1 / (1 + Math.exp(-g * (mu - (o.points - CENTER) / SCALE)));
    precision += g * g * expected * (1 - expected);
    pull += g * (o.score - expected);
  }
  const v = 1 / precision;
  const volatility = newVolatility(v * pull, phi, v, player.volatility);
  const phiStar = Math.sqrt(phi * phi + volatility * volatility);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  return { points: (mu + phiNew * phiNew * pull) * SCALE + CENTER, deviation: phiNew * SCALE, volatility };
}
