/** Liga a sessão com poderes ao React e ao worker (SPEC-032 A1). Uma partida por montagem. */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import type { VersusAiPort, VersusAiRequest, VersusAiResponse, VersusSession } from '@ttt/shared/contracts';
import type { Player } from '@ttt/shared/domain';
import { createVersusSession } from '@ttt/shared/versus/session';
import { WorkerAi } from './worker-ai';

export interface VersusMatch {
  readonly seed: number;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
}

export const createVersusWorkerAi = (): VersusAiPort =>
  new WorkerAi<VersusAiRequest, VersusAiResponse>({ createWorker: () => new Worker(new URL('../worker/versus.worker.ts', import.meta.url), { type: 'module' }) });

/** O React pode desmontar e montar de novo (modo estrito): só encerra se não voltar logo em seguida. */
export function useVersus(match: VersusMatch, ai?: VersusAiPort): VersusSession {
  const [session] = useState(() => createVersusSession({ ...match, ai: ai ?? createVersusWorkerAi() }));
  const leaving = useRef<ReturnType<typeof setTimeout>>();
  useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  useEffect(() => {
    clearTimeout(leaving.current);
    return () => {
      leaving.current = setTimeout(session.dispose, 0);
    };
  }, [session]);
  return session;
}
