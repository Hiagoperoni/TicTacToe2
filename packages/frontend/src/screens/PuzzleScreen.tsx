/**
 * Tela do puzzle (SPEC-010 R10.5): objetivo claro ("X joga e vence em k"), lances
 * restantes em pastilhas, o tabuleiro de sempre e um painel de fim que explica o
 * acerto ou o erro, com "Tentar de novo" e "Ver solução".
 */

import { useEffect, useRef, useState } from 'react';
import type { MobileInputMode, Puzzle, PuzzleRunStatus } from '@ttt/shared/contracts';
import { useT } from '../i18n/use-i18n';
import { useEscape } from '../a11y/use-escape';
import { useMoveAnnouncer } from '../a11y/use-move-announcer';
import { useScreenFocus } from '../a11y/focus';
import { usePuzzle } from '../puzzles/use-puzzle';
import type { ShareOutcome } from '../replay/share-replay';
import type { TimerPort } from '../replay/use-replay';
import { useMissed } from '../ui/use-missed';
import { Board } from '../ui/board';
import { Icon } from '../ui/icons';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { AtticScene } from '../pixel/AtticScene';
import { PieceTile, Sheet, useSheet } from '../pixel/Sheet';

export type PuzzleFeedback = 'move' | 'reply' | 'solved' | 'failed';

export interface PuzzleScreenProps {
  readonly puzzle: Puzzle;
  readonly title: string;
  /** Desafio de hoje ainda sem resultado: a primeira tentativa é a que conta. */
  readonly daily?: boolean;
  readonly inputMode: MobileInputMode;
  readonly onBack: () => void;
  readonly onSolution: () => void;
  readonly onFinish: (result: Exclude<PuzzleRunStatus, 'playing'>) => void;
  /** Só no treino: abre o próximo puzzle. */
  readonly onNext?: () => void;
  readonly onFeedback?: (event: PuzzleFeedback) => void;
  readonly timers?: TimerPort;
  /** Só no desafio: conta o resultado a alguém. */
  readonly onShare?: () => Promise<ShareOutcome>;
  /** O que vai no convite; à mostra só quando não deu para copiar. */
  readonly shareText?: string;
  /** Dias seguidos, com o de hoje. */
  readonly streak?: number;
}

