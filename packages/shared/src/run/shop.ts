/**
 * Loja (SPEC-015 §2.3): sorteio por semente e regras de compra e venda. Nenhuma carta
 * sorteada é inútil para quem está na loja.
 */

import { TECHNIQUE_IDS, type BuyCheck, type RelicId, type RunState, type ShopCard, type ShopOffer } from '../contracts';
import { createRng, type Rng } from '../ai/rng';
import { RUN_CONFIG as C } from './config';
import { rulesOf } from './notebooks';

type Kind = ShopCard['kind'];
const KINDS: readonly Kind[] = ['relic', 'technique', 'upgrade', 'sharpen'];
const FIGHT_STRIDE = 104_729;
const REROLL_STRIDE = 1_299_709;

export function priceOf(card: ShopCard): number {
  return card.kind === 'upgrade' ? C.price.upgrade[card.to] : C.price[card.kind];
}

function usefulCards(run: RunState): Record<Kind, ShopCard[]> {
  const { loadout, relicPool } = run;
  const { canSell, relicSlots, sellsTechniques } = rulesOf(run);
  const owned = new Set(loadout.relics.map((r) => r.id));
  return {
    // Sem poder vender, relíquia não serve a quem está com os espaços cheios.
    relic: !canSell && owned.size >= relicSlots ? [] : relicPool.filter((id) => !owned.has(id)).map((id) => ({ kind: 'relic', id })),
    technique: TECHNIQUE_IDS.filter((id) => sellsTechniques && loadout.techniques[id].uses < C.maxTechniqueUses).map((id) => ({ kind: 'technique', id })),
    upgrade: loadout.relics.flatMap(({ id, level }): ShopCard[] => (level === 3 ? [] : [{ kind: 'upgrade', id, to: level === 1 ? 2 : 3 }])),
    sharpen: TECHNIQUE_IDS.filter((id) => sellsTechniques && loadout.techniques[id].uses > 0 && !loadout.techniques[id].sharp).map((id) => ({ kind: 'sharpen', id })),
  };
}

function pickKind(pool: Readonly<Record<Kind, readonly ShopCard[]>>, rng: Rng): Kind | null {
  const open = KINDS.filter((k) => pool[k].length > 0);
  let ticket = rng.nextInt(open.reduce((sum, k) => sum + C.weight[k], 0));
  for (const kind of open) {
    ticket -= C.weight[kind];
    if (ticket < 0) return kind;
  }
  return null;
}

export function drawOffers(run: RunState): readonly ShopOffer[] {
  const rng = createRng(run.seed + run.fight * FIGHT_STRIDE + run.rerolls * REROLL_STRIDE);
  const pool = usefulCards(run);
  const cards: ShopCard[] = [];
  const take = (kind: Kind | null): void => {
    if (kind === null || pool[kind].length === 0) return;
    cards.push(...pool[kind].splice(rng.nextInt(pool[kind].length), 1));
  };
  // A primeira loja apresenta os dois tipos de poder; as outras garantem uma melhoria.
  const fixed: readonly Kind[] = run.fight === 1 ? ['relic', 'relic', 'technique', 'technique'] : ['upgrade'];
  fixed.forEach(take);
  while (cards.length < C.shopSize) {
    const kind = pickKind(pool, rng);
    if (kind === null) break;
    take(kind);
  }
  return cards.map((card) => ({ card, price: priceOf(card), sold: false }));
}

export function canBuy(run: RunState, index: number): BuyCheck {
  const offer = run.stage === 'shop' ? run.offers[index] : undefined;
  if (offer === undefined) return 'gone';
  if (offer.sold) return 'sold';
  const { card, price } = offer;
  const { relics } = run.loadout;
  if (card.kind === 'upgrade' && relics.find((r) => r.id === card.id)?.level !== card.to - 1) return 'gone';
  if (card.kind === 'relic' && relics.length >= rulesOf(run).relicSlots) return 'slots';
  return run.gold < price ? 'gold' : 'ok';
}

export function buy(run: RunState, index: number): RunState {
  const check = canBuy(run, index);
  if (check !== 'ok') throw new RangeError(`compra ilegal: ${check}`);
  const { card, price } = run.offers[index]!;
  const { relics, techniques } = run.loadout;
  const offers = run.offers.map((o, i) => (i === index ? { ...o, sold: true } : o));
  const next: RunState = { ...run, gold: run.gold - price, offers };
  if (card.kind === 'relic' || card.kind === 'upgrade') {
    const spent = { ...run.spent, [card.id]: (run.spent[card.id] ?? 0) + price };
    const bought = card.kind === 'relic' ? [...relics, { id: card.id, level: 1 as const }] : relics.map((r) => (r.id === card.id ? { ...r, level: card.to } : r));
    return { ...next, spent, loadout: { techniques, relics: bought } };
  }
  const old = techniques[card.id];
  const changed = card.kind === 'technique' ? { ...old, uses: old.uses + 1 } : { ...old, sharp: true };
  return { ...next, loadout: { relics, techniques: { ...techniques, [card.id]: changed } } };
}

export const sellPrice = (run: RunState, id: RelicId): number => Math.floor((run.spent[id] ?? 0) / 2);

export function sell(run: RunState, id: RelicId): RunState {
  if (run.stage !== 'shop' || !rulesOf(run).canSell || !run.loadout.relics.some((r) => r.id === id)) throw new RangeError(`venda ilegal: ${id}`);
  const { [id]: _paid, ...spent } = run.spent;
  const relics = run.loadout.relics.filter((r) => r.id !== id);
  return { ...run, gold: run.gold + sellPrice(run, id), spent, loadout: { ...run.loadout, relics } };
}

/** 1 na primeira troca de cada loja, e +1 a cada nova (menos no Caderno de Rascunho). */
export const rerollPrice = (run: RunState): number => (rulesOf(run).flatReroll ? 1 : run.rerolls + 1);

export function reroll(run: RunState): RunState {
  if (run.stage !== 'shop' || run.gold < rerollPrice(run)) throw new RangeError('troca de cartas ilegal');
  const next = { ...run, gold: run.gold - rerollPrice(run), rerolls: run.rerolls + 1 };
  return { ...next, offers: drawOffers(next) };
}
