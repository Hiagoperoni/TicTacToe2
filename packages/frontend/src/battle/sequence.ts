/**
 * Sequência do golpe (SPEC-014 I17): cada passo da conta ganha o seu momento, e a vida
 * do chefe só cai quando a conta termina.
 */

import type { BattleEvent, ScoredHit, ScoreStep } from '@ttt/shared/contracts';

/** `slash`: a Professora corta a jogada repetida, e isso se vê acontecer. */
export const SEQUENCE_MS = { step: 520, slash: 1_000, land: 950 } as const;

export interface HitFrame {
  readonly hit: ScoredHit;
  /** Passos da conta já revelados. */
  readonly shown: number;
  /** O dano chegou ao chefe. */
  readonly landed: boolean;
  /** Dano total que já chegou, somando os golpes anteriores da mesma ação. */
  readonly dealt: number;
  readonly ms: number;
}

export const hitsIn = (events: readonly BattleEvent[]): ScoredHit[] => events.flatMap((e) => (e.type === 'bossHit' ? [e.hit] : []));

export function hitFrames(events: readonly BattleEvent[]): HitFrame[] {
  let dealt = 0;
  return hitsIn(events).flatMap((hit) => {
    const steps = hit.steps.map(({ source }, i): HitFrame => ({ hit, shown: i + 1, landed: false, dealt, ms: SEQUENCE_MS[source === 'repeat' ? 'slash' : 'step'] }));
    dealt += hit.damage;
    return [...steps, { hit, shown: hit.steps.length, landed: true, dealt, ms: SEQUENCE_MS.land }];
  });
}

/** O que um passo acrescentou à conta. */
export interface StepGain {
  readonly force: number;
  readonly mult: number;
  /** Multiplicou o Mult em vez de somar. */
  readonly times: number | null;
}

/** Relíquias que multiplicam em vez de somar. */
const TIMES: ReadonlySet<ScoreStep['source']> = new Set(['cantoneira', 'miolo', 'ultimafolha', 'apontador']);

export function gainOf(steps: readonly ScoreStep[], i: number): StepGain {
  const step = steps[i]!;
  const before = steps[i - 1] ?? { force: 0, mult: 0 };
  const times = TIMES.has(step.source) ? step.mult / before.mult : null;
  return { force: step.force - before.force, mult: step.mult - before.mult, times };
}
