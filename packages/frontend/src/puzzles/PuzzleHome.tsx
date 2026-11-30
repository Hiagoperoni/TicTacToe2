/**
 * Puzzles na Home (SPEC-010 R10.6): card do Desafio do dia (sempre visível — o
 * motivo para voltar amanhã) e painel de Treino por nível.
 */

import { PUZZLE_LEVELS, type Puzzle, type PuzzleLevel } from '@ttt/shared/contracts';
import { PUZZLE_PACK, puzzlesOfLevel } from '@ttt/shared/puzzles';
import { COPY } from '../copy/pt-br';
import type { DailyResult, PuzzleProgress } from './progress';

const P = COPY.puzzles;

export interface DailyCardProps {
  readonly puzzle: Puzzle;
  readonly status: 'new' | DailyResult;
  readonly streak: number;
  readonly onPlay: () => void;
}

export function DailyCard({ puzzle, status, streak, onPlay }: DailyCardProps) {
  return (
    <button type="button" className={`daily-card daily-card--${status}`} data-testid="daily-card" data-status={status} onClick={onPlay}>
      <span className="daily-card__text">
        <strong>{P.daily}</strong>
        <span>
          {P.levels[puzzle.winIn]} · {P.winIn(puzzle.winIn)}
        </span>
      </span>
      <span className="daily-card__meta">
        <span className="daily-card__status" data-testid="daily-status">{P.status[status]}</span>
        {streak > 0 ? <span className="daily-card__streak" data-testid="daily-streak">{P.streak(streak)}</span> : null}
      </span>
      <span className="daily-card__cta">{status === 'new' ? P.play : P.again}</span>
    </button>
  );
}

export interface TrainingPanelProps {
  readonly level: PuzzleLevel;
  readonly progress: PuzzleProgress;
  readonly onLevel: (level: PuzzleLevel) => void;
  readonly onTrain: () => void;
}

export function TrainingPanel({ level, progress, onLevel, onTrain }: TrainingPanelProps) {
  const list = puzzlesOfLevel(PUZZLE_PACK, level);
  const done = list.filter((p) => progress.solved.includes(p.id)).length;
  return (
    <>
      <div>
        <div className="home__field-label">{P.level}</div>
        <div className="segmented" role="group" aria-label={P.level}>
          {PUZZLE_LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              className="segmented__item segmented__item--stacked"
              data-testid={`plevel-${l}`}
              aria-pressed={level === l}
              onClick={() => onLevel(l)}
            >
              <span>{P.levels[l]}</span>
              <small>{P.moves(l)}</small>
            </button>
          ))}
        </div>
      </div>
      <p className="training__progress" data-testid="training-progress">{P.progress(done, list.length)}</p>
      <button type="button" className="primary-btn" data-testid="puzzle-train" onClick={onTrain}>
        {P.train}
      </button>
    </>
  );
}
