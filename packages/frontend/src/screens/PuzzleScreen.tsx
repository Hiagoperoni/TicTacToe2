/**
 * Tela do puzzle (SPEC-010 R10.5): objetivo claro ("X joga e vence em k"), lances
 * restantes em pastilhas, o tabuleiro de sempre e um painel de fim que explica o
 * acerto ou o erro, com "Tentar de novo" e "Ver solução".
 */

import { useEffect, useRef } from 'react';
import type { MobileInputMode, Puzzle, PuzzleRunStatus } from '@ttt/shared/contracts';
import { COPY } from '../copy/pt-br';
import { usePuzzle } from '../puzzles/use-puzzle';
import type { TimerPort } from '../replay/use-replay';
import { Board } from '../ui/board';
import { Icon } from '../ui/icons';
import { Mark } from '../ui/marks';

const P = COPY.puzzles;

export type PuzzleFeedback = 'move' | 'reply' | 'solved' | 'failed';

export interface PuzzleScreenProps {
  readonly puzzle: Puzzle;
  readonly title: string;
  readonly inputMode: MobileInputMode;
  readonly onBack: () => void;
  readonly onSolution: () => void;
  readonly onFinish: (result: Exclude<PuzzleRunStatus, 'playing'>) => void;
  /** Só no treino: abre o próximo puzzle. */
  readonly onNext?: () => void;
  readonly onFeedback?: (event: PuzzleFeedback) => void;
  readonly timers?: TimerPort;
}

export function PuzzleScreen({ puzzle, title, inputMode, onBack, onSolution, onFinish, onNext, onFeedback, timers }: PuzzleScreenProps) {
  const view = usePuzzle(puzzle, timers);
  const { run } = view;
  const mark = run.attacker === 1 ? 'X' : 'O';
  const reported = useRef(false);

  useEffect(() => {
    if (run.status === 'playing' || reported.current) return;
    reported.current = true;
    onFinish(run.status);
    onFeedback?.(run.status);
  }, [run.status, onFinish, onFeedback]);

  useEffect(() => {
    if (run.played.length > 0 && run.status === 'playing') onFeedback?.('reply');
  }, [run.played.length, run.status, onFeedback]);

  const retry = () => {
    reported.current = false;
    view.retry();
  };

  const play = (move: Parameters<typeof view.play>[0]) => {
    onFeedback?.('move');
    view.play(move);
  };

  return (
    <section className="puzzle" data-testid="puzzle-screen" aria-label={title}>
      <header className="puzzle__hud">
        <button type="button" className="icon-btn icon-btn--square" aria-label={P.back} data-testid="puzzle-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <div className="puzzle__title">
          <h2>{title}</h2>
          <span className={`puzzle__level puzzle__level--${puzzle.winIn}`}>{P.levels[puzzle.winIn]}</span>
        </div>
      </header>

      <div className="puzzle__goal" role="status" data-testid="puzzle-goal">
        <span className={`puzzle__mark puzzle__mark--${mark.toLowerCase()}`} aria-hidden="true">
          <Mark id={mark} />
        </span>
        <strong>{P.goal(mark, puzzle.winIn)}</strong>
        {run.status === 'playing' ? (
          <span className="puzzle__pips" aria-label={P.left(run.movesLeft)} title={P.left(run.movesLeft)} data-testid="puzzle-left">
            {Array.from({ length: puzzle.winIn }, (_, i) => (
              <span key={i} className={`puzzle__pip${i < run.movesLeft ? ' puzzle__pip--on' : ''}`} />
            ))}
          </span>
        ) : null}
      </div>

      <main className="board-stage puzzle__board">
        <Board
          state={view.state}
          inputMode={inputMode}
          disabled={view.replying || run.status !== 'playing'}
          lastMove={view.lastMove}
          onPlay={play}
        />
      </main>

      <div className={`puzzle__panel puzzle__panel--${run.status}`} data-testid="puzzle-panel" data-status={run.status}>
        {run.status === 'playing' ? (
          <p className="puzzle__hint">{view.replying ? P.replying : P.find}</p>
        ) : (
          <>
            <div className="puzzle__verdict" role="alert">
              <strong>{run.status === 'solved' ? P.solved : P.failed}</strong>
              <span>{run.status === 'solved' ? P.solvedHow(puzzle.winIn) : P.failedHow}</span>
            </div>
            <div className="puzzle__actions">
              <button type="button" className="secondary-btn" data-testid="puzzle-solution" onClick={onSolution}>
                <Icon id="replay" />
                {P.solution}
              </button>
              {run.status === 'failed' ? (
                <button type="button" className="primary-btn" data-testid="puzzle-retry" onClick={retry}>
                  <Icon id="reset" />
                  {P.retry}
                </button>
              ) : onNext !== undefined ? (
                <button type="button" className="primary-btn" data-testid="puzzle-next" onClick={onNext}>
                  {P.next}
                </button>
              ) : (
                <button type="button" className="primary-btn" data-testid="puzzle-done" onClick={onBack}>
                  {P.back}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
