/**
 * Fiação do modo online no App (SPEC-008 A4): cria o fluxo com o transporte da
 * configuração, abre convites vindos do link (`#room=`) e traduz eventos em
 * som/háptico. Mantém o App enxuto.
 */

import { useCallback, useEffect, useMemo } from 'react';
import type { HapticsPort } from '@ttt/shared/contracts';
import type { SynthController } from '../audio/synth';
import { resolveOnlineTransport, resolveRoomServerUrl } from '../net/config';
import { storageTokenStore } from '../net/room-client';
import { parseInvite } from '../net/room-link';
import { clearActiveRoom, resumableRoom, saveActiveRoom } from './active-room';
import { createOnlineFlow, type OnlineEntry } from '../session/online-flow';
import { createOnlineEnv } from './online-env';
import type { OnlineFeedback } from './OnlineFlow';

export interface OnlineAppDeps {
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
  readonly onInvalid: () => void;
  readonly showOnline: () => void;
}

export function useOnlineApp({ synth, haptics, onInvalid, showOnline }: OnlineAppDeps) {
  const flow = useMemo(
    () =>
      createOnlineFlow(
        createOnlineEnv(resolveOnlineTransport(import.meta.env.VITE_ONLINE_TRANSPORT), resolveRoomServerUrl(import.meta.env.VITE_ROOM_SERVER_URL)),
      ),
    [],
  );
  useEffect(() => () => flow.dispose(), [flow]);

  const startOnline = useCallback(
    (entry: OnlineEntry) => {
      void synth.resume();
      flow.start(entry);
      showOnline();
    },
    [flow, synth, showOnline],
  );

  // Guarda a partida em curso (retomada no F5) e limpa fora dela.
  useEffect(
    () =>
      flow.subscribe(() => {
        const state = flow.getState();
        const storage = window.sessionStorage;
        if (state.phase === 'playing') saveActiveRoom(storage, { roomId: state.roomId, timeControl: state.timeControl, opponent: state.opponent });
        else clearActiveRoom(storage);
      }),
    [flow],
  );

  // Entrada pela URL: convite (`#room=`) abre como convidado — também quando o link é
  // aberto com o app já carregado (só o hash muda); senão retoma a partida da aba.
  useEffect(() => {
    const openInvite = (): boolean => {
      const invite = parseInvite(window.location.hash);
      if (invite === null) return false;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      startOnline({ kind: 'invite-guest', roomId: invite.roomId, timeControl: invite.timeControl });
      return true;
    };
    if (!openInvite()) {
      const active = resumableRoom(window.sessionStorage, storageTokenStore(window.sessionStorage));
      if (active !== null) startOnline({ kind: 'resume', ...active });
    }
    const onHash = () => void openInvite();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [startOnline]);

  const onFeedback = useCallback(
    (event: OnlineFeedback) => {
      if (event === 'select') return (synth.play('select'), haptics.trigger('tap'));
      if (event === 'move') return (synth.play('impact'), haptics.trigger('confirm'));
      if (event === 'invalid') return onInvalid();
      if (event === 'draw') return undefined;
      synth.play(event === 'win' ? 'gameOverWin' : 'gameOverLose');
      haptics.trigger(event === 'win' ? 'victory' : 'error');
      return undefined;
    },
    [synth, haptics, onInvalid],
  );

  return { flow, startOnline, onFeedback };
}
