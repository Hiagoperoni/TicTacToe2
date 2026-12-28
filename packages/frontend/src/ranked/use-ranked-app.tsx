/**
 * Liga a ranqueada ao online (SPEC-034 §4). Valer pontos depende do servidor (SPEC-035): por
 * enquanto só o transporte de mentira (`npm run dev:mock`) joga de verdade; fora dele, o botão avisa.
 */

import { useCallback, useEffect, type ReactNode } from 'react';
import type { OnlineFeedback } from '../online/OnlineFlow';
import type { useOnlineApp } from '../online/use-online-app';
import { resolveOnlineTransport } from '../net/config';
import { RankBadge } from './RankBadge';
import { useRanked, type RankedRoute } from './use-ranked';

export interface RankedApp {
  readonly route: RankedRoute;
  readonly onPlay: (() => void) | null;
  /** Elo ao lado do nome, durante a partida. */
  readonly badge: ReactNode;
  readonly onFeedback: (event: OnlineFeedback) => void;
  /** Botão voltar do aparelho; `false` = nada aberto aqui. */
  readonly back: () => boolean;
}

export function useRankedApp({ flow, startOnline, onFeedback }: ReturnType<typeof useOnlineApp>): RankedApp {
  const route = useRanked();
  const { begin, rearm, cancel, faces, settle, playing } = route;
  const open = resolveOnlineTransport(import.meta.env.VITE_ONLINE_TRANSPORT) === 'mock' && route.rules === 'classic';

  useEffect(() => {
    let last = flow.getState().phase;
    return flow.subscribe(() => {
      const state = flow.getState();
      const { phase } = state;
      const from = last;
      last = phase;
      if (state.phase === 'playing') faces(state.opponent === 'bot');
      // "Jogar de novo" volta à fila sem passar pela página: a partida nova também vale.
      if (phase === 'searching') return rearm();
      // Saiu, abriu um convite ou retomou outra sala: dali em diante não vale pontos.
      if (phase === 'idle' || phase === 'inviting' || (phase === 'playing' && from !== 'searching' && from !== 'playing')) {
        // Largou no meio conta como derrota; se já tinha acabado, `settle` não faz nada.
        if (from === 'playing') settle('loss');
        cancel();
      }
    });
  }, [flow, rearm, cancel, faces, settle]);

  return {
    route,
    onPlay: open ? () => (begin(), startOnline({ kind: 'quick', timeControl: 'blitz' })) : null,
    badge: playing === null ? null : <RankBadge rank={route.profiles[playing].rank} size="small" />,
    onFeedback: useCallback(
      (event) => {
        onFeedback(event);
        if (event === 'win' || event === 'loss' || event === 'draw') settle(event);
      },
      [onFeedback, settle],
    ),
    back: () => {
      if (route.change !== null) return (route.dismiss(), true);
      return route.active && (route.close(), true);
    },
  };
}
