/** Narra cada lance novo; desfazer e voltar no replay não contam como lance. */

import { useEffect, useRef } from 'react';
import type { GameState, Move, Player } from '@ttt/shared/domain';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { announce } from './announcer';

export function useMoveAnnouncer(state: GameState, lastMove: Move | null | undefined, who: (player: Player) => string): void {
  const t = useT();
  const seen = useRef(state.moveCount);
  const before = useRef(state);
  useEffect(() => {
    const isNew = state.moveCount > seen.current;
    seen.current = state.moveCount;
    const { macroX, macroO } = before.current;
    before.current = state;
    if (!isNew || lastMove === null || lastMove === undefined) return;
    const player: Player = ((state.x[lastMove.board] ?? 0) & (1 << lastMove.cell)) !== 0 ? 1 : 2;
    announce(t('say.move', { who: who(player), board: lastMove.board + 1, cell: lastMove.cell + 1 }));
    const closed = ([[1, state.macroX & ~macroX], [2, state.macroO & ~macroO]] as const).flatMap(([p, mask]) =>
      Array.from({ length: 9 }, (_, b) => b).filter((b) => (mask & (1 << b)) !== 0).map((b) => t('say.closed', { who: who(p), quadrant: quadrantName(t, b) })));
    announce(...closed);
    // O lance é o que dispara; nomes e língua são lidos na hora.
  }, [state.moveCount, lastMove]);
}
