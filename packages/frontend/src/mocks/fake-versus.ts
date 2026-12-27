/** IA de mentira da partida com poderes: primeira carta, primeiro poder que servir e primeiro lance. */

import type { VersusAction, VersusAiPort } from '@ttt/shared/contracts';
import { legalMoves } from '@ttt/shared/domain';
import { legalUses, versusEngine } from '@ttt/shared/versus';

export const fakeVersusAi: VersusAiPort = {
  request: async ({ id, state }) => {
    const actions: VersusAction[] = [];
    let s = state;
    const act = (action: VersusAction) => {
      s = versusEngine.apply(s, action);
      actions.push(action);
    };
    if (s.offer !== null) act({ kind: 'choose', option: 0 });
    const use = legalUses(s)[0];
    if (use !== undefined) act({ kind: 'use', use });
    if (s.game.status === 'in_progress') act({ kind: 'move', move: legalMoves(s.game)[0]! });
    return { id, actions };
  },
};
