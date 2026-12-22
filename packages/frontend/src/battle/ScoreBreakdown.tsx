/** De onde veio o dano (SPEC-014 I13): cada passo da conta, em ordem, e o total. */

import type { ScoredHit, ScoreStep } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from '../copy/battle';

function sourceName(step: ScoreStep, hit: ScoredHit): string {
  if (step.source === 'base') return B.kinds[hit.kind];
  return step.source === 'chain' ? B.chain : B.relics[step.source].name;
}

export function ScoreBreakdown({ hits }: { readonly hits: readonly ScoredHit[] }) {
  return (
    <div className="score" data-testid="score">
      {hits.map((hit, row) => (
        <p key={hit.kind} className={`score__hit score__hit--${hit.kind}`} data-testid="score-hit">
          {hit.steps.map((step, i) => (
            <span key={step.source} className="score__step" style={{ animationDelay: `${(row * 2 + i) * 130}ms` }}>
              {sourceName(step, hit)} <b>{step.force}×{step.mult}</b>
            </span>
          ))}
          <strong className="score__total" style={{ animationDelay: `${(row * 2 + hit.steps.length) * 130}ms` }}>
            {B.damage(hit.damage)}
          </strong>
        </p>
      ))}
    </div>
  );
}
