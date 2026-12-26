/**
 * Simulação de lutas para calibrar `config.ts` (SPEC-014 §5.3). Determinística: teto de
 * iterações no lugar do relógio. Usa a IA, por isso fica fora de `battle/index.ts`.
 */

import { optionsFor, type Difficulty } from '../ai/difficulty';
import { search } from '../ai/mcts';
import { createRng } from '../ai/rng';
import type { BattleConfig, BattleLoadout, BattleState, RelicId, ScoreStep } from '../contracts/battle';
import type { GameState, Move } from '../domain';
import { BATTLE_CONFIG } from './config';
import { battleEngine as engine } from './engine';
import { foeMove, thinkingOf } from './foe-move';
import { carefulPlan, comboPlan, mediumPlan, type Plan } from './sim-policies';

export type SimPolicy = 'classic' | 'combo' | 'careful' | 'medium';

export interface SimOptions {
  readonly config?: BattleConfig;
  /** Ouro levado para a luta. */
  readonly purse?: number;
  /** Iterações do jogador simulado por lance. */
  readonly playerIterations: number;
  /** Teto do chefe por nível: imita o que os 45 ms do jogo real permitem num PC (medido: cerca de 1.800). */
  readonly bossIterations: Readonly<Partial<Record<Difficulty, number>>>;
}

export const SIM_DEFAULTS: SimOptions = { playerIterations: 400, bossIterations: { iniciante: 300, casual: 3_000, competitivo: 1_800, mestre: 1_800 } };

export interface FightReport {
  /** Estado final, para a simulação da run acertar as contas. */
  readonly end: BattleState;
  readonly won: boolean;
  readonly lossReason: BattleState['lossReason'];
  readonly playerMoves: number;
  readonly boards: number;
  readonly closures: number;
  /** Fechamentos com bônus de corrente. */
  readonly chained: number;
  readonly executions: number;
  readonly damage: number;
  /** Maior golpe. */
  readonly best: number;
  readonly executionDamage: number;
  /** Dano que não existiria sem a Velha. */
  readonly velhaDamage: number;
  readonly velhaGained: number;
  /** Quantas vezes cada passo entrou numa conta. */
  readonly sources: Readonly<Partial<Record<ScoreStep['source'], number>>>;
}

/** Quanto do dano veio do Mult da Velha, na proporção em que ela aumentou a conta. */
function velhaShare(steps: readonly ScoreStep[], damage: number): number {
  const at = steps.findIndex((s) => s.source === 'velha');
  return at < 1 ? 0 : damage * (1 - steps[at - 1]!.mult / steps[at]!.mult);
}

export function simulateFight(loadout: BattleLoadout, policy: SimPolicy, seed: number, options: SimOptions = SIM_DEFAULTS): FightReport {
  let b = engine.start(loadout, seed, options.config ?? BATTLE_CONFIG, options.purse);
  let ply = 0;
  const eye = createRng(seed * 7_919 + 1);
  const tally = { playerMoves: 0, closures: 0, chained: 0, executions: 0, damage: 0, best: 0, executionDamage: 0, velhaDamage: 0, velhaGained: 0 };
  const sources: Partial<Record<ScoreStep['source'], number>> = {};

  const note = (next: BattleState): BattleState => {
    for (const event of next.events) {
      if (event.type === 'velha') tally.velhaGained += event.gained;
      if (event.type !== 'bossHit') continue;
      const { hit } = event;
      tally.damage += hit.damage;
      tally.best = Math.max(tally.best, hit.damage);
      tally.velhaDamage += velhaShare(hit.steps, hit.damage);
      if (hit.kind === 'execution') {
        tally.executions++;
        tally.executionDamage += hit.damage;
      } else {
        tally.closures++;
        if (hit.steps.some((s) => s.source === 'chain')) tally.chained++;
      }
      for (const s of hit.steps) sources[s.source] = (sources[s.source] ?? 0) + 1;
    }
    return next;
  };
  const think = (state: GameState, level: Difficulty, iterations: number): Move => {
    const { move } = search(state, { ...optionsFor(level, seed * 1_000 + ply), iterations, timeBudgetMs: 0 });
    if (move === null) throw new Error('simulação sem lance legal');
    return move;
  };

  while (b.status === 'fighting') {
    ply++;
    if (b.game.player === 2) {
      const difficulty = thinkingOf(b);
      const cap = options.bossIterations[difficulty] ?? SIM_DEFAULTS.playerIterations;
      b = note(engine.bossMove(b, foeMove(b, think(b.game, difficulty, cap), seed)));
      continue;
    }
    const plan: Plan = policy === 'classic' ? { gain: 0, technique: null, move: null } : policy === 'combo' ? comboPlan(b) : policy === 'medium' ? mediumPlan(b, eye) : carefulPlan(b);
    if (plan.technique !== null) {
      b = note(engine.useTechnique(b, plan.technique));
      if (b.status !== 'fighting') break;
    }
    b = note(engine.playMove(b, plan.move ?? think(b.game, 'competitivo', options.playerIterations)));
    tally.playerMoves++;
  }
  return { won: b.status === 'won', end: b, lossReason: b.lossReason, boards: b.boardNumber, ...tally, sources };
}

/** Todas as combinações de `size` relíquias, na ordem do catálogo. */
export function relicBuilds(ids: readonly RelicId[], size: number): RelicId[][] {
  if (size === 0) return [[]];
  return ids.flatMap((id, i) => relicBuilds(ids.slice(i + 1), size - 1).map((rest) => [id, ...rest]));
}
