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

/** As cartas da oferta, sem repetir as das anteriores enquanto o baralho der (SPEC-036 §6). */
export function offerOf(seed: number, round: OfferRound): Offer {
  // O lugar de cada forte vale a partida inteira: por isso nenhuma volta.
  const places = shuffled<TechniqueId | undefined>(VERSUS_CONFIG.offerTurns.map((_, i) => (VERSUS_CONFIG.strong as readonly TechniqueId[])[i]), createRng(seed));
  const common = VERSUS_CONFIG.pool.filter((id) => !isStrong(id));
  let deck: readonly TechniqueId[] = [];
  let cards: readonly TechniqueId[] = [];
  for (let n = 0; n <= round; n++) {
    const strong = places[n];
    const rng = createRng(seed + (n + 1) * ROUND_STRIDE);
    const lucky = strong !== undefined && rng.next() < VERSUS_CONFIG.strongChance ? [strong] : [];
    const need = VERSUS_CONFIG.cards - lucky.length;
    const left = deck.slice(0, need);
    // Acabou o baralho: embaralha outro, menos o que já está nesta mão.
    const refill = left.length < need ? shuffled(common.filter((id) => !left.includes(id)), rng) : [];
    const drawn = [...left, ...refill.slice(0, need - left.length)];
    deck = refill.length > 0 ? refill.slice(need - left.length) : deck.slice(need);
    cards = shuffled([...lucky, ...drawn], rng);
  }
  return cards as unknown as Offer;
}
