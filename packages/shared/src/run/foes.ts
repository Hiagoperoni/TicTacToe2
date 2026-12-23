/** Quem se enfrenta em cada ponto (SPEC-023 §2.3): lacaio, miniboss e chefe. */

import type { BattlePhase, FightNode, IslandRisk, RunState } from '../contracts';
import { ENEMIES, FOES, RISK, RUN_CONFIG, type EnemyConfig } from './config';
import { islandOf, pageOf } from './map';

/** Golpe especial do chefe em versão leve: 2 turnos mais lento, ou metade da regra dele. */
function elite({ phases, greed, repeatDivisor }: EnemyConfig): Pick<EnemyConfig, 'phases' | 'greed' | 'repeatDivisor'> {
  const { difficulty, slower, steal } = FOES.elite;
  return {
    phases: phases.map((p): BattlePhase => ({ strike: p.strike, strikeEvery: p.strike === 'none' ? 0 : p.strikeEvery + slower, difficulty })),
    ...(greed === undefined ? {} : { greed: { steal, brokeDamage: 0 } }),
    ...(repeatDivisor === undefined ? {} : { repeatDivisor: 1 + (repeatDivisor - 1) / 2 }),
  };
}

/** Vida sem o peso de caderno e tinta. */
function lifeOf(run: RunState, { rank, enemy }: FightNode, risk: IslandRisk): number {
  const page = pageOf(run);
  const { life, lifeGrowth } = RUN_CONFIG.endless;
  const boss = page === 0 ? ENEMIES[enemy].life : life * lifeGrowth ** page;
  if (rank === 'boss') return boss * RISK[risk].life;
  if (page > 0) return boss * FOES.pageMinion;
  return FOES[rank].life[run.place.stage]!;
}

export interface Foe extends Pick<EnemyConfig, 'phases' | 'greed' | 'repeatDivisor'> {
  readonly life: number;
  readonly headStart: number;
}

export function foeOf(run: RunState, node: FightNode): Foe {
  const life = lifeOf(run, node, islandOf(run)?.risk ?? 'calm');
  const boss = ENEMIES[node.enemy];
  if (node.rank === 'boss') return { ...boss, life, headStart: 0 };
  if (node.rank === 'elite') return { ...elite(boss), life, headStart: 0 };
  const difficulty = FOES.minion.difficulty[Math.min(run.place.stage, FOES.minion.difficulty.length - 1)]!;
  return { phases: boss.phases.map(() => ({ strike: 'none', strikeEvery: 0, difficulty })), life, headStart: FOES.minion.headStart };
}

/** Prêmio de tabela mais o da ilha perigosa, pago pelo miniboss: antes da última loja, sempre serve. */
export const prizeOf = (run: RunState, rank: FightNode['rank']): number =>
  FOES[rank].prize + (rank === 'elite' ? RISK[islandOf(run)?.risk ?? 'calm'].prize : 0);
