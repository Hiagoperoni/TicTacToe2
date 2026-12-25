/**
 * Escolha de caderno e tinta (SPEC-018 I2). O que está fechado também se pode olhar: diz
 * o que faz e o que falta para abrir; só não se pode começar com ele.
 */

import { INKS, NOTEBOOK_IDS, type Ink, type NotebookId, type Progress } from '@ttt/shared/contracts';
import { progressEngine as engine } from '@ttt/shared/progress';
import { BASE_RULES, runEngine } from '@ttt/shared/run';
import { radioKeys } from '../a11y/radio-keys';
import { PixelSprite } from '../characters/PixelSprite';
import { MENU_ART } from '../items/menu';
import { inkName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { Facts } from './Facts';
import { factsOf } from './rule-facts';
import { NotebookCover } from './NotebookCover';

export interface Choice {
  readonly notebook: NotebookId;
  readonly ink: Ink;
}

export const canStart = (progress: Progress, { notebook, ink }: Choice): boolean => engine.notebooks(progress).includes(notebook) && ink <= engine.topInk(progress, notebook);

export interface NotebookPickerProps {
  readonly progress: Progress;
  readonly choice: Choice;
  readonly onChoose: (choice: Choice) => void;
}

export function NotebookPicker({ progress, choice, onChoose }: NotebookPickerProps) {
  const t = useT();
  const { notebook, ink } = choice;
  const open = engine.notebooks(progress);
  const top = engine.topInk(progress, notebook);
  const record = progress.notebooks[notebook];
  const missing = (id: NotebookId) => engine.pending(progress).find((s) => s.unlock.id === id)?.missing ?? 0;
  const lockText = (id: NotebookId) => (open.includes(id) ? null : t('notebook.missing', { n: missing(id) }));
  const locked = lockText(notebook);
  /** As regras com a tinta pedida: só caderno e tinta importam aqui. */
  const rules = (i: Ink) => runEngine.rules({ notebook, ink: i, relicPool: [], notebookPool: [], enemyPool: [] });
  const book = factsOf(t, BASE_RULES, rules(1));
  const label = (...parts: readonly (string | null)[]) => parts.filter((p) => p !== null).join('. ');
  return (
    <div className="nb" data-testid="notebook-picker">
      <div className="nb__books" role="radiogroup" aria-label={t('notebook.choose')} onKeyDown={radioKeys}>
        {NOTEBOOK_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === notebook}
            tabIndex={id === notebook ? 0 : -1}
            aria-label={label(t(`notebook.${id}.name`), lockText(id))}
            data-testid={`notebook-${id}`}
            onClick={() => onChoose({ notebook: id, ink: engine.topInk(progress, id) })}
          >
            <NotebookCover id={id} locked={!open.includes(id)} seal={progress.notebooks[id]?.bestInk ?? 0} />
          </button>
        ))}
      </div>
      <div className="nb__card" data-testid="notebook-card" aria-live="polite">
        <h3>{t(`notebook.${notebook}.name`)}</h3>
        <Facts facts={book} />
        {book.every((f) => f.good) ? <p className="nb__free">{t('fact.free')}</p> : null}
        <small>
          {locked ?? (record === undefined || record.bestInk === 0 ? t('notebook.unbeaten') : t('notebook.beaten', { ink: inkName(t, record.bestInk) }))}
          {record !== undefined && record.bestPage > 0 ? ` · ${t('notebook.best', { n: record.bestPage })}` : ''}
        </small>
      </div>
      <div className="nb__inks" role="radiogroup" aria-label={t('ink.choose')} onKeyDown={radioKeys}>
        {INKS.map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={i === ink}
            tabIndex={i === ink ? 0 : -1}
            aria-label={label(inkName(t, i), i > top ? t('ink.locked', { ink: inkName(t, (i - 1) as Ink) }) : null)}
            data-testid={`ink-${i}`}
            data-ink={i}
            data-locked={i > top}
            onClick={() => onChoose({ notebook, ink: i })}
          >
            <span className="nb__pot">
              <i className="ink-drop" aria-hidden="true" />
              {i > top ? <PixelSprite sprite={MENU_ART.lock} pose="item" /> : null}
            </span>
            <span>{inkName(t, i)}</span>
          </button>
        ))}
      </div>
      <div className="nb__card nb__card--ink" data-testid="ink-text" data-ink={ink} aria-live="polite">
        <h3><i className="ink-drop" aria-hidden="true" />{inkName(t, ink)}</h3>
        {ink === 1 ? <p className="nb__free">{t('fact.none')}</p> : <Facts facts={factsOf(t, rules(1), rules(ink))} />}
        {ink > top ? <small className="nb__locked">{t('ink.locked', { ink: inkName(t, (ink - 1) as Ink) })}</small> : null}
      </div>
    </div>
  );
}
