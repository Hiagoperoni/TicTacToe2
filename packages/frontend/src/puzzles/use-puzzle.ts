/**
 * Partida do puzzle na UI (SPEC-010 I8): o lance do jogador aparece na hora e a
 * resposta do oponente depois de um respiro curto, para ser lida. A regra (prova)
 * vem de `@ttt/shared/puzzles`; aqui só há ritmo e estado de tela.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Puzzle, PuzzleRunState } from '@ttt/shared/contracts';
import { applyMove, type GameState, type Move } from '@ttt/shared/domain';
import { playRun, startRun } from '@ttt/shared/puzzles';
import type { TimerPort } from '../replay/use-replay';

export const PUZZLE_UI = {
  /** Respiro antes da resposta do oponente aparecer. */
  replyDelayMs: 450,
} as const;

const browserTimers: TimerPort = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id as ReturnType<typeof globalThis.setTimeout>),
};

export interface PuzzleView {
  readonly run: PuzzleRunState;
  /** Estado na tela (pode estar entre o lance do jogador e a resposta). */
  readonly state: GameState;
  readonly lastMove: Move | null;
  /** Esperando a resposta do oponente: tabuleiro travado. */
  readonly replying: boolean;
  readonly play: (move: Move) => void;
  readonly retry: () => void;
}

export function usePuzzle(puzzle: Puzzle, timers: TimerPort = browserTimers, delayMs: number = PUZZLE_UI.replyDelayMs): PuzzleView {
  const [run, setRun] = useState<PuzzleRunState>(() => startRun(puzzle));
  const [interim, setInterim] = useState<{ readonly state: GameState; readonly move: Move } | null>(null);
  const pending = useRef<unknown>(null);

  const cancel = useCallback(() => {
    if (pending.current !== null) timers.clearTimeout(pending.current);
    pending.current = null;
  }, [timers]);

  useEffect(() => cancel, [cancel]);

  const play = useCallback(
    (move: Move) => {
      if (interim !== null || run.status !== 'playing') return;
      const next = playRun(run, move);
      if (next === run) return;
      if (next.played.length === run.played.length + 1) {
        setRun(next); // acabou no lance do jogador (vitória ou erro)
        return;
      }
      setInterim({ state: applyMove(run.state, move), move });
      pending.current = timers.setTimeout(() => {
        pending.current = null;
        setInterim(null);
        setRun(next);
      }, delayMs);
    },
    [interim, run, timers, delayMs],
  );

  const retry = useCallback(() => {
    cancel();
    setInterim(null);
    setRun(startRun(puzzle));
  }, [cancel, puzzle]);

  return {
    run,
    state: interim?.state ?? run.state,
    lastMove: interim?.move ?? run.lastMove,
    replying: interim !== null,
    play,
    retry,
  };
}
