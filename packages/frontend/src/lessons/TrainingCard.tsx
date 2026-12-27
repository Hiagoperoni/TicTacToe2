/** Treino jogável: para onde cada jogada manda o outro (SPEC-026 §2.5). */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Move } from '@ttt/shared/domain';
import { announce } from '../a11y/announcer';
import { Dialog } from '../a11y/Dialog';
import { focusPlay } from '../a11y/focus';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { Sheet, useSheet } from '../pixel/Sheet';
import { Board } from '../ui/board';
import { Route } from './Route';
import { DANGER, FIRST, ROUNDS, nextTraining, playTraining, roundOf, routeOf, startTraining, waitsMove } from './training';

export interface TrainingCardProps {
  /** Cores das peças da luta. */
  readonly style?: CSSProperties;
  /** `true`: chegou ao fim, sem pular. */
  readonly onDone: (finished: boolean) => void;
  /** Fora da luta (Como jogar), o último botão só fecha. */
  readonly apart?: boolean;
}

const cellAt = (m: Move) => `.training .ttt-cell[data-board="${m.board}"][data-cell="${m.cell}"]`;
const boardAt = (board: number) => `.training .ttt-quadrant[data-board="${board}"]`;

export function TrainingCard({ style, onDone, apart = false }: TrainingCardProps) {
  const t = useT();
  const sheet = useSheet();
  const stage = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(startTraining);
  /** Toque fora do lugar aceso: sem resposta, parecia travado. */
  const [missed, setMissed] = useState(false);
  /** Dois erros na mesma rodada: a casa certa acende. */
  const [errors, setErrors] = useState({ step: now.step, n: 0 });
  const helped = errors.step === now.step && errors.n >= 2;
  const slip = () => setErrors((e) => ({ step: now.step, n: e.step === now.step ? e.n + 1 : 1 }));
  const { step, wrong } = now;
  const waits = waitsMove(step);
  const route = routeOf(now);
  const text = missed ? t('lesson.route.only') : t(`lesson.route.${wrong === null ? (step === 'aim' ? 'text' : step) : step === 'quiz' ? (wrong.cell === wrong.board ? 'quizSame' : 'quizWrong') : 'avoidWrong'}`);
  const sends = route === null || route.cell === route.board || step === 'back' ? null : t('hint.sendsTo', { quadrant: quadrantName(t, route.cell) });
  const spoken = [
    text,
    sends,
    step === 'aim' ? t('board.cell', { board: FIRST.board + 1, cell: FIRST.cell + 1 }) : null,
    step === 'back' ? t('hint.playIn', { quadrant: quadrantName(t, now.game.activeBoard!) }) : null,
    step === 'avoid' && wrong === null ? quadrantName(t, DANGER) : null,
  ].filter((s) => s !== null).join('. ');

  useEffect(() => announce(spoken), [spoken]);
  // O botão some quando é hora de jogar: o foco vai para o tabuleiro.
  useEffect(() => {
    if (waits && stage.current !== null) focusPlay(stage.current);
  }, [step]);

  return (
    <Dialog labelledBy="training-title" testId="training" className="training-layer" onClose={() => onDone(step === 'done')}>
      <div className="lesson training" data-step={step} style={style}>
        <header className="lesson__top">
          <PixelSprite sprite={HERO} pose={wrong === null ? 'happy' : 'calm'} className="lesson__face" />
          <h2 id="training-title">{t('lesson.route.title')}</h2>
          <small data-testid="training-count">{t('lesson.count', { n: roundOf(step), total: ROUNDS })}</small>
        </header>
        <div ref={stage} className="board-stage training__board" data-notebook={sheet} data-mark={step === 'aim' ? 'true' : undefined} data-help={helped && step === 'quiz' ? 'true' : undefined} data-danger={step === 'avoid' ? 'true' : undefined}>
          <Sheet>
            <Board state={now.game} disabled={!waits} lastMove={now.last} hintMode="none" onPlay={(move) => { const next = playTraining(now, move); setMissed(next === now); if (next === now || next.wrong !== null) slip(); setNow(next); }} onInvalidMove={() => { setMissed(true); slip(); }} />
          </Sheet>
        </div>
        <div className="training__say">
          <p key={text} className="lesson__text" data-bad={wrong === null && !missed ? undefined : 'true'} data-testid="training-text">{text}</p>
          <footer className="lesson__foot">
            {step === 'done' ? <span /> : <button type="button" className="text-btn" data-testid="training-skip" onClick={() => onDone(false)}>{t('lesson.route.skip')}</button>}
            {waits ? null : (
              <button key={step} type="button" className="primary-btn" data-testid="training-next" autoFocus onClick={() => (step === 'done' ? onDone(true) : setNow(nextTraining(now)))}>
                {step === 'done' ? t(apart ? 'tutorial.ok' : 'lesson.route.start') : t('lesson.next')}
              </button>
            )}
          </footer>
        </div>
      </div>
      {route === null || route.cell === route.board ? null : <Route key={`${step}${route.cell}`} from={cellAt(route)} to={boardAt(route.cell)} bad={wrong !== null} />}
    </Dialog>
  );
}
