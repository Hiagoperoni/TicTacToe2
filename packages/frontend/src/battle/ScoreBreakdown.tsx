/** De onde veio o dano (SPEC-014 I13): o que cada passo somou, em ordem, e o total. */

import type { ScoredHit, ScoreStep } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from '../copy/battle';
import { gainOf } from './sequence';

export function stepName(step: ScoreStep, hit: ScoredHit): string {
  if (step.source === 'base') return B.kinds[hit.kind];
  if (step.source === 'sharp') return B.sharp;
  return step.source === 'chain' ? B.chain : B.relics[step.source].name;
}

export function stepGain(hit: ScoredHit, i: number): string {
  const { force, mult, times } = gainOf(hit.steps, i);
  if (i === 0) return `${force}×${mult}`;
  if (times !== null) return `${B.mult} ×${times}`;
  return force > 0 ? `+${force} ${B.force}` : `+${mult} ${B.mult}`;
}

export function ScoreBreakdown({ hits }: { readonly hits: readonly ScoredHit[] }) {
  return (
    <div className="score" data-testid="score">
      {hits.map((hit) => {
        const last = hit.steps[hit.steps.length - 1]!;
        return (
          <p key={hit.kind} className={`score__hit score__hit--${hit.kind}`} data-testid="score-hit">
            {hit.steps.map((step, i) => (
              <span key={step.source} className="score__step">
                {stepName(step, hit)} <b>{stepGain(hit, i)}</b>
              </span>
            ))}
            <strong className="score__total">
              {hit.steps.length > 1 ? `${last.force}×${last.mult} = ` : '= '}
              {B.damage(hit.damage)}
            </strong>
          </p>
        );
      })}
    </div>
  );
}
