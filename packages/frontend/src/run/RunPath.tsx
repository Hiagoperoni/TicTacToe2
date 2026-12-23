/** Entrada da campanha (SPEC-015 §5.2): as 5 lutas, o que já foi vencido e o próximo passo. */

import { useState } from 'react';
import { ENEMY_IDS, FIGHT_COUNT, type RunState } from '@ttt/shared/contracts';
import { ENEMIES, RUN_CONFIG } from '@ttt/shared/run';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { useT } from '../i18n/use-i18n';
import { useScreenFocus } from '../a11y/focus';
import { Icon } from '../ui/icons';
import { Gold } from './Gold';

export interface RunPathProps {
  /** `null` = nenhuma run em curso. */
  readonly run: RunState | null;
  readonly onBack: () => void;
  readonly onGo: () => void;
  readonly onAbandon: () => void;
  readonly onStory: () => void;
}

export function RunPath({ run, onBack, onGo, onAbandon, onStory }: RunPathProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  const [sure, setSure] = useState(false);
  // Na loja, a luta da vez já foi vencida.
  const won = run === null ? 0 : run.stage === 'shop' ? run.fight : run.fight - 1;
  const go = run === null ? t('run.start') : run.stage === 'shop' ? t('run.shop') : t('run.fight');
  const rules =
    run === null
      ? [
          t('run.rule.fights', { n: FIGHT_COUNT }),
          t('run.rule.powers'),
          t('run.rule.interest', { step: RUN_CONFIG.interestStep, max: RUN_CONFIG.interestMax }),
          t('run.rule.life'),
        ]
      : [t('run.rule.restart')];
  return (
    <section ref={screen} tabIndex={-1} data-screen className="run-page" data-testid="run-path" aria-label={t('run.title')}>
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="path-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{t('run.title')}</h2>
        {run !== null ? <Gold value={run.gold} /> : null}
      </header>

      <ol className="path">
        {ENEMY_IDS.map((id, i) => {
          const state = i < won ? 'done' : i === won ? 'now' : 'next';
          return (
            <li key={id} className={`path__step path__step--${state}`} data-testid={`path-${i + 1}`} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="path__who">
                <PixelSprite sprite={ENEMY_SPRITES[id]} pose={state === 'done' ? 'hit' : 'idle'} />
                <b className="path__number">{i + 1}</b>
              </span>
              <div>
                <strong>{t(`enemy.${id}.name`)}</strong> <small>{t('run.life', { n: ENEMIES[id].life })}</small>
                <p>{t(`enemy.${id}.text`)}</p>
              </div>
              {state === 'next' ? null : <span className="path__state">{t(`run.${state}`)}</span>}
            </li>
          );
        })}
      </ol>

      <ul className="run-rules">
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      <button type="button" className="text-btn" data-testid="story-replay" onClick={onStory}>{t('story.replay')}</button>

      <div className="run-actions">
        {run !== null ? (
          <button type="button" className="secondary-btn" data-testid="path-abandon" onClick={() => (sure ? onAbandon() : setSure(true))} onBlur={() => setSure(false)}>
            {sure ? t('run.abandonSure') : t('run.abandon')}
          </button>
        ) : null}
        <button type="button" className="primary-btn" data-testid="path-go" onClick={onGo}>{go}</button>
      </div>
    </section>
  );
}
