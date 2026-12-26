/**
 * Sequência do golpe (SPEC-014 I17): cada passo da conta ganha o seu momento, e a vida
 * do chefe só cai quando a conta termina.
 */

import type { BattleEvent, ScoredHit, ScoreStep } from '@ttt/shared/contracts';

/** `slash`: a Professora corta a jogada repetida, e isso se vê acontecer. */
export const SEQUENCE_MS = { step: 520, slash: 1_000, land: 950 } as const;

/** Conta comprida acelera sozinha: do quarto passo em diante, cada um é mais rápido que o anterior. */
export const stepMs = (i: number): number => Math.round(SEQUENCE_MS.step * Math.max(0.38, 1 - Math.max(0, i - 2) * 0.16));

export interface HitFrame {
  readonly hit: ScoredHit;
  /** Passos da conta já revelados. */
  readonly shown: number;
  /** O dano chegou ao chefe. */
  readonly landed: boolean;
  /** Dano total que já chegou, somando os golpes anteriores da mesma ação. */
  readonly dealt: number;
  /** Vida do chefe depois do último golpe que chegou; `null` antes do primeiro. */
  readonly left: number | null;
  /** Quanto ele perdeu de fato, quando se segurou ao virar a página; `null` = o golpe entrou inteiro. */
  readonly held: number | null;
  readonly ms: number;
}

export const hitsIn = (events: readonly BattleEvent[]): ScoredHit[] => events.flatMap((e) => (e.type === 'bossHit' ? [e.hit] : []));

export function hitFrames(events: readonly BattleEvent[]): HitFrame[] {
  let dealt = 0;
  let left: number | null = null;
  return events.flatMap((event) => {
    if (event.type !== 'bossHit') return [];
    const { hit } = event;
    const steps = hit.steps.map(({ source }, i): HitFrame => ({ hit, shown: i + 1, landed: false, dealt, left, held: null, ms: source === 'repeat' ? SEQUENCE_MS.slash : stepMs(i) }));
    dealt += hit.damage;
    left = event.left;
    return [...steps, { hit, shown: hit.steps.length, landed: true, dealt, left, held: left > 0 && event.taken < hit.damage ? event.taken : null, ms: SEQUENCE_MS.land }];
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
const TIMES: ReadonlySet<ScoreStep['source']> = new Set(['cantoneira', 'miolo', 'ultimafolha', 'apontador', 'defuse']);

export function gainOf(steps: readonly ScoreStep[], i: number): StepGain {
  const step = steps[i]!;
  const before = steps[i - 1] ?? { force: 0, mult: 0 };
  const times = TIMES.has(step.source) ? step.mult / before.mult : null;
  return { force: step.force - before.force, mult: step.mult - before.mult, times };
}
