/**
 * Hook React sobre `GameSession` (SPEC-005 A5).
 */

import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import type { AiPort, GameSession, GameSnapshot, MatchMode, ResetOptions } from '@ttt/shared/contracts';
import type { Move, Player } from '@ttt/shared/domain';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import { createLocalSession } from '@ttt/shared/session/local-session';

export type { AiPort, GameSnapshot, MatchMode };

export interface UseGameSessionOptions {
  readonly ai: AiPort;
  readonly mode?: MatchMode;
  readonly difficulty?: Difficulty;
  readonly humanPlayer?: Player;
  readonly seed?: number;
}

export interface GameSessionApi {
  readonly snapshot: GameSnapshot;
  readonly play: (move: Move) => void;
  readonly undo: () => void;
  readonly reset: (options?: ResetOptions) => void;
  readonly setDifficulty: (difficulty: Difficulty) => void;
  readonly error: string | null;
}

function sameSnapshot(a: GameSnapshot, b: GameSnapshot): boolean {
  return (
    a.state === b.state &&
    a.mode === b.mode &&
    a.difficulty === b.difficulty &&
    a.humanPlayer === b.humanPlayer &&
    a.turn === b.turn &&
    a.aiPending === b.aiPending &&
    a.aiError === b.aiError &&
    a.canUndo === b.canUndo &&
    a.lastMove === b.lastMove &&
    a.lastCapturedBoard === b.lastCapturedBoard
  );
}

export function useGameSession(options: UseGameSessionOptions): GameSessionApi {
  const { ai, mode, difficulty, humanPlayer, seed } = options;
  const [session] = useState<GameSession>(() =>
    createLocalSession({ ai, mode, difficulty, humanPlayer, seed }),
  );
  const [error, setError] = useState<string | null>(null);

  const cacheRef = useRef<GameSnapshot | null>(null);
  const getSnapshot = useCallback((): GameSnapshot => {
    const next = session.getSnapshot();
    const prev = cacheRef.current;
    if (prev !== null && sameSnapshot(prev, next)) return prev;
    cacheRef.current = next;
    return next;
  }, [session]);

  const snapshot = useSyncExternalStore(session.subscribe, getSnapshot, getSnapshot);

  const play = useCallback(
    (move: Move) => {
      try {
        session.play(move);
        setError(null);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'falha ao aplicar jogada');
      }
    },
    [session],
  );

  const undo = useCallback(() => {
    session.undo();
    setError(null);
  }, [session]);

  const reset = useCallback(
    (nextOptions?: ResetOptions) => {
      session.reset(nextOptions);
      setError(null);
    },
    [session],
  );

  const setDifficulty = useCallback(
    (next: Difficulty) => {
      session.setDifficulty(next);
    },
    [session],
  );

  return { snapshot, play, undo, reset, setDifficulty, error };
}
