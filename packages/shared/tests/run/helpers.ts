import { STAGE_COUNT, type BattleState, type Branch, type MapPlace, type RunState, type StartOptions } from '@ttt/shared/contracts';
import { battleEngine } from '@ttt/shared/battle';
import { nodeOf, runEngine } from '@ttt/shared/run';
import { islandOf } from '@ttt/shared/run/map';

/** Luta da vez já encerrada, com a vida pedida. */
export function ended(run: RunState, status: 'won' | 'lost' = 'won', playerLife = run.life): BattleState {
  return { ...battleEngine.start(run.loadout, runEngine.battleSeed(run), runEngine.battleConfig(run), run.gold), status, playerLife };
}

/** Ponto em que se está jogando: dá uma opção a cada passo até chegar lá. */
export interface Spot {
  readonly stage: number;
  readonly step: number;
  readonly branch?: Branch | null;
  readonly island?: Branch;
}

/** Põe a run num ponto do mapa sem jogar o que vem antes. */
export function placed(run: RunState, { stage, step, branch = 0, island = 0 }: Spot): RunState {
  const place: MapPlace = { stage, island, trail: Array.from({ length: step }, () => 0 as const), branch };
  const next: RunState = { ...run, place };
  const kind = nodeOf(next)?.kind;
  if (islandOf(next) === null) throw new Error('ponto fora do mapa');
  return { ...next, stage: kind === undefined ? 'map' : kind };
}

/** Passo do chefe em cada etapa; nas páginas em branco, o terceiro. */
export const BOSS_STEP = [2, 2, 3] as const;
export const atBoss = (run: RunState, stage: number, island: Branch = 0): RunState => placed(run, { stage, step: stage < STAGE_COUNT ? BOSS_STEP[stage]! : 2, island });

/** Loja de verdade num passo do mapa: a de depois do chefe da segunda ilha, se nada for pedido. */
export function shopAt(patch: Partial<RunState> = {}, spot: Spot = { stage: 1, step: 3 }, seed = 1, setup: StartOptions = {}): RunState {
  const run = placed({ ...runEngine.start(seed, setup), gold: 100, ...patch }, { ...spot, branch: null });
  const shop = runEngine.view(run).choices.findIndex((c) => c.kind === 'shop');
  return runEngine.choose(run, shop as Branch);
}
