/** Ouro da run (SPEC-015 §2.2 · SPEC-023 §2.3): prêmio em toda luta; juros, do Grande Borrão e do chefe. */

import type { FightNode, FoeRank, Income, InterestInfo, RunState } from '../contracts';
import { ENEMIES, RUN_CONFIG as C } from './config';
import { prizeOf } from './foes';
import { itemGold } from './items';
import { rulesOf } from './notebooks';

export function interest(gold: number, max: number): InterestInfo {
  const now = Math.min(max, Math.floor(gold / C.interestStep));
  return { now, toNext: now === max ? null : (now + 1) * C.interestStep - gold };
}

/** Prêmio de um inimigo, com o que caderno e tinta somam. */
export const prizeFor = (run: RunState, rank: FoeRank): number => Math.max(0, prizeOf(run, rank) + rulesOf(run).prizeBonus);

/** `purse`: o ouro que sobrou da luta. */
export function incomeOf(run: RunState, { rank, enemy }: FightNode, purse: number, flawless: boolean): Income {
  const rules = rulesOf(run);
  return {
    interest: rank !== 'minion' ? interest(purse, rules.interestMax).now * (rank === 'boss' ? (ENEMIES[enemy].interestFactor ?? 1) : 1) : 0,
    prize: prizeFor(run, rank),
    flawless: flawless && rank !== 'minion' ? rules.flawless : 0,
    items: itemGold(run.loadout.relics),
  };
}

export const totalIncome = (i: Income): number => i.interest + i.prize + i.flawless + i.items;
