/** Todos os usos legais da mão de quem está na vez. */

import type { TechniqueId, TechniqueUse } from '../contracts/battle';
import type { VersusState } from '../contracts/versus';
import { BOARD_COUNT } from '../domain';
import { versusEngine } from './engine';

function targets(id: TechniqueId): readonly TechniqueUse[] {
  if (id === 'carousel') return [{ id }];
  const boards = Array.from({ length: BOARD_COUNT }, (_, i) => i);
  if (id !== 'swap') return boards.map((board) => ({ id, board }));
  return boards.flatMap((a) => boards.slice(a + 1).map((b) => ({ id, a, b })));
}

export function legalUses(s: VersusState): readonly TechniqueUse[] {
  if (s.offer !== null || s.usedThisTurn) return [];
  return [...new Set(s.hands[s.game.player].map((p) => p.id))].flatMap(targets).filter((use) => versusEngine.canUse(s, use));
}
