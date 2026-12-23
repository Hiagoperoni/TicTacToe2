/**
 * Conta do dano (SPEC-014 §2.2–2.3): base → corrente → Velha → técnica afiada → relíquias da
 * esquerda para a direita. Cada passo que muda a conta é registrado para a tela explicar o dano.
 */

import type { BattleConfig, HitKind, OwnedRelic, RelicId, ScoredHit, ScoreStep } from '../contracts/battle';
import { RELIC_LEVELS, SHARP_MULT } from './config';

export interface HitContext {
  readonly kind: HitKind;
  /** `null` na Execução. */
  readonly board: number | null;
  readonly hasDiagonal: boolean;
  /** O chefe foi mandado para um quadrante aberto que o jogador pode fechar. */
  readonly ambush: boolean;
  /** Elos com bônus: fechamentos seguidos além do primeiro. */
  readonly links: number;
  /** Velhas guardadas, todas gastas neste golpe. */
  readonly velha: number;
  readonly lifeLost: number;
  /** Fechou no turno em que usou uma técnica afiada. */
  readonly sharp: boolean;
}

interface Tally {
  readonly force: number;
  readonly mult: number;
}

const CORNERS: readonly number[] = [0, 2, 6, 8];

type Effect = (t: Tally, ctx: HitContext, power: number) => Tally;

const RELICS: Readonly<Record<RelicId, Effect>> = {
  esquadro: (t, c, n) => (c.hasDiagonal ? { ...t, mult: t.mult + n } : t),
  cantoneira: (t, c, n) => (c.board !== null && CORNERS.includes(c.board) ? { ...t, mult: t.mult * n } : t),
  emboscada: (t, c, n) => (c.ambush ? { ...t, mult: t.mult + n } : t),
  brasa: (t, c, n) => ({ ...t, mult: t.mult + c.links * n }),
  cicatriz: (t, c, n) => ({ ...t, force: t.force + c.lifeLost * n }),
};

export function scoreHit(ctx: HitContext, relics: readonly OwnedRelic[], config: BattleConfig): ScoredHit {
  let tally: Tally = config.base[ctx.kind];
  const steps: ScoreStep[] = [{ source: 'base', force: tally.force, mult: tally.mult }];
  const step = (source: ScoreStep['source'], next: Tally): void => {
    if (next.force === tally.force && next.mult === tally.mult) return;
    tally = next;
    steps.push({ source, force: next.force, mult: next.mult });
  };
  step('chain', { ...tally, mult: tally.mult + ctx.links });
  step('velha', { ...tally, mult: tally.mult + ctx.velha * config.velha.mult });
  if (ctx.sharp && ctx.kind !== 'execution') step('sharp', { ...tally, mult: tally.mult + SHARP_MULT });
  for (const { id, level } of relics) step(id, RELICS[id](tally, ctx, RELIC_LEVELS[id][level]));
  return { kind: ctx.kind, board: ctx.board, steps, damage: tally.force * tally.mult };
}
