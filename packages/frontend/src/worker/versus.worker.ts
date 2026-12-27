/** Web Worker da partida com poderes (SPEC-032 A1): só transporta; a IA fica em packages/shared/src/versus. */

import type { VersusAiRequest, VersusAiResponse } from '@ttt/shared/contracts';
import { createVersusAi } from '@ttt/shared/versus/ai';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<VersusAiRequest>) => void) | null;
  postMessage: (message: VersusAiResponse) => void;
};

const ai = createVersusAi();

scope.onmessage = ({ data }) => scope.postMessage({ id: data.id, actions: ai.turn(data.state, data.difficulty, data.seed) });
