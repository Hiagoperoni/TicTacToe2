/** O golpe no meio do tabuleiro (SPEC-014 I17): conta crescendo passo a passo e o dano. */

import { useT } from '../i18n/use-i18n';
import { stepGain, stepName } from './ScoreBreakdown';
import type { HitFrame } from './sequence';

export function HitCallout({ frame, big }: { readonly frame: HitFrame; readonly big: boolean }) {
  const t = useT();
  const { hit, shown, landed, held } = frame;
  const now = hit.steps[shown - 1]!;
  return (
    // O texto acessível é a conta do painel, que aparece quando a sequência termina.
    <div key={hit.kind} className={`callout callout--${hit.kind}`} data-testid="callout" data-landed={landed} data-big={big} aria-hidden="true">
      <p className="callout__kind">{t(`battle.kind.${hit.kind}`)}</p>
      <p className="callout__sum" dir="ltr">
        <span>
          <b key={now.force} className="callout__force">{now.force}</b>
          <small>{t('battle.force')}</small>
        </span>
        <i>×</i>
        <span>
          <b key={now.mult} className="callout__mult">{now.mult}</b>
          <small>{t('battle.mult')}</small>
        </span>
      </p>
      <ul className="callout__steps">
        {hit.steps.slice(1, shown).map((step, i) => (
          <li key={i}>
            {stepName(t, step, hit)} <b dir="ltr">{stepGain(t, hit, i + 1)}</b>
          </li>
        ))}
      </ul>
      {landed ? <strong className="callout__damage">{t('battle.damage', { n: hit.damage })}{held === null ? null : <small className="callout__held" data-testid="held">{t('battle.held', { n: held })}</small>}</strong> : null}
    </div>
  );
}
