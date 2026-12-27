/** As cartas de cada oferta (SPEC-032 R2 e R3): saem da semente e são as mesmas para os dois. */

import { createRng, type Rng } from '../ai/rng';
import type { TechniqueId } from '../contracts/battle';
import type { Offer, OfferRound } from '../contracts/versus';
import { VERSUS_CONFIG, isStrong } from './config';

const ROUND_STRIDE = 7_368_787;

function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function offerOf(seed: number, round: OfferRound): Offer {
  // O lugar de cada forte vale a partida inteira: por isso nenhuma volta.
  const places = shuffled<TechniqueId | undefined>(VERSUS_CONFIG.offerTurns.map((_, i) => (VERSUS_CONFIG.strong as readonly TechniqueId[])[i]), createRng(seed));
  const strong = places[round];
  const rng = createRng(seed + (round + 1) * ROUND_STRIDE);
  const lucky = strong !== undefined && rng.next() < VERSUS_CONFIG.strongChance ? [strong] : [];
  const common = shuffled(VERSUS_CONFIG.pool.filter((id) => !isStrong(id)), rng);
  return shuffled([...lucky, ...common].slice(0, VERSUS_CONFIG.cards), rng) as unknown as Offer;
}
