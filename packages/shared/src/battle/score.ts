/**
 * Conta do dano (SPEC-014 §2.2–2.3): base → corrente → relíquias da esquerda para a
 * direita. Cada passo que muda a conta é registrado para a tela explicar o dano.
 */

import type { BattleConfig, HitKind, RelicId, ScoredHit, ScoreStep } from '../contracts/battle';

export interface HitContext {
  readonly kind: HitKind;
  /** `null` na Execução. */
  readonly board: number | null;
  readonly hasDiagonal: boolean;
  /** O chefe foi mandado para um quadrante aberto que o jogador pode fechar. */
  readonly ambush: boolean;
  /** Elos com bônus: fechamentos seguidos além do primeiro. */
  readonly links: number;
  readonly lifeLost: number;
}

interface Tally {
  readonly force: number;
  readonly mult: number;
}

const CORNERS: readonly number[] = [0, 2, 6, 8];

export const RELIC_NUMBERS = {
  esquadroMult: 4,
  cantoneiraTimes: 2,
  emboscadaMult: 2,
  brasaMultPerLink: 2,
  cicatrizForcePerLife: 10,
} as const;

const RELICS: Readonly<Record<RelicId, (t: Tally, ctx: HitContext) => Tally>> = {
  esquadro: (t, c) => (c.hasDiagonal ? { ...t, mult: t.mult + RELIC_NUMBERS.esquadroMult } : t),
  cantoneira: (t, c) => (c.board !== null && CORNERS.includes(c.board) ? { ...t, mult: t.mult * RELIC_NUMBERS.cantoneiraTimes } : t),
  emboscada: (t, c) => (c.ambush ? { ...t, mult: t.mult + RELIC_NUMBERS.emboscadaMult } : t),
  brasa: (t, c) => ({ ...t, mult: t.mult + c.links * RELIC_NUMBERS.brasaMultPerLink }),
  cicatriz: (t, c) => ({ ...t, force: t.force + c.lifeLost * RELIC_NUMBERS.cicatrizForcePerLife }),
};

export function scoreHit(ctx: HitContext, relics: readonly RelicId[], config: BattleConfig): ScoredHit {
  let tally: Tally = config.base[ctx.kind];
  const steps: ScoreStep[] = [{ source: 'base', force: tally.force, mult: tally.mult }];
  const step = (source: ScoreStep['source'], next: Tally): void => {
    if (next.force === tally.force && next.mult === tally.mult) return;
    tally = next;
    steps.push({ source, force: next.force, mult: next.mult });
  };
  step('chain', { ...tally, mult: tally.mult + ctx.links });
  for (const relic of relics) step(relic, RELICS[relic](tally, ctx));
  return { kind: ctx.kind, board: ctx.board, steps, damage: tally.force * tally.mult };
}
