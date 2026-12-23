import type { BattleState, RunState } from '@ttt/shared/contracts';
import { battleEngine } from '@ttt/shared/battle';
import { runEngine } from '@ttt/shared/run';

/** Luta da vez já encerrada, com a vida pedida. */
export function ended(run: RunState, status: 'won' | 'lost' = 'won', playerLife = 4): BattleState {
  return { ...battleEngine.start(run.loadout, runEngine.battleSeed(run), runEngine.battleConfig(run), run.gold), status, playerLife };
}

/** Loja depois da luta `fight`, com ouro e poderes à escolha. */
export function shopAfter(fight: number, patch: Partial<RunState> = {}, seed = 1): RunState {
  const run: RunState = { ...runEngine.start(seed), fight, ...patch, stage: 'fight' };
  return { ...runEngine.settle(run, ended(run)), gold: patch.gold ?? 100 };
}
