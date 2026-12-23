/**
 * Contrato da run (SPEC-015 §3.2): 5 lutas com loja entre elas. O schema valida a run
 * salva no aparelho, que pode vir de outra versão ou ter sido alterada.
 */

import { z } from 'zod';
import { RELIC_IDS, TECHNIQUE_IDS, type BattleConfig, type BattleLoadout, type BattleState, type RelicId, type TechniqueId } from './battle';

/** Um inimigo por luta, na ordem. */
export const ENEMY_IDS = ['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho'] as const;
export type EnemyId = (typeof ENEMY_IDS)[number];
export const FIGHT_COUNT = ENEMY_IDS.length;

export type ShopCard =
  | { readonly kind: 'relic'; readonly id: RelicId }
  | { readonly kind: 'technique'; readonly id: TechniqueId }
  | { readonly kind: 'upgrade'; readonly id: RelicId; readonly to: 2 | 3 }
  | { readonly kind: 'sharpen'; readonly id: TechniqueId };

export interface ShopOffer {
  readonly card: ShopCard;
  readonly price: number;
  readonly sold: boolean;
}

/** Ouro de uma vitória, por origem. */
export interface Income {
  readonly interest: number;
  readonly prize: number;
  readonly flawless: number;
}

export interface RunState {
  readonly version: 2; // do salvamento: 2 desde a SPEC-017, que trocou os inimigos
  readonly seed: number;
  readonly fight: number; // 1..FIGHT_COUNT
  readonly stage: 'fight' | 'shop' | 'won' | 'lost';
  readonly gold: number;
  readonly loadout: BattleLoadout;
  /** Ouro gasto em cada relíquia: base da revenda. */
  readonly spent: Readonly<Partial<Record<RelicId, number>>>;
  readonly offers: readonly ShopOffer[]; // vazio fora da loja
  readonly rerolls: number; // nesta loja
  readonly lastIncome: Income | null;
}

/** `gone`: a carta perdeu o efeito, como a melhoria de uma relíquia vendida. */
export type BuyCheck = 'ok' | 'gold' | 'slots' | 'sold' | 'gone';

export interface InterestInfo {
  readonly now: number;
  /** Ouro que falta para o próximo +1; `null` no teto. */
  readonly toNext: number | null;
}

/** Ação ilegal lança RangeError, como no motor da luta. */
export interface RunEngine {
  readonly start: (seed: number) => RunState;
  readonly enemy: (run: RunState) => EnemyId;
  readonly battleConfig: (run: RunState) => BattleConfig;
  readonly battleSeed: (run: RunState) => number;
  /** Acerta as contas de uma luta encerrada. */
  readonly settle: (run: RunState, battle: BattleState) => RunState;
  readonly canBuy: (run: RunState, offer: number) => BuyCheck;
  readonly buy: (run: RunState, offer: number) => RunState;
  readonly sellPrice: (run: RunState, relic: RelicId) => number;
  readonly sell: (run: RunState, relic: RelicId) => RunState;
  readonly reorder: (run: RunState, from: number, to: number) => RunState;
  readonly rerollPrice: (run: RunState) => number;
  readonly reroll: (run: RunState) => RunState;
  readonly leaveShop: (run: RunState) => RunState;
  readonly interest: (gold: number) => InterestInfo;
}

const count = z.number().int().min(0);
const relicId = z.enum(RELIC_IDS);
const techniqueId = z.enum(TECHNIQUE_IDS);
const technique = z.object({ uses: count.max(2), sharp: z.boolean() });

const card = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('relic'), id: relicId }),
  z.object({ kind: z.literal('technique'), id: techniqueId }),
  z.object({ kind: z.literal('upgrade'), id: relicId, to: z.union([z.literal(2), z.literal(3)]) }),
  z.object({ kind: z.literal('sharpen'), id: techniqueId }),
]);

export const RunStateSchema: z.ZodType<RunState> = z.object({
  version: z.literal(2),
  seed: z.number().int(),
  fight: count.min(1).max(FIGHT_COUNT),
  stage: z.enum(['fight', 'shop', 'won', 'lost']),
  gold: count,
  loadout: z.object({
    relics: z
      .array(z.object({ id: relicId, level: z.union([z.literal(1), z.literal(2), z.literal(3)]) }))
      .max(3)
      .refine((rs) => new Set(rs.map((r) => r.id)).size === rs.length),
    techniques: z.object({ invert: technique, rotate: technique, swap: technique }),
  }),
  spent: z.partialRecord(relicId, count),
  offers: z.array(z.object({ card, price: count, sold: z.boolean() })),
  rerolls: count,
  lastIncome: z.object({ interest: count, prize: count, flawless: count }).nullable(),
});
