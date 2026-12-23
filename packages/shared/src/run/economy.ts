/** Ouro da run (SPEC-015 §2.2): juros sobre o que foi guardado, prêmio e bônus. */

import type { Income, InterestInfo } from '../contracts';
import { RUN_CONFIG as C } from './config';

export function interest(gold: number): InterestInfo {
  const now = Math.min(C.interestMax, Math.floor(gold / C.interestStep));
  return { now, toNext: now === C.interestMax ? null : (now + 1) * C.interestStep - gold };
}

export function incomeOf(gold: number, fight: number, flawless: boolean, interestFactor = 1): Income {
  return { interest: interest(gold).now * interestFactor, prize: C.prizes[fight - 1] ?? 0, flawless: flawless ? C.flawless : 0 };
}

export const totalIncome = (i: Income): number => i.interest + i.prize + i.flawless;
