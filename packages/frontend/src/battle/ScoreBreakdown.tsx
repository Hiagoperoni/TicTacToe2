/** De onde veio o dano (SPEC-014 I13): o que cada passo somou, em ordem, e o total. */

import type { ScoredHit, ScoreStep } from '@ttt/shared/contracts';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { gainOf } from './sequence';

export function stepName(t: Translate, step: ScoreStep, hit: ScoredHit): string {
  if (step.source === 'base') return t(`battle.kind.${hit.kind}`);
  if (step.source === 'sharp') return t('technique.sharp');
  if (step.source === 'velha') return t('battle.velha');
  return step.source === 'chain' ? t('battle.chain') : t(`relic.${step.source}.name`);
}

export function stepGain(t: Translate, hit: ScoredHit, i: number): string {
  const { force, mult, times } = gainOf(hit.steps, i);
  if (i === 0) return `${force}×${mult}`;
  if (times !== null) return `${t('battle.mult')} ×${times}`;
  return force > 0 ? `+${force} ${t('battle.force')}` : `+${mult} ${t('battle.mult')}`;
}

export function ScoreBreakdown({ hits }: { readonly hits: readonly ScoredHit[] }) {
  const t = useT();
  return (
    <div className="score" data-testid="score">
      {hits.map((hit) => {
        const last = hit.steps[hit.steps.length - 1]!;
        return (
          <p key={hit.kind} className={`score__hit score__hit--${hit.kind}`} data-testid="score-hit">
            {hit.steps.map((step, i) => (
              <span key={step.source} className="score__step">
                {stepName(t, step, hit)} <b dir="ltr">{stepGain(t, hit, i)}</b>
              </span>
            ))}
            <strong className="score__total">
              <bdi dir="ltr">{hit.steps.length > 1 ? `${last.force}×${last.mult} = ` : '= '}</bdi>
              {t('battle.damage', { n: hit.damage })}
            </strong>
          </p>
        );
      })}
    </div>
  );
}
