/** Ouro da run (SPEC-015 §2.2): juros sobre o que foi guardado, prêmio e bônus. */

import type { Income, InterestInfo, RunRules } from '../contracts';
import { RUN_CONFIG as C } from './config';

export function interest(gold: number, max: number): InterestInfo {
  const now = Math.min(max, Math.floor(gold / C.interestStep));
  return { now, toNext: now === max ? null : (now + 1) * C.interestStep - gold };
}

export function incomeOf(gold: number, fight: number, flawless: boolean, rules: RunRules, interestFactor = 1, items = 0): Income {
  const prize = C.prizes[Math.min(fight, C.prizes.length) - 1]!;
  return { interest: interest(gold, rules.interestMax).now * interestFactor, prize: prize + rules.prizeBonus, flawless: flawless ? rules.flawless : 0, items };
}

export const totalIncome = (i: Income): number => i.interest + i.prize + i.flawless + i.items;
