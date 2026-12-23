/**
 * Contrato da run (SPEC-015 §3.2): 5 lutas com loja entre elas. O schema valida a run
 * salva no aparelho, que pode vir de outra versão ou ter sido alterada.
 */

import { z } from 'zod';
import { ENEMY_IDS, FIGHT_COUNT, type EnemyId } from './enemies';
import { INKS, NOTEBOOK_IDS, type Ink, type NotebookId } from './progress';
import { FINISH_IDS, RELIC_IDS, TECHNIQUE_IDS, type BattleConfig, type BattleLoadout, type BattleState, type FinishId, type HitKind, type RelicId, type TechniqueId } from './battle';

/** Materiais: valem só na próxima luta (SPEC-020 §2.3). */
export const SUPPLY_IDS = ['cafe', 'cola', 'apontador', 'mataborrao', 'rascunho'] as const;
export type SupplyId = (typeof SUPPLY_IDS)[number];

export type ShopCard =
  | { readonly kind: 'relic'; readonly id: RelicId }
  | { readonly kind: 'technique'; readonly id: TechniqueId }
  | { readonly kind: 'upgrade'; readonly id: RelicId; readonly to: 2 | 3 }
  | { readonly kind: 'sharpen'; readonly id: TechniqueId }
  | { readonly kind: 'finish'; readonly id: FinishId; readonly relic: RelicId }
  | { readonly kind: 'supply'; readonly id: SupplyId };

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
  /** Bilhete Premiado e Folha de Ouro. */
  readonly items: number;
}

/** O que se escolhe antes de começar (SPEC-018 §2.1–2.2) e o que já estava aberto. */
export interface RunSetup {
  readonly notebook: NotebookId;
  readonly ink: Ink;
  /** Relíquias que a loja pode oferecer: fixadas no começo, a run não muda no meio. */
  readonly relicPool: readonly RelicId[];
  /** Cadernos abertos no começo: o fim da run mostra o que abriu desde então. */
  readonly notebookPool: readonly NotebookId[];
  /** Inimigos abertos no começo: entram no sorteio do caminho e das páginas em branco. */
  readonly enemyPool: readonly EnemyId[];
}

export interface StartOptions extends Partial<RunSetup> {
  /** Recém-abertos: vêm com certeza nesta campanha (SPEC-019 §2.1). */
  readonly fresh?: readonly EnemyId[];
}

/** Regras da run depois de aplicar o caderno e as tintas. */
export interface RunRules {
  readonly playerLife: number;
  readonly relicSlots: number;
  /** Ouro e relíquias de nível 1 que já se tem no começo. */
  readonly startGold: number;
  readonly startRelics: readonly RelicId[];
  /** Técnicas que já se tem no começo, com 1 uso cada. */
  readonly startTechniques: readonly TechniqueId[];
  /** A loja vende usos de técnica. */
  readonly sellsTechniques: boolean;
  readonly interestMax: number;
  /** Somado a cada prêmio de luta. */
  readonly prizeBonus: number;
  /** Ouro por vencer sem perder vida. */
  readonly flawless: number;
  /** Trocar cartas não encarece. */
  readonly flatReroll: boolean;
  /** A primeira troca de cada loja é grátis. */
  readonly freeReroll: boolean;
  /** Cartas à venda em cada loja. */
  readonly shopSize: number;
  /** Preço único de todo material; `null` = o de tabela. */
  readonly supplyPrice: number | null;
  /** Somado ao preço de cada melhoria. */
  readonly upgradeExtra: number;
  readonly canSell: boolean;
  readonly chainMult: boolean;
  readonly force: Readonly<Record<HitKind, number>>;
  readonly boards: number;
  readonly bossLifeFactor: number;
  /** Turnos a menos entre golpes especiais. */
  readonly strikeSooner: number;
  /** Níveis a mais no pensamento dos inimigos. */
  readonly smarter: number;
  /** Páginas lidas a mais ao vencer a campanha. */
  readonly pageBonus: number;
}

export interface RunState extends RunSetup {
  readonly version: 5; // do salvamento: 5 desde a SPEC-021, com quatro tintas
  readonly seed: number;
  /** Os inimigos da campanha, na ordem, fixados no começo. */
  readonly path: readonly EnemyId[];
  /** 1..FIGHT_COUNT na campanha; acima disso, FIGHT_COUNT + a página em branco. */
  readonly fight: number;
  /** `turn`: venceu a campanha e escolhe entre encerrar e virar a página. */
  readonly stage: 'fight' | 'shop' | 'turn' | 'won' | 'lost';
  readonly gold: number;
  readonly loadout: BattleLoadout;
  /** Materiais guardados para a próxima luta. */
  readonly supplies: readonly SupplyId[];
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
  readonly start: (seed: number, setup?: StartOptions) => RunState;
  readonly rules: (run: RunSetup) => RunRules;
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
  /** Depois da 5ª vitória: segue sem fim, passando pela loja. */
  readonly turnPage: (run: RunState) => RunState;
  /** Depois da 5ª vitória: encerra a run. */
  readonly finish: (run: RunState) => RunState;
  readonly interest: (run: RunState) => InterestInfo;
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
  z.object({ kind: z.literal('finish'), id: z.enum(FINISH_IDS), relic: relicId }),
  z.object({ kind: z.literal('supply'), id: z.enum(SUPPLY_IDS) }),
]);

export const RunStateSchema: z.ZodType<RunState> = z.object({
  version: z.literal(5),
  notebook: z.enum(NOTEBOOK_IDS),
  ink: z.literal(INKS),
  relicPool: z.array(relicId),
  notebookPool: z.array(z.enum(NOTEBOOK_IDS)),
  enemyPool: z.array(z.enum(ENEMY_IDS)),
  path: z.array(z.enum(ENEMY_IDS)).length(FIGHT_COUNT),
  seed: z.number().int(),
  fight: count.min(1),
  stage: z.enum(['fight', 'shop', 'turn', 'won', 'lost']),
  gold: count,
  loadout: z.object({
    relics: z
      .array(z.object({ id: relicId, level: z.union([z.literal(1), z.literal(2), z.literal(3)]), finish: z.enum(FINISH_IDS).optional() }))
      .max(RELIC_IDS.length)
      .refine((rs) => new Set(rs.map((r) => r.id)).size === rs.length),
    techniques: z.object({ invert: technique, rotate: technique, swap: technique }),
  }),
  supplies: z.array(z.enum(SUPPLY_IDS)),
  spent: z.partialRecord(relicId, count),
  offers: z.array(z.object({ card, price: count, sold: z.boolean() })),
  rerolls: count,
  lastIncome: z.object({ interest: count, prize: count, flawless: count, items: count }).nullable(),
});
