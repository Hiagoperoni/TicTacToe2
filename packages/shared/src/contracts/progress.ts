/**
 * Contrato do progresso entre runs (SPEC-018 §3.1): cadernos, tintas e páginas lidas.
 * Um documento só, para caber na nuvem de cada loja (ADR-018).
 */

import { z } from 'zod';
import type { RelicId } from './battle';
import { ENEMY_IDS, type EnemyId } from './enemies';
import type { RunState } from './run';

/** Na ordem em que se abrem. */
export const NOTEBOOK_IDS = ['velho', 'receitas', 'contas', 'caligrafia', 'rascunho', 'capadura', 'rasgado'] as const;
export type NotebookId = (typeof NOTEBOOK_IDS)[number];

/** Dificuldade: cada tinta soma o seu peso e o seu prêmio aos das anteriores. */
export const INKS = [1, 2, 3, 4] as const;
export type Ink = (typeof INKS)[number];

/** Até a SPEC-020 eram seis (Verde e Roxa saíram): índice = tinta antiga, 0 = nenhuma. */
export const INK_FROM_SIX = [0, 1, 2, 2, 2, 3, 4] as const;

export interface NotebookRecord {
  /** Maior tinta vencida; 0 = nenhuma. */
  readonly bestInk: Ink | 0;
  /** Recorde de páginas em branco vencidas numa run. */
  readonly bestPage: number;
}

export interface Progress {
  readonly version: 3; // 3 desde a SPEC-021; a 1 e a 2 são convertidas ao ler
  /** Minibosses e chefes vencidos em todas as runs, mais o prêmio das tintas. Nunca diminui. */
  readonly pagesRead: number;
  readonly notebooks: Readonly<Partial<Record<NotebookId, NotebookRecord>>>;
  /** Chefes já vencidos: vencer um abre o par dele. */
  readonly beaten: readonly EnemyId[];
  /** Chefes que já estiveram no mapa de uma campanha. */
  readonly met: readonly EnemyId[];
}

export type Unlock =
  | { readonly kind: 'relic'; readonly id: RelicId }
  | { readonly kind: 'notebook'; readonly id: NotebookId }
  | { readonly kind: 'enemy'; readonly id: EnemyId };

export interface UnlockStep {
  readonly unlock: Unlock;
  /** Páginas lidas que faltam. */
  readonly missing: number;
}

export interface ProgressEngine {
  readonly empty: Progress;
  /** Tudo o que já se abriu, além do que todos têm no começo. */
  readonly unlocked: (progress: Progress) => readonly Unlock[];
  /** O que ainda está fechado, do mais próximo ao mais distante. */
  readonly pending: (progress: Progress) => readonly UnlockStep[];
  readonly relicPool: (progress: Progress) => readonly RelicId[];
  readonly notebooks: (progress: Progress) => readonly NotebookId[];
  /** Inimigos que podem ser sorteados. */
  readonly enemies: (progress: Progress) => readonly EnemyId[];
  /** Abertos e ainda sem nenhuma campanha: vêm com certeza na próxima. */
  readonly fresh: (progress: Progress) => readonly EnemyId[];
  /** Chamado uma vez ao começar uma campanha. */
  readonly begin: (progress: Progress, run: RunState) => Progress;
  /** Maior tinta disponível no caderno. */
  readonly topInk: (progress: Progress, notebook: NotebookId) => Ink;
  /** Chamado uma vez após cada `settle`; ignora o que não for uma luta recém-acertada. */
  readonly record: (progress: Progress, before: RunState, after: RunState) => Progress;
  /** Junta dois aparelhos: fica o maior de cada campo. */
  readonly merge: (a: Progress, b: Progress) => Progress;
}

const count = z.number().int().min(0);

const base = {
  pagesRead: count,
  notebooks: z.partialRecord(z.enum(NOTEBOOK_IDS), z.object({ bestInk: z.union([z.literal(0), z.literal(INKS)]), bestPage: count })),
};
const old = {
  pagesRead: count,
  notebooks: z.partialRecord(z.enum(NOTEBOOK_IDS), z.object({ bestInk: count.max(6).transform((i) => INK_FROM_SIX[i]!), bestPage: count })),
};
const enemies = z.array(z.enum(ENEMY_IDS));

/** Aceita também a 2 (seis tintas) e a 1 (SPEC-018), que não registrava inimigos. */
export const ProgressSchema: z.ZodType<Progress> = z.union([
  z.object({ version: z.literal(3), ...base, beaten: enemies, met: enemies }),
  z.object({ version: z.literal(2), ...old, beaten: enemies, met: enemies }).transform((p) => ({ ...p, version: 3 as const })),
  z.object({ version: z.literal(1), ...old }).transform((p) => ({ ...p, version: 3 as const, beaten: [], met: [] })),
]);
