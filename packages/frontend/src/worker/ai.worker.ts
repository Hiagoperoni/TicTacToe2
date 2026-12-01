/**
 * Web Worker do motor de IA: recebe o estado + dificuldade e devolve a jogada.
 * Toda a lógica pesada fica em packages/shared/src/ai (puro); o worker só transporta.
 * Contratos (AiRequest/AiResponse) são do `@ttt/shared/contracts` (SPEC-003 §1.1, Task 0 / B1).
 *
 * SPEC-011: o motor vive enquanto o worker vive, então Competitivo e Mestre herdam a
 * árvore do turno anterior (posição achada pelo hash de Zobrist).
 */

import type { AiRequest, AiResponse } from '@ttt/shared/contracts';
import { createAiEngine } from '@ttt/shared/ai/engine';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<AiRequest>) => void) | null;
  postMessage: (message: AiResponse) => void;
};

const engine = createAiEngine();

scope.onmessage = (event: MessageEvent<AiRequest>) => {
  const { id, state, difficulty, seed } = event.data;
  const result = engine.think(state, difficulty, seed);
  scope.postMessage({
    id,
    move: result.move,
    iterations: result.iterations,
    elapsedMs: result.elapsedMs,
    reusedVisits: result.reusedVisits,
  });
};
