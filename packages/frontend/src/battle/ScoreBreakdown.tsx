/** De onde veio o dano (SPEC-014 I13): o que cada passo somou, em ordem, e o total. */

import { FINISH_IDS, SHEET_IDS, type FinishId, type RelicId, type SheetId, type ScoredHit, type ScoreStep } from '@ttt/shared/contracts';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { gainOf } from './sequence';

const isSheet = (id: FinishId | RelicId | SheetId): id is SheetId => (SHEET_IDS as readonly string[]).includes(id);
const isFinish = (id: FinishId | RelicId): id is FinishId => (FINISH_IDS as readonly string[]).includes(id);

export function stepName(t: Translate, step: ScoreStep, hit: ScoredHit): string {
  if (step.source === 'base') return t(`battle.kind.${hit.kind}`);
  if (step.source === 'sharp') return t('technique.sharp');
  if (step.source === 'repeat') return t('battle.repeated');
  if (step.source === 'velha') return t('battle.velha');
  if (step.source === 'chain') return t('battle.chain');
  if (step.source === 'defuse' || step.source === 'shine' || step.source === 'slant' || step.source === 'row' || step.source === 'carry') return t(`battle.step.${step.source}`);
  if (step.source === 'shell') return t('quirk.shell.name');
  if (step.source === 'blast') return t('battle.kind.blast');
  if (step.source === 'apontador') return t('supply.apontador.name');
  if (isSheet(step.source)) return t(`sheet.${step.source}.name`);
  return isFinish(step.source) ? t(`finish.${step.source}.name`) : t(`relic.${step.source}.name`);
}

export function stepGain(t: Translate, hit: ScoredHit, i: number): string {
  const { force, mult, times } = gainOf(hit.steps, i);
  if (i === 0) return `${force}×${mult}`;
  // Quem corta a Força mostra no que ela ficou: um ganho negativo confundiria.
  if (hit.steps[i]!.source === 'slant' || force < 0) return `${t('battle.force')} → ${hit.steps[i]!.force}`;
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
              <span key={i} className="score__step">
                {stepName(t, step, hit)} <b dir="ltr">{stepGain(t, hit, i)}</b>
              </span>
            ))}
            <strong className="score__total">
              {hit.steps.length > 1 ? <bdi dir="ltr">{`${last.force}×${last.mult}`}</bdi> : null}
              {hit.steps.length > 1 ? ' = ' : '= '}
              {t('battle.damage', { n: hit.damage })}
            </strong>
          </p>
        );
      })}
    </div>
  );
}
