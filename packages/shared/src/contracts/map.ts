/**
 * Mapa da campanha (SPEC-023 §3 · ADR-020): etapas com ilhas de chefe e desvios. A tela só
 * conhece `MapView`; o que não está nela aparece como tinta.
 */

import { z } from 'zod';
import { ENEMY_IDS, type EnemyId } from './enemies';
import type { QuirkId } from './battle';
import type { SupplyId } from './supplies';

/** Bancas da loja: cada loja abre com duas. */
export const STALL_IDS = ['novelty', 'level', 'care', 'velha', 'chain', 'plays'] as const;
export type StallId = (typeof STALL_IDS)[number];

/** Etapas da campanha; daí em diante, cada etapa é uma página em branco. */
export const STAGE_COUNT = 3;

/** Lacaio, miniboss e chefe. */
export const FOE_RANKS = ['minion', 'elite', 'boss'] as const;
export type FoeRank = (typeof FOE_RANKS)[number];
export interface FightNode {
  readonly kind: 'fight';
  readonly rank: FoeRank;
  readonly enemy: EnemyId;
}
export type MapNode = FightNode | { readonly kind: 'shop' };

/** Uma opção (ponto fixo) ou duas (desvio). */
export type MapStep = readonly [MapNode] | readonly [MapNode, MapNode];
export type IslandRisk = 'calm' | 'dangerous';

export interface Island {
  readonly boss: EnemyId;
  readonly risk: IslandRisk;
  readonly steps: readonly MapStep[];
}

export interface MapStage {
  /** Uma na primeira etapa; nas outras, uma ou duas para escolher. */
  readonly islands: readonly [Island] | readonly [Island, Island];
  /** Chefe ainda não aberto, mostrado coberto de tinta. */
  readonly locked: EnemyId | null;
}

export type Branch = 0 | 1;

export interface MapPlace {
  /** 0 a 2 na campanha; acima disso, páginas em branco. */
  readonly stage: number;
  /** `null`: escolhendo a ilha. */
  readonly island: Branch | null;
  /** Opção tomada em cada passo já vencido desta ilha. */
  readonly trail: readonly Branch[];
  /** Opção do passo da vez; `null` enquanto se está no mapa. */
  readonly branch: Branch | null;
}

export type MapChoice =
  | { readonly kind: 'island'; readonly boss: EnemyId; readonly risk: IslandRisk; readonly life: number; /** Quem paga o ouro da ilha perigosa. */ readonly payer: FoeRank }
  | (FightNode & { readonly life: number; readonly prize: number; readonly loot: SupplyId | null; /** Mania do lacaio. */ readonly quirk: QuirkId | null })
  | { readonly kind: 'shop'; readonly stalls: readonly StallId[] };

export interface MapView {
  /** Quantos passos a ilha tem, contando os que ainda não se vê; 0 escolhendo a ilha. */
  readonly steps: number;
  /** 1 ou 2 no mapa; vazio dentro de uma luta ou loja. */
  readonly choices: readonly MapChoice[];
  readonly visited: readonly MapNode[];
  /** Chefe da ilha; `null` enquanto se escolhe. */
  readonly boss: EnemyId | null;
  /** Passos antes do chefe, sem contar o dele; `null` sem ilha ou com o chefe já vencido. */
  readonly stepsToBoss: number | null;
  readonly locked: EnemyId | null;
}

const enemy = z.enum(ENEMY_IDS);
const branch = z.union([z.literal(0), z.literal(1)]);
const node = z.discriminatedUnion('kind', [z.object({ kind: z.literal('fight'), rank: z.enum(FOE_RANKS), enemy }), z.object({ kind: z.literal('shop') })]);
const island = z.object({ boss: enemy, risk: z.enum(['calm', 'dangerous']), steps: z.array(z.union([z.tuple([node]), z.tuple([node, node])])).min(1) });

export const MapStageSchema = z.object({ islands: z.union([z.tuple([island]), z.tuple([island, island])]), locked: enemy.nullable() });
export const MapPlaceSchema = z.object({ stage: z.number().int().min(0), island: branch.nullable(), trail: z.array(branch), branch: branch.nullable() });
