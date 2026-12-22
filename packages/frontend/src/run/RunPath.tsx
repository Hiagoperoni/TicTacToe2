/** Entrada da campanha (SPEC-015 §5.2): as 5 lutas, o que já foi vencido e o próximo passo. */

import { useState } from 'react';
import { ENEMY_IDS, type RunState } from '@ttt/shared/contracts';
import { ENEMIES } from '@ttt/shared/run';
import { BATTLE_COPY as B, ENEMY_COPY } from '../copy/battle';
import { RUN_COPY as R } from '../copy/run';
import { Icon } from '../ui/icons';
import { Gold } from './Gold';

export interface RunPathProps {
  /** `null` = nenhuma run em curso. */
  readonly run: RunState | null;
  readonly onBack: () => void;
  readonly onGo: () => void;
  readonly onAbandon: () => void;
}

export function RunPath({ run, onBack, onGo, onAbandon }: RunPathProps) {
  const [sure, setSure] = useState(false);
  // Na loja, a luta da vez já foi vencida.
  const won = run === null ? 0 : run.stage === 'shop' ? run.fight : run.fight - 1;
  const go = run === null ? R.path.start : run.stage === 'shop' ? R.path.shop : R.path.fight;
  return (
    <section className="run-page" data-testid="run-path" aria-label={R.path.title}>
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={B.back} data-testid="path-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{R.path.title}</h2>
        {run !== null ? <Gold value={run.gold} /> : null}
      </header>

      <ol className="path">
        {ENEMY_IDS.map((id, i) => {
          const state = i < won ? 'done' : i === won ? 'now' : 'next';
          return (
            <li key={id} className={`path__step path__step--${state}`} data-testid={`path-${i + 1}`} aria-current={state === 'now' ? 'step' : undefined}>
              <b className="path__number">{i + 1}</b>
              <div>
                <strong>{ENEMY_COPY[id].name}</strong> <small>{R.path.life(ENEMIES[id].life)}</small>
                <p>{ENEMY_COPY[id].text}</p>
              </div>
              {state === 'next' ? null : <span className="path__state">{R.path[state]}</span>}
            </li>
          );
        })}
      </ol>

      <ul className="run-rules">
        {(run === null ? R.path.rules : [R.path.restart]).map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>

      <div className="run-actions">
        {run !== null ? (
          <button type="button" className="secondary-btn" data-testid="path-abandon" onClick={() => (sure ? onAbandon() : setSure(true))} onBlur={() => setSure(false)}>
            {sure ? R.path.abandonSure : R.path.abandon}
          </button>
        ) : null}
        <button type="button" className="primary-btn" data-testid="path-go" onClick={onGo}>{go}</button>
      </div>
    </section>
  );
}
