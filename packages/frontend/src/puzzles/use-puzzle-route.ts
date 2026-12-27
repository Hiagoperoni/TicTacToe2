/**
 * Rota dos puzzles no App (SPEC-010 A3): Desafio do dia e Treino por nível, com o
 * progresso local. Fora do App para mantê-lo abaixo do limite de linhas.
 */

import { useCallback, useMemo, useState } from 'react';
import type { Puzzle, PuzzleLevel } from '@ttt/shared/contracts';
import { PUZZLE_PACK, dailyPuzzle } from '@ttt/shared/puzzles';
import { dailyStreak, loadProgress, localDay, nextTraining, recordResult, type DailyResult, type ProgressStorage, type PuzzleProgress } from './progress';

export type PuzzleSession =
  | { readonly kind: 'daily'; readonly puzzle: Puzzle; readonly day: string }
  | { readonly kind: 'training'; readonly puzzle: Puzzle; readonly level: PuzzleLevel };

export const DEFAULT_TRAINING_LEVEL: PuzzleLevel = 2;

export interface PuzzleRoute {
  readonly session: PuzzleSession | null;
  /** Muda a cada abertura: a tela remonta com o puzzle novo. */
  readonly openCount: number;
  readonly progress: PuzzleProgress;
  readonly today: string;
  readonly daily: Puzzle;
  readonly dailyStatus: 'new' | DailyResult;
  readonly streak: number;
  readonly level: PuzzleLevel;
  readonly setLevel: (level: PuzzleLevel) => void;
  readonly openDaily: () => void;
  readonly openTraining: () => void;
  readonly next: () => void;
  readonly close: () => void;
  readonly finish: (result: DailyResult) => void;
}

export function usePuzzleRoute(storage: ProgressStorage, now: () => Date = () => new Date()): PuzzleRoute {
  const [progress, setProgress] = useState<PuzzleProgress>(() => loadProgress(storage));
  const [opened, setOpened] = useState<{ readonly session: PuzzleSession | null; readonly count: number }>({ session: null, count: 0 });
  const [level, setLevel] = useState<PuzzleLevel>(DEFAULT_TRAINING_LEVEL);
  const date = now();
  const today = localDay(date);
  const daily = useMemo(() => dailyPuzzle(new Date(`${today}T12:00:00Z`), PUZZLE_PACK), [today]);
  const open = useCallback((session: PuzzleSession) => setOpened((o) => ({ session, count: o.count + 1 })), []);

  const openTraining = useCallback(() => {
    const puzzle = nextTraining(PUZZLE_PACK, level, progress);
    if (puzzle !== null) open({ kind: 'training', puzzle, level });
  }, [level, progress, open]);

  const next = useCallback(() => {
    const current = opened.session;
    if (current?.kind !== 'training') return;
    const puzzle = nextTraining(PUZZLE_PACK, current.level, progress, current.puzzle.id);
    if (puzzle !== null) open({ kind: 'training', puzzle, level: current.level });
  }, [opened.session, progress, open]);

  const finish = useCallback(
    (result: DailyResult) => {
      const current = opened.session;
      if (current === null) return;
      setProgress(recordResult(storage, current.puzzle.id, result, current.kind === 'daily' ? current.day : null));
    },
    [opened.session, storage],
  );

  return {
    session: opened.session,
    openCount: opened.count,
    progress,
    today,
    daily,
    dailyStatus: progress.daily[today] ?? 'new',
    streak: dailyStreak(progress, today),
    level,
    setLevel,
    openDaily: useCallback(() => open({ kind: 'daily', puzzle: daily, day: today }), [open, daily, today]),
    openTraining,
    next,
    close: useCallback(() => setOpened((o) => ({ ...o, session: null })), []),
    finish,
  };
}
