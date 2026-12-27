/**
 * Fiação do modo online no App (SPEC-008 A4): cria o fluxo com o transporte da
 * configuração, abre convites vindos do link (`#room=`) e traduz eventos em
 * som/háptico. Mantém o App enxuto.
 */

import { useCallback, useEffect, useMemo, useSyncExternalStore, type MutableRefObject } from 'react';
import type { HapticsPort } from '@ttt/shared/contracts';
import type { SynthController } from '../audio/synth';
import { resolveOnlineTransport, resolveRoomServerUrl } from '../net/config';
import { storageTokenStore } from '../net/room-client';
import { hasInvite, parseInvite } from '../net/room-link';
import { safeStorage } from '../platform/safe-storage';
import { clearActiveRoom, resumableRoom, saveActiveRoom } from './active-room';
import { createOnlineFlow, type OnlineEntry, type OnlineFlow } from '../session/online-flow';
import { createOnlineEnv } from './online-env';
import type { OnlineFeedback } from './OnlineFlow';

export interface OnlineAppDeps {
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
  readonly onInvalid: () => void;
  readonly showOnline: () => void;
  /** Quem recebe o convite pode estar no meio de uma partida: quem chama decide se pergunta antes. */
  readonly guard?: MutableRefObject<InviteOpener>;
}

/** `valid` falso: o link veio quebrado, e `enter` só mostra isso. */
export type InviteOpener = (valid: boolean, enter: () => void) => void;

/** Há sala aberta com a partida ainda correndo. */
export function useRoomLive(flow: OnlineFlow): boolean {
  const phase = useSyncExternalStore(flow.subscribe, () => flow.getState().phase);
  const session = phase === 'playing' ? flow.session() : null;
  return useSyncExternalStore(session?.subscribe ?? never, () => session !== null && session.getSnapshot().result == null);
}
const never = () => () => undefined;

const TAB = safeStorage('sessionStorage');

export function useOnlineApp({ synth, haptics, onInvalid, showOnline, guard }: OnlineAppDeps) {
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
        if (state.phase === 'playing') saveActiveRoom(TAB, { roomId: state.roomId, timeControl: state.timeControl, opponent: state.opponent });
        else clearActiveRoom(TAB);
      }),
    [flow],
  );

  // Entrada pela URL: convite (`#room=`) abre como convidado — também quando o link é
  // aberto com o app já carregado (só o hash muda); senão retoma a partida da aba.
  useEffect(() => {
    const openInvite = (): boolean => {
      if (!hasInvite(window.location.hash)) return false;
      const invite = parseInvite(window.location.hash);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      const enter = () => {
        if (invite !== null) return startOnline({ kind: 'invite-guest', roomId: invite.roomId, timeControl: invite.timeControl });
        flow.reject();
        showOnline();
      };
      if (guard === undefined) enter();
      else guard.current(invite !== null, enter);
      return true;
    };
    if (!openInvite()) {
      const active = resumableRoom(TAB, storageTokenStore(TAB));
      if (active !== null) startOnline({ kind: 'resume', ...active });
    }
    const onHash = () => void openInvite();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [startOnline, flow, showOnline]);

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
