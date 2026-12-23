/** Runs num ponto certo do mapa, sem jogar o que vem antes. */

import type { Branch, EnemyId, Island, MapNode, MapStep, RunState, ShopCard, StallId } from '@ttt/shared/contracts';
import { STAGE_BOSSES, nodeOf, runEngine } from '@ttt/shared/run';

const BOSS_STEP = [2, 4, 5] as const;

export function placed(run: RunState, stage: number, step: number, branch: Branch | null = 0): RunState {
  const next: RunState = { ...run, place: { stage, island: 0, trail: Array.from({ length: step }, () => 0 as const), branch } };
  return { ...next, stage: nodeOf(next)?.kind ?? 'map' };
}

/** A run na luta contra este chefe, numa ilha calma. */
export function versus(enemy: EnemyId, run: RunState = runEngine.start(1)): RunState {
  const stage = STAGE_BOSSES.findIndex((ids) => ids.includes(enemy));
  const swap = (node: MapNode): MapNode => (node.kind === 'fight' ? { ...node, enemy } : node);
  const { islands } = run.map[stage]!;
  const island: Island = { boss: enemy, risk: 'calm', steps: islands[0].steps.map((step) => step.map(swap) as unknown as MapStep) };
  const map = run.map.map((s, i) => (i === stage ? { islands: [island] as [Island], locked: null } : s));
  return placed({ ...run, map }, stage, BOSS_STEP[stage]!);
}

/** Loja aberta depois do primeiro lacaio da segunda etapa. */
export function shopping(patch: Partial<RunState> = {}): RunState {
  const run = placed(runEngine.start(1, patch.notebook === undefined ? {} : { notebook: patch.notebook }), 1, 1, null);
  return { ...runEngine.choose({ ...run, gold: 60 }, 1), gold: 8, ...patch };
}

export const offer = (card: ShopCard, price = 3, stall: StallId = 'novelty') => ({ card, price, sold: false, stall });
