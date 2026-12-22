/**
 * Sessão da run (SPEC-015 A3): estado à mostra e gravação a cada passo. O resultado de
 * uma luta é gravado na hora em `settled`, mas a tela só avança quando o jogador pede.
 */

import { useCallback, useState } from 'react';
import type { BattleState, RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { loadRun, saveRun } from './run-storage';

export interface RunSession {
  readonly run: RunState | null;
  readonly settled: RunState | null;
  readonly start: (seed: number) => void;
  readonly finishFight: (battle: BattleState) => void;
  readonly advance: () => void;
  /** Aplica uma ação da loja. */
  readonly act: (action: (run: RunState) => RunState) => void;
  readonly abandon: () => void;
}

export function useRun(): RunSession {
  const [run, setRun] = useState<RunState | null>(loadRun);
  const [settled, setSettled] = useState<RunState | null>(null);

  const commit = useCallback((next: RunState | null) => {
    saveRun(next);
    setSettled(null);
    setRun(next);
  }, []);

  return {
    run,
    settled,
    start: (seed) => commit(runEngine.start(seed)),
    finishFight: (battle) => {
      if (run === null) return;
      const next = runEngine.settle(run, battle);
      saveRun(next);
      setSettled(next);
    },
    advance: () => commit(settled),
    act: (action) => {
      if (run !== null) commit(action(run));
    },
    abandon: () => commit(null),
  };
}
