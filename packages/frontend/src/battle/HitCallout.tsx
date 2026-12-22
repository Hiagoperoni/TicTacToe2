/** O golpe no meio do tabuleiro (SPEC-014 I17): conta crescendo passo a passo e o dano. */

import { BATTLE_COPY as B } from '../copy/battle';
import { stepGain, stepName } from './ScoreBreakdown';
import type { HitFrame } from './sequence';

export function HitCallout({ frame }: { readonly frame: HitFrame }) {
  const { hit, shown, landed } = frame;
  const now = hit.steps[shown - 1]!;
  return (
    // O texto acessível é a conta do painel, que aparece quando a sequência termina.
    <div key={hit.kind} className={`callout callout--${hit.kind}`} data-testid="callout" data-landed={landed} aria-hidden="true">
      <p className="callout__kind">{B.kinds[hit.kind]}</p>
      <p className="callout__sum">
        <span>
          <b key={now.force} className="callout__force">{now.force}</b>
          <small>{B.force}</small>
        </span>
        <i>×</i>
        <span>
          <b key={now.mult} className="callout__mult">{now.mult}</b>
          <small>{B.mult}</small>
        </span>
      </p>
      <ul className="callout__steps">
        {hit.steps.slice(1, shown).map((step, i) => (
          <li key={step.source}>
            {stepName(step, hit)} <b>{stepGain(hit, i + 1)}</b>
          </li>
        ))}
      </ul>
      {landed ? <strong className="callout__damage">{B.damage(hit.damage)}</strong> : null}
    </div>
  );
}
