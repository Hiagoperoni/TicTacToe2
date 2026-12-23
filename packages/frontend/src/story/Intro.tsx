/** Abertura em 5 quadros (SPEC-017 §2.4). Esc ou Pular encerram a qualquer momento. */

import { useEffect, useState } from 'react';
import { FIRST_ENEMIES } from '@ttt/shared/run';
import { announce } from '../a11y/announcer';
import { Dialog } from '../a11y/Dialog';
import { ENEMY_SPRITES } from '../characters/enemies';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { useT } from '../i18n/use-i18n';

const FRAMES = [1, 2, 3, 4, 5] as const;
type Frame = (typeof FRAMES)[number];

/** Só a partida do Campeão é desenho novo; o resto usa os personagens da luta. */
function Scene({ frame }: { readonly frame: Frame }) {
  return (
    <div className={`story-scene story-scene--${frame}`} data-testid="story-scene" data-frame={frame} aria-hidden="true">
      {frame === 1 ? <PixelSprite sprite={HERO} pose="calm" /> : null}
      {frame === 2 ? (
        <svg className="story-scene__game" viewBox="0 0 30 30">
          <path d="M10 1v28M20 1v28M1 10h28M1 20h28" />
          <path className="x" d="M3 3l4 4m0-4l-4 4M13 13l4 4m0-4l-4 4M23 23l4 4m0-4l-4 4" />
          <path className="o" d="M23 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 25a2 2 0 1 0 4 0a2 2 0 1 0-4 0" />
          <path className="x" d="M1 1l28 28" />
        </svg>
      ) : null}
      {frame === 4 ? <PixelSprite sprite={HERO} pose="alert" /> : null}
      {frame === 5 ? (
        <>
          <PixelSprite sprite={HERO} pose="clever" />
          <span className="story-scene__enemies">
            {FIRST_ENEMIES.map((id) => (
              <PixelSprite key={id} sprite={ENEMY_SPRITES[id]} pose="idle" />
            ))}
          </span>
        </>
      ) : null}
    </div>
  );
}

export function Intro({ onDone }: { readonly onDone: () => void }) {
  const t = useT();
  const [at, setAt] = useState(0);
  const frame = FRAMES[at]!;
  const last = at === FRAMES.length - 1;
  const text = t(`story.intro.${frame}`);
  useEffect(() => announce(text), [text]);
  return (
    <Dialog labelledBy="story-title" testId="story-intro" onClose={onDone}>
      <div className="modal-card story">
        <header className="story__top">
          <h2 id="story-title" className="modal-card__title">{t('story.title')}</h2>
          <button type="button" className="secondary-btn" data-testid="story-skip" onClick={onDone}>{t('story.skip')}</button>
        </header>
        <Scene key={frame} frame={frame} />
        <p className="story__text" data-testid="story-text">{text}</p>
        <footer className="story__foot">
          <small>{t('story.page', { n: frame, total: FRAMES.length })}</small>
          <button type="button" className="primary-btn" data-testid="story-next" autoFocus onClick={() => (last ? onDone() : setAt(at + 1))}>{last ? t('run.start') : t('story.next')}</button>
        </footer>
      </div>
    </Dialog>
  );
}
