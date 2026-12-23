/** Tintas (SPEC-021 §2.1): a dificuldade. A tinta N aplica as regras de 1 a N: peso e prêmio. */

import { INKS, type Ink, type RunRules } from '../contracts';

export const INK_RULES: Readonly<Record<Ink, (rules: RunRules) => RunRules>> = {
  1: (r) => r,
  2: (r) => ({ ...r, bossLifeFactor: r.bossLifeFactor * 1.25, prizeBonus: r.prizeBonus + 1, pageBonus: 3 }),
  3: (r) => ({ ...r, playerLife: r.playerLife - 1, shopSize: r.shopSize + 1, pageBonus: 6 }),
  4: (r) => ({ ...r, smarter: r.smarter + 1, strikeSooner: r.strikeSooner + 1, relicSlots: r.relicSlots + 1, pageBonus: 10 }),
};

export function withInks(rules: RunRules, ink: Ink): RunRules {
  return INKS.filter((i) => i <= ink).reduce((r, i) => INK_RULES[i](r), rules);
}
