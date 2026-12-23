/** Tintas (SPEC-018 §2.2): a dificuldade. A tinta N aplica as regras de 1 a N. */

import type { Ink, RunRules } from '../contracts';

export const INK_RULES: Readonly<Record<Ink, (rules: RunRules) => RunRules>> = {
  1: (r) => r,
  2: (r) => ({ ...r, bossLifeFactor: r.bossLifeFactor * 1.15 }),
  3: (r) => ({ ...r, flawless: 0 }),
  4: (r) => ({ ...r, strikeSooner: r.strikeSooner + 1 }),
  5: (r) => ({ ...r, playerLife: r.playerLife - 1 }),
  6: (r) => ({ ...r, smarter: r.smarter + 1 }),
};

export function withInks(rules: RunRules, ink: Ink): RunRules {
  return ([1, 2, 3, 4, 5, 6] as const).filter((i) => i <= ink).reduce((r, i) => INK_RULES[i](r), rules);
}
