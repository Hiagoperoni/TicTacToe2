/**
 * O final da história (SPEC-030 §2.8). No do Bicho Ruim, quem encerra é o jogador: marca o último X
 * na partida que ficou aberta em 1958, e dá velha.
 */

import { useEffect, useState } from 'react';
import { announce } from '../a11y/announcer';
import { sfx } from '../audio/foley';
import { useT } from '../i18n/use-i18n';
import type { MessageKey } from '../i18n/types';
import { EPILOGUES, LAST_GAME, drawEpilogue, type Ending } from '../pixel/epilogue-art';
import { Mark } from '../ui/marks';
import { ENEMY_SPRITES } from '../characters/enemies';
import { StoryScene } from './StoryScene';
import { Talk } from './Talk';
import { victoryTalk } from './lines';

/** Quadro em que a página espera pelo jogador. */
const PLAY_FRAME = 3;

function LastGame({ onMark }: { readonly onMark: () => void }) {
  const t = useT();
  return (
    <div className="last-game" dir="ltr" data-testid="last-game">
      {Array.from(LAST_GAME).map((mark, i) =>
        mark === '.' ? (
          <button key={i} type="button" data-first autoFocus aria-label={t('end.lastX')} data-testid="last-x" onClick={onMark}><Mark id="X" /></button>
        ) : (
          <span key={i} className={`last-game__cell last-game__cell--${mark}`} aria-hidden="true"><Mark id={mark === 'x' ? 'X' : 'O'} /></span>
        ),
      )}
    </div>
  );
}

export function Epilogue({ boss, onDone }: { readonly boss: Ending; readonly onDone: () => void }) {
  const t = useT();
  /** 0: as falas da queda, ainda na mesa da luta. */
  const [at, setAt] = useState(0);
  const total = EPILOGUES[boss];
  const waiting = boss === 'bicho' && at === PLAY_FRAME;
  const text = at === 0 ? '' : t(`end.${boss}.${at}` as MessageKey);
  useEffect(() => { if (text !== '') announce(text); }, [text]);
  const next = () => {
    sfx(waiting ? 'scratch' : 'page', { gain: 0.8 });
    if (at === total) onDone();
    else setAt(at + 1);
  };
  return (
    <div className="story epilogue" data-testid="epilogue">
      <header className="story__top">
        <h2 id="battle-dialog-title" className="modal-card__title">{t('end.epilogue')}</h2>
        <button type="button" className="secondary-btn" data-testid="epilogue-skip" onClick={onDone}>{t('story.skip')}</button>
      </header>
      {at === 0 ? <Talk lines={victoryTalk(t, boss, 'boss', 0)} sprite={ENEMY_SPRITES[boss]} pose="hit" /> : waiting ? <LastGame onMark={next} /> : <StoryScene key={at} id={`${boss}-${at}`} draw={() => drawEpilogue(boss, at)} />}
      {at === 0 ? null : <p className="story__text" data-testid="story-text">{text}</p>}
      <footer className="story__foot">
        {at === 0 ? <small /> : <small>{t('story.page', { n: at, total })}</small>}
        {waiting ? null : <button key={at} type="button" className="primary-btn" data-testid="epilogue-next" data-first autoFocus onClick={next}>{at === total ? t('common.close') : t('story.next')}</button>}
      </footer>
    </div>
  );
}
