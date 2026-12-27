/** Regras de uma luta: inimigo do ponto, caderno, tintas, folhas e materiais juntos. */

import type { BattleConfig, FightNode, RunState } from '../contracts';
import type { Difficulty } from '../ai/difficulty';
import { BATTLE_CONFIG, SHEET_STEP } from '../battle';
import { RUN_CONFIG } from './config';
import { foeOf } from './foes';
import { withSupplies } from './items';
import { nodeOf, pageOf } from './map';
import { rulesOf } from './notebooks';

/** Para no Difícil: o Mestre do jogo clássico pensa seis vezes mais e não foi calibrado para a luta. */
const LEVELS: readonly Difficulty[] = ['iniciante', 'casual', 'competitivo'];
const smarter = (level: Difficulty, by: number): Difficulty => LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(level) + by)]!;

/** Vida de um inimigo, com o peso de caderno e tinta. */
export const lifeFor = (run: RunState, node: FightNode): number => Math.round(foeOf(run, node).life * rulesOf(run).bossLifeFactor);

/** A luta do ponto atual. */
export function fightOf(run: RunState): FightNode {
  const node = nodeOf(run);
  if (node?.kind !== 'fight') throw new RangeError('não há luta neste ponto');
  return node;
}

export function battleConfig(run: RunState): BattleConfig {
  const rules = rulesOf(run);
  const node = fightOf(run);
  const { phases, headStart, quirk, secondPage, greed = null, repeatDivisor = 1 } = foeOf(run, node);
  const sooner = rules.strikeSooner + Math.floor(pageOf(run) / RUN_CONFIG.endless.soonerEvery);
  const { base, velha } = BATTLE_CONFIG;
  const config: BattleConfig = {
    ...BATTLE_CONFIG,
    playerLife: rules.playerLife,
    startLife: run.life,
    headStart,
    quirk,
    secondPage,
    relicSlots: rules.relicSlots,
    chainMult: rules.chainMult,
    startChain: run.sheets.chainStart * SHEET_STEP.chainStart,
    sheets: run.sheets,
    velha: { ...velha, max: velha.max + run.sheets.velhaMax * SHEET_STEP.velhaMax },
    base: {
      straight: { ...base.straight, force: rules.force.straight },
      diagonal: { ...base.diagonal, force: rules.force.diagonal },
      double: { ...base.double, force: rules.force.double },
      execution: { ...base.execution, force: rules.force.execution },
    },
    bossLife: lifeFor(run, node),
    greed,
    grip: RUN_CONFIG.grip[Math.min(run.place.stage, RUN_CONFIG.grip.length - 1)]!,
    // Sem golpe por turnos para adiantar, a Professora corta mais.
    repeatDivisor: repeatDivisor > 1 && sooner > 0 ? repeatDivisor + (node.rank === 'boss' ? 1 : 0.5) : repeatDivisor,
    phases: phases.slice(0, rules.boards).map((p) => ({
      strike: p.strike,
      strikeEvery: p.strike === 'none' ? p.strikeEvery : Math.max(RUN_CONFIG.minStrikeEvery, p.strikeEvery - sooner),
      difficulty: smarter(p.difficulty, rules.smarter),
    })),
  };
  return withSupplies(config, run.supplies);
}
