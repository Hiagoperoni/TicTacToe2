/** Entrada da campanha (SPEC-015 §5.2 · SPEC-018 I2): escolha, lutas pela frente e próximo passo. */

import { useState } from 'react';
import { FIGHT_COUNT, type Progress, type RunState } from '@ttt/shared/contracts';
import { RUN_CONFIG, pageOf, runEngine as engine } from '@ttt/shared/run';
import { progressEngine } from '@ttt/shared/progress';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { inkName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { useScreenFocus } from '../a11y/focus';
import { Icon } from '../ui/icons';
import { Gold } from './Gold';
import { NotebookPicker, canStart, type Choice } from './NotebookPicker';
import { PagesRead } from './PagesRead';
import { lastNotebook, setupOf } from './progress-storage';

export interface RunPathProps {
  /** `null` = nenhuma run em curso. */
  readonly run: RunState | null;
  /** Semente da próxima run: o caminho à mostra é o que ela terá. */
  readonly seed: number;
  readonly progress: Progress;
  readonly onBack: () => void;
  readonly onGo: (choice: Choice) => void;
  /** Larga a run: abandonada, ou encerrada depois da vitória. */
  readonly onClose: () => void;
  readonly onStory: () => void;
}

export function RunPath({ run, seed, progress, onBack, onGo, onClose, onStory }: RunPathProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  const [sure, setSure] = useState(false);
  const [choice, setChoice] = useState<Choice>(() => {
    const notebook = lastNotebook(progress);
    return { notebook, ink: progressEngine.topInk(progress, notebook) };
  });
  // Sem run, o percurso mostra como ela seria com a escolha à vista.
  const shown = run ?? engine.start(seed, setupOf(progress, choice));
  const turning = shown.stage === 'turn';
  // Na loja e na virada, a luta da vez já foi vencida.
  const won = shown.fight - (shown.stage === 'fight' ? 1 : 0);
  const page = pageOf(won + 1);
  const fights = page > 0 && !turning ? [won + 1] : shown.path.map((_, i) => i + 1);
  const fresh = progressEngine.fresh(progress);
  const rules = engine.rules(shown);
  const go = run === null ? t('run.start') : turning ? t('run.turn') : run.stage === 'shop' ? t('run.shop') : t('run.fight');
  const notes =
    run === null
      ? [
          t('run.rule.fights', { n: FIGHT_COUNT }),
          t('progress.rule'),
          ...(rules.startTechniques.length === 0 ? [t('run.rule.powers')] : []),
          t('run.rule.interest', { step: RUN_CONFIG.interestStep, max: rules.interestMax }),
          t('run.rule.life'),
        ]
      : turning
        ? [t('run.turnText')]
        : [t('run.rule.restart')];
  return (
    <section ref={screen} tabIndex={-1} data-screen className="run-page" data-testid="run-path" aria-label={t('run.title')}>
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="path-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{page > 0 && !turning ? t('run.page', { n: page }) : t('run.title')}</h2>
        {run !== null ? <Gold value={run.gold} /> : null}
      </header>

      {run === null ? (
        <NotebookPicker progress={progress} choice={choice} onChoose={setChoice} />
      ) : (
        <p className="run-note" data-testid="run-setup">
          <strong>{t('run.setup', { notebook: t(`notebook.${run.notebook}.name`), ink: inkName(t, run.ink) })}</strong> {t(`notebook.${run.notebook}.good`)} {t(`notebook.${run.notebook}.bad`)}
        </p>
      )}

      <ol className="path">
        {fights.map((fight) => {
          const at = { ...shown, fight };
          const id = engine.enemy(at);
          const state = fight <= won ? 'done' : fight === won + 1 ? 'now' : 'next';
          return (
            <li key={fight} className={`path__step path__step--${state}`} data-testid={`path-${fight}`} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="path__who">
                <PixelSprite sprite={ENEMY_SPRITES[id]} pose={state === 'done' ? 'hit' : 'idle'} />
                <b className="path__number">{pageOf(fight) || fight}</b>
              </span>
              <div>
                <strong>{t(`enemy.${id}.name`)}</strong> <small>{t('run.life', { n: engine.battleConfig(at).bossLife })}</small>
                <p>{t(`enemy.${id}.text`)}</p>
              </div>
              {run === null && fresh.includes(id) ? <span className="path__state path__state--new">{t('run.new')}</span> : state === 'next' ? null : <span className="path__state">{t(`run.${state}`)}</span>}
            </li>
          );
        })}
      </ol>

      {run === null ? <PagesRead progress={progress} /> : null}
      <ul className="run-rules">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <button type="button" className="text-btn" data-testid="story-replay" onClick={onStory}>{t('story.replay')}</button>

      <div className="run-actions">
        {run === null ? null : turning ? (
          <button type="button" className="secondary-btn" data-testid="path-finish" onClick={onClose}>{t('run.finish')}</button>
        ) : (
          <button type="button" className="secondary-btn" data-testid="path-abandon" onClick={() => (sure ? onClose() : setSure(true))} onBlur={() => setSure(false)}>
            {sure ? t('run.abandonSure') : t('run.abandon')}
          </button>
        )}
        <button type="button" className="primary-btn" data-testid="path-go" disabled={run === null && !canStart(progress, choice)} onClick={() => onGo(choice)}>{go}</button>
      </div>
    </section>
  );
}
