/** Abertura em 5 quadros (SPEC-017 §2.4). Esc ou Pular encerram a qualquer momento. */

import { useEffect, useState } from 'react';
import { announce } from '../a11y/announcer';
import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';
import { STORY_FRAMES, drawStory } from '../pixel/story-art';
import { StoryScene } from './StoryScene';

export function Intro({ onDone }: { readonly onDone: () => void }) {
  const t = useT();
  const [at, setAt] = useState(0);
  const frame = STORY_FRAMES[at]!;
  const last = at === STORY_FRAMES.length - 1;
  const text = t(`story.intro.${frame}`);
  useEffect(() => announce(text), [text]);
  return (
    <Dialog labelledBy="story-title" testId="story-intro" onClose={onDone}>
      <div className="modal-card story px-ui">
        <header className="story__top">
          <h2 id="story-title" className="modal-card__title">{t('story.title')}</h2>
          <button type="button" className="secondary-btn" data-testid="story-skip" onClick={onDone}>{t('story.skip')}</button>
        </header>
        <StoryScene key={frame} id={String(frame)} draw={() => drawStory(frame)} />
        <p className="story__text" data-testid="story-text">{text}</p>
        <footer className="story__foot">
          <small>{t('story.page', { n: frame, total: STORY_FRAMES.length })}</small>
          <button type="button" className="primary-btn" data-testid="story-next" autoFocus onClick={() => (last ? onDone() : setAt(at + 1))}>{last ? t('run.start') : t('story.next')}</button>
        </footer>
      </div>
    </Dialog>
  );
}
