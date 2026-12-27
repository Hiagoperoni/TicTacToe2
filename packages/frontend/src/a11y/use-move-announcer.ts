/** Narra cada lance novo; desfazer e voltar no replay não contam como lance. */

import { useEffect, useRef } from 'react';
import type { GameState, Move, Player } from '@ttt/shared/domain';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { announce } from './announcer';

export function useMoveAnnouncer(state: GameState, lastMove: Move | null | undefined, who: (player: Player) => string): void {
  const t = useT();
  const seen = useRef(state.moveCount);
  useEffect(() => {
    const isNew = state.moveCount > seen.current;
    seen.current = state.moveCount;
    if (!isNew || lastMove === null || lastMove === undefined) return;
    const player: Player = ((state.x[lastMove.board] ?? 0) & (1 << lastMove.cell)) !== 0 ? 1 : 2;
    announce(t('say.move', { who: who(player), board: lastMove.board + 1, cell: lastMove.cell + 1 }));
    // Só pode ter fechado agora: em quadrante fechado não se joga. Comparar com antes confundiria quem mudou de lugar.
    if (((player === 1 ? state.macroX : state.macroO) & (1 << lastMove.board)) !== 0) announce(t('say.closed', { who: who(player), quadrant: quadrantName(t, lastMove.board) }));
    // O lance é o que dispara; nomes e língua são lidos na hora.
  }, [state.moveCount, lastMove]);
}
