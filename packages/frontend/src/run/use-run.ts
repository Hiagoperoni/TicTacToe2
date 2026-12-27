/**
 * Sessão da run (SPEC-015 A3 · SPEC-018 A3): estado à mostra e gravação a cada passo. O
 * resultado de uma luta é gravado na hora em `settled`, mas a tela só avança quando o
 * jogador pede. A página lida é somada junto, uma vez só.
 */

import { useCallback, useRef, useState } from 'react';
import type { BattleState, Progress, RunState } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { runEngine } from '@ttt/shared/run';
import type { Choice } from './NotebookPicker';
import { fightGains, type Gains } from './gains';
import { loadProgress, rememberInk, rememberNotebook, saveProgress, setupOf } from './progress-storage';
import { loadRun, saveRun } from './run-storage';

export interface RunSession {
  readonly run: RunState | null;
  readonly settled: RunState | null;
  readonly progress: Progress;
  /** O que a última luta rendeu. */
  readonly gains: Gains;
  readonly start: (seed: number, choice: Choice) => void;
  readonly finishFight: (battle: BattleState) => void;
  readonly advance: () => void;
  /** Aplica uma ação da loja. */
  readonly act: (action: (run: RunState) => RunState) => void;
  readonly turnPage: () => void;
  /** Encerra a run, vencida ou abandonada. */
  readonly close: () => void;
}

export function useRun(): RunSession {
  const [run, setRun] = useState<RunState | null>(loadRun);
  const [settled, setSettled] = useState<RunState | null>(null);
  const [{ progress, before }, setProgress] = useState(() => {
    const saved = loadProgress();
    return { progress: saved, before: saved };
  });

  /** A run mais nova: dois toques podem chegar antes de a tela se redesenhar. */
  const latest = useRef(run);

  const commit = useCallback((next: RunState | null) => {
    latest.current = next;
    saveRun(next);
    setSettled(null);
    setRun(next);
  }, []);
  const now = settled ?? run;

  return {
    run,
    settled,
    progress,
    gains: fightGains(before, progress, now),
    start: (seed, choice) => {
      rememberNotebook(choice.notebook);
      rememberInk(choice.ink);
      const next = runEngine.start(seed, setupOf(progress, choice));
      const seen = saveProgress(progressEngine.begin(progress, next));
      setProgress({ before: seen, progress: seen });
      commit(next);
    },
    finishFight: (battle) => {
      if (run === null || settled !== null) return;
      const next = runEngine.settle(run, battle);
      saveRun(next);
      setSettled(next);
      setProgress({ before: progress, progress: saveProgress(progressEngine.record(progress, run, next)) });
    },
    advance: () => commit(settled),
    act: (action) => {
      if (latest.current === null) return;
      try {
        commit(action(latest.current));
      } catch (error) {
        // Toque repetido: na run mais nova, a ação já não vale.
        if (!(error instanceof RangeError)) throw error;
      }
    },
    turnPage: () => {
      if (now !== null) commit(runEngine.turnPage(now));
    },
    close: () => commit(null),
  };
}
