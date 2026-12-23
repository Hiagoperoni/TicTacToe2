/**
 * Puzzles na Home (SPEC-010 R10.6): card do Desafio do dia (sempre visível — o
 * motivo para voltar amanhã) e painel de Treino por nível.
 */

import { PUZZLE_LEVELS, type Puzzle, type PuzzleLevel } from '@ttt/shared/contracts';
import { PUZZLE_PACK, puzzlesOfLevel } from '@ttt/shared/puzzles';
import { useT } from '../i18n/use-i18n';
import type { DailyResult, PuzzleProgress } from './progress';

export interface DailyCardProps {
  readonly puzzle: Puzzle;
  readonly status: 'new' | DailyResult;
  readonly streak: number;
  readonly onPlay: () => void;
}

export function DailyCard({ puzzle, status, streak, onPlay }: DailyCardProps) {
  const t = useT();
  return (
    <button type="button" className={`daily-card daily-card--${status}`} data-testid="daily-card" data-status={status} onClick={onPlay}>
      <span className="daily-card__text">
        <strong>{t('puzzles.daily')}</strong>
        <span>
          {t(`puzzles.level.${puzzle.winIn}`)} · {t('puzzles.winIn', { n: puzzle.winIn })}
        </span>
      </span>
      <span className="daily-card__meta">
        <span className="daily-card__status" data-testid="daily-status">{t(`puzzles.status.${status}`)}</span>
        {streak > 0 ? <span className="daily-card__streak" data-testid="daily-streak">{t('puzzles.streak', { n: streak })}</span> : null}
      </span>
      <span className="daily-card__cta">{status === 'new' ? t('puzzles.play') : t('common.playAgain')}</span>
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
  const t = useT();
  const list = puzzlesOfLevel(PUZZLE_PACK, level);
  const done = list.filter((p) => progress.solved.includes(p.id)).length;
  return (
    <>
      <div>
        <div className="home__field-label">{t('puzzles.level')}</div>
        <div className="segmented" role="group" aria-label={t('puzzles.level')}>
          {PUZZLE_LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              className="segmented__item segmented__item--stacked"
              data-testid={`plevel-${l}`}
              aria-pressed={level === l}
              onClick={() => onLevel(l)}
            >
              <span>{t(`puzzles.level.${l}`)}</span>
              <small>{t('puzzles.moves', { n: l })}</small>
            </button>
          ))}
        </div>
      </div>
      <p className="training__progress" data-testid="training-progress">{t('puzzles.progress', { done, total: list.length })}</p>
      <button type="button" className="primary-btn" data-testid="puzzle-train" onClick={onTrain}>
        {t('puzzles.train')}
      </button>
    </>
  );
}
