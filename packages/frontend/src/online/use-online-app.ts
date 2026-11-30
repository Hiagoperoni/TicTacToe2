/**
 * Fiação do modo online no App (SPEC-008 A4): cria o fluxo com o transporte da
 * configuração, abre convites vindos do link (`#room=`) e traduz eventos em
 * som/háptico. Mantém o App enxuto.
 */

import { useCallback, useEffect, useMemo } from 'react';
import type { HapticsPort } from '@ttt/shared/contracts';
import type { SynthController } from '../audio/synth';
import { resolveOnlineTransport, resolveRoomServerUrl } from '../net/config';
import { parseInvite } from '../net/room-link';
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

  // Convite por link: abre direto como convidado e limpa o hash (não reentra no F5).
  useEffect(() => {
    const invite = parseInvite(window.location.hash);
    if (invite === null) return;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    startOnline({ kind: 'invite-guest', roomId: invite.roomId, timeControl: invite.timeControl });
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