export function PuzzleScreen({ puzzle, title, daily = false, inputMode, onBack, onSolution, onFinish, onNext, onFeedback, timers, onShare, shareText = '', streak = 0 }: PuzzleScreenProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  useEscape(screen, onBack);
  const view = usePuzzle(puzzle, timers);
  const { run } = view;
  const mark = run.attacker === 1 ? 'X' : 'O';
  const reported = useRef(false);
  useMoveAnnouncer(view.state, view.lastMove, (p) => (p === run.attacker ? t('common.you') : t('common.opponent')));

  useEffect(() => {
    if (run.status === 'playing' || reported.current) return;
    reported.current = true;
    onFinish(run.status);
    onFeedback?.(run.status);
  }, [run.status, onFinish, onFeedback]);

  useEffect(() => {
    if (run.played.length > 0 && run.status === 'playing') onFeedback?.('reply');
  }, [run.played.length, run.status, onFeedback]);

  const [shared, setShared] = useState<ShareOutcome | null>(null);

  const { missed, miss } = useMissed(view.state);

  const retry = () => {
    reported.current = false;
    view.retry();
  };

  const play = (move: Parameters<typeof view.play>[0]) => {
    onFeedback?.('move');
    view.play(move);
  };

  return (
    <section ref={screen} tabIndex={-1} data-screen className="desk desk--puzzle px-ui" data-testid="puzzle-screen" aria-label={title}>
      <AtticScene scene="desk" />
      <header className="puzzle__hud">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="puzzle-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <div className="puzzle__title plank">
          <h2>{title}</h2>
          <span className={`puzzle__level puzzle__level--${puzzle.winIn}`}>{t(`puzzles.level.${puzzle.winIn}`)}</span>
        </div>
      </header>

      <div className="puzzle__goal plank" role="status" data-testid="puzzle-goal">
        <PieceTile mark={mark} />
        <strong>{t('puzzles.goal', { mark, n: puzzle.winIn })}</strong>
        {run.status === 'playing' ? (
          <span className="puzzle__pips" role="img" aria-label={t('puzzles.left', { n: run.movesLeft })} title={t('puzzles.left', { n: run.movesLeft })} data-testid="puzzle-left">
            {Array.from({ length: puzzle.winIn }, (_, i) => (
              <span key={i} className={`puzzle__pip${i < run.movesLeft ? ' puzzle__pip--on' : ''}`} />
            ))}
          </span>
        ) : null}
      </div>

      <div className="board-stage" data-notebook={useSheet()} data-missed={missed}>
        <Sheet>
        <Board
          state={view.state}
          inputMode={inputMode}
          disabled={view.replying || run.status !== 'playing'}
          lastMove={view.lastMove}
          hintMode={run.status === 'playing' ? 'play' : 'none'}
          onPlay={play}
          onInvalidMove={miss}
        />
        </Sheet>
      </div>

      <div className={`puzzle__panel plank puzzle__panel--${run.status}`} data-testid="puzzle-panel" data-status={run.status}>
        <PixelSprite sprite={HERO} pose={run.status === 'solved' ? 'happy' : run.status === 'failed' ? 'hurt' : 'clever'} className="puzzle__face" />
        {run.status === 'playing' ? (
          <p className="puzzle__hint">{view.replying ? t('puzzles.replying') : t(puzzle.winIn === 1 ? 'puzzles.findNow' : 'puzzles.find')}{daily && !view.replying ? <> <span data-testid="puzzle-first">{t('puzzles.firstTry')}</span></> : null}</p>
        ) : (
          <>
            <div className="puzzle__verdict" role="alert">
              <strong>{run.status === 'solved' ? t('puzzles.solved') : t('puzzles.failed')}</strong>
              <span>{run.status === 'solved' ? t('puzzles.solvedHow', { n: puzzle.winIn }) : t(puzzle.winIn === 1 ? 'puzzles.missedNow' : 'puzzles.failedHow')}</span>
              {streak > 0 && onShare !== undefined ? <span data-testid="puzzle-streak">{t('puzzles.streak', { n: streak })}</span> : null}
              {/* A região existe antes do texto: só assim o leitor de tela conta o que aconteceu. */}
              <span role="status">{shared === 'copied' ? t('replay.copied') : shared === 'failed' ? t('replay.failed') : null}</span>
              {shared === 'failed' ? <input className="share-panel__link" data-testid="puzzle-share-text" readOnly autoFocus value={shareText} aria-label={t('replay.manual')} onFocus={(e) => e.currentTarget.select()} /> : null}
            </div>
            <div className="puzzle__actions">
              {onShare === undefined ? null : (
                <button type="button" className="secondary-btn" data-testid="puzzle-share" onClick={() => void onShare().then(setShared)}>
                  {t('replay.share')}
                </button>
              )}
              <button type="button" className="secondary-btn" data-testid="puzzle-solution" onClick={onSolution}>
                <Icon id="replay" />
                {t('puzzles.solution')}
              </button>
              {run.status === 'failed' ? (
                <button type="button" className="primary-btn" data-testid="puzzle-retry" onClick={retry}>
                  <Icon id="reset" />
                  {t('common.retry')}
                </button>
              ) : onNext !== undefined ? (
                <button type="button" className="primary-btn" data-testid="puzzle-next" onClick={onNext}>
                  {t('puzzles.next')}
                </button>
              ) : (
                <button type="button" className="primary-btn" data-testid="puzzle-done" onClick={onBack}>
                  {t('common.back')}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
