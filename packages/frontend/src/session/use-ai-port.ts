/**
 * Porta da IA local (SPEC-005): Web Worker criado sob demanda e descartado no unmount;
 * injetável em teste. Extraído do App na SPEC-008 A4 (limite de 300 linhas).
 */

import { useEffect, useMemo, useRef } from 'react';
import type { AiPort } from '@ttt/shared/contracts';
import { WorkerAi } from './worker-ai';

export function useAiPort(injected: AiPort | undefined): AiPort {
  const workerRef = useRef<WorkerAi | null>(null);
  useEffect(() => {
    if (injected !== undefined) return;
    const worker = new WorkerAi();
    workerRef.current = worker;
    return () => {
      worker.dispose();
      if (workerRef.current === worker) workerRef.current = null;
    };
  }, [injected]);

  return useMemo<AiPort>(
    () =>
      injected ?? {
        request: (req) => {
          if (workerRef.current === null) workerRef.current = new WorkerAi();
          return workerRef.current.request(req);
        },
      },
    [injected],
  );
}

/** Semente de partida: CSPRNG do navegador quando houver. */
export function randomSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] || 1;
  }
  return (Date.now() & 0x7fffffff) || 1;
}
