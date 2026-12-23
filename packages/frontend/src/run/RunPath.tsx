/** Entrada da campanha (SPEC-015 §5.2 · SPEC-018 I2): escolha, lutas pela frente e próximo passo. */

import { useState } from 'react';
import { FIGHT_COUNT, type Progress, type RunState } from '@ttt/shared/contracts';
import { BASE_RULES, RUN_CONFIG, pageOf, runEngine as engine } from '@ttt/shared/run';
import { progressEngine } from '@ttt/shared/progress';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { inkName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { useScreenFocus } from '../a11y/focus';
import { ItemIcon, type ItemId } from '../items/ItemIcon';
import { AtticScene } from '../pixel/AtticScene';
import { Icon } from '../ui/icons';
import { Facts } from './Facts';
import { factsOf } from './rule-facts';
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
  const notes: readonly (readonly [ItemId, string])[] =
    run === null
      ? [
          ['apontador', t('run.rule.fights', { n: FIGHT_COUNT })],
          ['ultimafolha', t('progress.rule')],
          ...(rules.startTechniques.length + rules.startRelics.length === 0 ? [['esquadro', t('run.rule.powers')] as const] : []),
          ['cofrinho', t('run.rule.interest', { step: RUN_CONFIG.interestStep, max: rules.interestMax })],
          ['cafe', t('run.rule.life')],
        ]
      : turning
        ? [['carimbo', t('run.turnText')]]
        : [['borracha', t('run.rule.restart')]];
  return (
    <section ref={screen} tabIndex={-1} data-screen className="run-page px-ui" data-testid="run-path" aria-label={t('run.title')}>
      <AtticScene scene="desk" />
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="path-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{page > 0 && !turning ? t('run.page', { n: page }) : t('run.title')}</h2>
        {run !== null ? <Gold value={run.gold} /> : null}
      </header>

      {/* No celular, uma página depois da outra; no PC, o caderno aberto. */}
      <div className="notebook run-book">
        <div className="notebook__page run-book__setup">
          {run === null ? (
            <NotebookPicker progress={progress} choice={choice} onChoose={setChoice} />
          ) : (
            <div className="nb__card" data-testid="run-setup">
              <h3>{t('run.setup', { notebook: t(`notebook.${run.notebook}.name`), ink: inkName(t, run.ink) })}</h3>
              <Facts facts={factsOf(t, BASE_RULES, rules)} />
            </div>
          )}
          <section className="run-rules" data-testid="run-rules">
            {run === null ? <h3>{t('run.rules')}</h3> : null}
            <ul>
              {notes.map(([icon, note]) => (
                <li key={icon}><ItemIcon id={icon} />{note}</li>
              ))}
            </ul>
          </section>
          <button type="button" className="text-btn" data-testid="story-replay" onClick={onStory}>{t('story.replay')}</button>
        </div>
        <div className="notebook__page run-book__path">
          <ol className="path">
            {fights.map((fight) => {
              const at = { ...shown, fight };
              const id = engine.enemy(at);
              const state = fight <= won ? 'done' : fight === won + 1 ? 'now' : 'next';
              return (
                <li key={fight} data-enemy={id} className={`path__step path__step--${state}`} data-testid={`path-${fight}`} aria-current={state === 'now' ? 'step' : undefined}>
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
        </div>
        {/* Filho direto do caderno: assim fica à vista desde o topo, no celular. */}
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
      </div>
    </section>
  );
}
