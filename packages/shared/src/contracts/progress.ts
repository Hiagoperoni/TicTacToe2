/**
 * Contrato do progresso entre runs (SPEC-018 §3.1): cadernos, tintas e páginas lidas.
 * Um documento só, para caber na nuvem de cada loja (ADR-018).
 */

import { z } from 'zod';
import type { RelicId } from './battle';
import type { RunState } from './run';

/** Na ordem em que se abrem. */
export const NOTEBOOK_IDS = ['velho', 'receitas', 'contas', 'caligrafia', 'rascunho', 'capadura', 'rasgado'] as const;
export type NotebookId = (typeof NOTEBOOK_IDS)[number];

/** Dificuldade: cada tinta soma a sua regra às anteriores. */
export const INKS = [1, 2, 3, 4, 5, 6] as const;
export type Ink = (typeof INKS)[number];

export interface NotebookRecord {
  /** Maior tinta vencida; 0 = nenhuma. */
  readonly bestInk: Ink | 0;
  /** Recorde de páginas em branco vencidas numa run. */
  readonly bestPage: number;
}

export interface Progress {
  readonly version: 1;
  /** Lutas vencidas em todas as runs. Nunca diminui. */
  readonly pagesRead: number;
  readonly notebooks: Readonly<Partial<Record<NotebookId, NotebookRecord>>>;
}

export type Unlock =
  | { readonly kind: 'relic'; readonly id: RelicId }
  | { readonly kind: 'notebook'; readonly id: NotebookId };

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
  /** Maior tinta disponível no caderno. */
  readonly topInk: (progress: Progress, notebook: NotebookId) => Ink;
  /** Chamado uma vez após cada `settle`; ignora o que não for uma luta recém-acertada. */
  readonly record: (progress: Progress, before: RunState, after: RunState) => Progress;
  /** Junta dois aparelhos: fica o maior de cada campo. */
  readonly merge: (a: Progress, b: Progress) => Progress;
}

const count = z.number().int().min(0);

export const ProgressSchema: z.ZodType<Progress> = z.object({
  version: z.literal(1),
  pagesRead: count,
  notebooks: z.partialRecord(z.enum(NOTEBOOK_IDS), z.object({ bestInk: z.union([z.literal(0), z.literal(INKS)]), bestPage: count })),
});
