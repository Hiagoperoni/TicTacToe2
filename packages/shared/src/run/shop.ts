/**
 * Loja (SPEC-015 §2.3): sorteio por semente e regras de compra e venda. Nenhuma carta
 * sorteada é inútil para quem está na loja.
 */

import type { BuyCheck, RelicId, RunRules, RunState, ShopCard, ShopOffer, StallId } from '../contracts';
import { createRng, type Rng } from '../ai/rng';
import { slotsUsed } from '../battle';
import { FINISH_PRICE, RELIC_PRICE, RUN_CONFIG as C, SHEET_PRICE, SUPPLY_PRICE } from './config';
import { placeKey } from './map';
import { rulesOf } from './notebooks';
import { canHeal, stallCards } from './stalls';

type Kind = ShopCard['kind'];
const PLACE_STRIDE = 104_729;
const REROLL_STRIDE = 1_299_709;

export function priceOf(card: ShopCard, rules: Pick<RunRules, 'supplyPrice' | 'upgradeExtra'>): number {
  switch (card.kind) {
    case 'relic': return RELIC_PRICE[card.id];
    case 'upgrade': return C.price.upgrade[card.to] + rules.upgradeExtra;
    case 'finish': return FINISH_PRICE[card.id];
    case 'supply': return rules.supplyPrice ?? SUPPLY_PRICE[card.id];
    case 'sheet': return SHEET_PRICE[card.id][card.to - 1]!;
    default: return C.price[card.kind];
  }
}

function pickKind(pool: readonly ShopCard[], rng: Rng): Kind {
  const kinds = [...new Set(pool.map((c) => c.kind))];
  let ticket = rng.nextInt(kinds.reduce((sum, k) => sum + C.weight[k], 0));
  return kinds.find((k) => (ticket -= C.weight[k]) < 0)!;
}

/** O que cada banca mostra sempre que pode; o resto é sorteado. */
const FIXED: Readonly<Partial<Record<StallId, readonly Kind[]>>> = { novelty: ['relic'], level: ['upgrade'], care: ['heal'] };

const keyOf = (card: ShopCard): string => `${card.kind}:${'id' in card ? card.id : ''}`;

/** `taken`: o que a outra banca já mostra, pois material pode estar nas duas. */
function drawStall(run: RunState, stall: StallId, size: number, rng: Rng, taken: readonly ShopCard[]): readonly ShopCard[] {
  let pool = stallCards(run, stall).filter((c) => !taken.some((t) => keyOf(t) === keyOf(c)));
  const cards: ShopCard[] = [];
  // A primeira loja apresenta os dois tipos de poder.
  const fixed = run.place.stage === 0 && stall === 'novelty' ? (['relic', 'technique'] as const) : (FIXED[stall] ?? []);
  while (cards.length < size && pool.length > 0) {
    const wanted = fixed[cards.length];
    const kind = wanted !== undefined && pool.some((c) => c.kind === wanted) ? wanted : pickKind(pool, rng);
    const same = pool.filter((c) => c.kind === kind);
    const card = same[rng.nextInt(same.length)]!;
    cards.push(card);
    pool = pool.filter((c) => c !== card);
    // Cada relíquia só leva um acabamento: duas cartas iguais ou para a mesma relíquia sobrariam.
    if (card.kind === 'finish') pool = pool.filter((c) => c.kind !== 'finish' || (c.id !== card.id && c.relic !== card.relic));
    // Em Novidades, material é tempero: um por loja.
    if (card.kind === 'supply' && stall === 'novelty') pool = pool.filter((c) => c.kind !== 'supply');
  }
  return cards;
}

export function drawOffers(run: RunState): readonly ShopOffer[] {
  const rng = createRng(run.seed + placeKey(run.place, run.place.branch ?? 0) * PLACE_STRIDE + run.rerolls * REROLL_STRIDE);
  const rules = rulesOf(run);
  // Banca pequena deixa as suas vagas para a outra.
  const room = run.stalls.map((stall) => stallCards(run, stall).length);
  const half = Math.ceil(rules.shopSize / 2);
  const [first = 0, second = 0] = room;
  const top = Math.min(first, Math.max(half, rules.shopSize - second), C.stallMax);
  const sizes = [top, Math.min(second, rules.shopSize - top, C.stallMax)];
  const offers: ShopOffer[] = [];
  run.stalls.forEach((stall, i) => {
    const cards = drawStall(run, stall, sizes[i]!, rng, offers.map((o) => o.card));
    offers.push(...cards.map((card) => ({ card, price: priceOf(card, rules), sold: false, stall })));
  });
  return offers;
}

export function canBuy(run: RunState, index: number): BuyCheck {
  const offer = run.stage === 'shop' ? run.offers[index] : undefined;
  if (offer === undefined) return 'gone';
  if (offer.sold) return 'sold';
  const { card, price } = offer;
  const { relics } = run.loadout;
  if (card.kind === 'upgrade' && relics.find((r) => r.id === card.id)?.level !== card.to - 1) return 'gone';
  if (card.kind === 'sheet' && run.sheets[card.id] !== card.to - 1) return 'gone';
  if (card.kind === 'heal' && !canHeal(run)) return 'gone';
  if (card.kind === 'finish') {
    const relic = relics.find((r) => r.id === card.relic);
    if (relic === undefined || relic.finish !== undefined) return 'gone';
  }
  if (card.kind === 'relic' && slotsUsed(relics) >= rulesOf(run).relicSlots) return 'slots';
  return run.gold < price ? 'gold' : 'ok';
}

export function buy(run: RunState, index: number): RunState {
  const check = canBuy(run, index);
  if (check !== 'ok') throw new RangeError(`compra ilegal: ${check}`);
  const { card, price } = run.offers[index]!;
  const { relics, techniques } = run.loadout;
  const offers = run.offers.map((o, i) => (i === index ? { ...o, sold: true } : o));
  const next: RunState = { ...run, gold: run.gold - price, offers };
  if (card.kind === 'heal') return { ...next, life: run.life + 1, healed: true };
  if (card.kind === 'sheet') return { ...next, sheets: { ...run.sheets, [card.id]: card.to } };
  if (card.kind === 'supply') return { ...next, supplies: [...run.supplies, card.id] };
  if (card.kind === 'relic' || card.kind === 'upgrade' || card.kind === 'finish') {
    const target = card.kind === 'finish' ? card.relic : card.id;
    const spent = { ...run.spent, [target]: (run.spent[target] ?? 0) + price };
    const changed = card.kind === 'upgrade' ? { level: card.to } : card.kind === 'finish' ? { finish: card.id } : {};
    const bought = card.kind === 'relic' ? [...relics, { id: card.id, level: 1 as const }] : relics.map((r) => (r.id === target ? { ...r, ...changed } : r));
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

/** 1 na primeira troca de cada loja, e +1 a cada nova; alguns cadernos mudam isso. */
export function rerollPrice(run: RunState): number {
  const { flatReroll, freeReroll } = rulesOf(run);
  return flatReroll ? 1 : run.rerolls + (freeReroll ? 0 : 1);
}

export function reroll(run: RunState): RunState {
  if (run.stage !== 'shop' || run.gold < rerollPrice(run)) throw new RangeError('troca de cartas ilegal');
  const next = { ...run, gold: run.gold - rerollPrice(run), rerolls: run.rerolls + 1 };
  return { ...next, offers: drawOffers(next) };
}
