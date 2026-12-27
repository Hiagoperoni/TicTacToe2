/** Entrada da campanha (SPEC-018 I2 · SPEC-023): caderno, tinta e regras, antes de o mapa abrir. */

import { useContext, useState } from 'react';
import { ENEMY_IDS, STAGE_COUNT, type Progress } from '@ttt/shared/contracts';
import { RUN_CONFIG, runEngine as engine } from '@ttt/shared/run';
import { progressEngine } from '@ttt/shared/progress';
import { Lessons } from '../lessons/lesson-book';
import { SettingsButton } from '../app/SettingsButton';
import { useT } from '../i18n/use-i18n';
import { useScreenFocus } from '../a11y/focus';
import { useEscape } from '../a11y/use-escape';
import { ItemIcon, type ItemId } from '../items/ItemIcon';
import { AtticScene } from '../pixel/AtticScene';
import { PageLight } from '../pixel/PageLight';
import { Icon } from '../ui/icons';
import { NotebookPicker, canStart, type Choice } from './NotebookPicker';
import { Album } from './Album';
import { PagesRead } from './PagesRead';
import { lastNotebook, setupOf } from './progress-storage';

export interface RunPathProps {
  readonly progress: Progress;
  readonly onBack: () => void;
  readonly onStart: (choice: Choice) => void;
  readonly onStory: () => void;
}

export function RunPath({ progress, onBack, onStart, onStory }: RunPathProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  useEscape(screen, onBack);
  const book = useContext(Lessons);
  const [choice, setChoice] = useState<Choice>(() => {
    const notebook = lastNotebook(progress);
    return { notebook, ink: progressEngine.topInk(progress, notebook) };
  });
  const [album, setAlbum] = useState(false);
  const rules = engine.rules(engine.start(1, setupOf(progress, choice)));
  const notes: readonly (readonly [ItemId, string])[] = [
    ['apontador', t('run.rule.fights', { n: STAGE_COUNT })],
    ['heal', t('run.rule.life')],
    ...(rules.startTechniques.length + rules.startRelics.length === 0 ? [['esquadro', t('run.rule.powers')] as const] : []),
    ['cofrinho', t('run.rule.interest', { step: RUN_CONFIG.interestStep, max: rules.interestMax })],
    ['ultimafolha', t('progress.rule')],
  ];
  return (
    <section ref={screen} tabIndex={-1} data-screen className="run-page px-ui" data-testid="run-path" aria-label={t('run.title')}>
      <AtticScene scene="desk" />
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="path-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{t('run.title')}</h2>
        <SettingsButton />
      </header>

      {/* No celular, uma página depois da outra; no PC, o caderno aberto. */}
      <div className="notebook run-book">
        <PageLight scene="desk" />
        <div className="notebook__page run-book__setup">
          <NotebookPicker progress={progress} choice={choice} onChoose={setChoice} />
        </div>
        <div className="notebook__page run-book__path">
          <section className="run-rules" data-testid="run-rules">
            <h3>{t('run.rules')}</h3>
            <ul>
              {notes.map(([icon, note]) => (
                <li key={icon}><ItemIcon id={icon} />{note}</li>
              ))}
            </ul>
          </section>
          <PagesRead progress={progress} />
          <button type="button" className="secondary-btn album-open" data-testid="open-album" onClick={() => setAlbum(true)}>{t('album.title')} · {t('home.memories', { n: progress.beaten.length, total: ENEMY_IDS.length })}</button>
          <button type="button" className="text-btn" data-testid="story-replay" onClick={onStory}>{t('story.replay')}</button>
          {book === null ? null : book.seen.length === 0 ? (
            <p className="run-lessons" role="status" data-testid="lessons-on">{t('lesson.on')}</p>
          ) : (
            <button type="button" className="text-btn" data-testid="lessons-replay" onClick={book.restart}>{t('lesson.replay')}</button>
          )}
        </div>
        {/* Filho direto do caderno: assim fica à vista desde o topo, no celular. */}
        <div className="run-actions">
          <button type="button" className="primary-btn" data-testid="path-go" disabled={!canStart(progress, choice)} onClick={() => onStart(choice)}>{t('run.start')}</button>
        </div>
      </div>
      {album ? <Album progress={progress} onClose={() => setAlbum(false)} /> : null}
    </section>
  );
}
