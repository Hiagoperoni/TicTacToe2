/**
 * Container do modo online (SPEC-008 A4): liga o `OnlineFlow` às telas de espera,
 * de partida e de resultado, e dispara som/háptico pelos ganchos do App.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MatchRecord, MobileInputMode } from '@ttt/shared/contracts';
import type { Move } from '@ttt/shared/domain';
import { OnlineGameScreen } from '../screens/OnlineGameScreen';
import { OnlineLobbyScreen } from '../screens/OnlineLobbyScreen';
import { OnlineResultModal, outcomeOf, type OnlineOutcome } from '../screens/OnlineResultModal';
import { dayOf, recordFromOnline } from '../replay/match-record';
import { useT } from '../i18n/use-i18n';
import type { OnlineFlow as Flow } from '../session/online-flow';
import { useNow, useOnlineFlow, useOnlineSnapshot } from '../session/use-online-session';

export type OnlineFeedback = 'select' | 'move' | 'invalid' | OnlineOutcome;

export interface OnlineFlowProps {
  readonly flow: Flow;
  readonly inputMode: MobileInputMode;
  readonly shaking: boolean;
  readonly rank?: ReactNode;
  /** A cena dos pontos vem antes da janela de resultado. */
  readonly hold?: boolean;
  readonly onExit: () => void;
  readonly onPlayAi: () => void;
  readonly onFeedback: (event: OnlineFeedback) => void;
  /** SPEC-009: abre o replay da partida encerrada. */
  readonly onReplay: (record: MatchRecord) => void;
}

async function shareLink(link: string): Promise<boolean> {
  if (typeof navigator.share !== 'function') return false;
  try {
    await navigator.share({ url: link });
    return true;
  } catch {
    return false; // cancelado ou bloqueado: cai no copiar
  }
}

async function copyLink(link: string): Promise<boolean> {
  if (navigator.clipboard === undefined) return false;
  try {
    await navigator.clipboard.writeText(link);
    return true;
  } catch {
    return false; // sem permissão: a tela deixa o link selecionado
  }
}

export function OnlineFlow({ flow, inputMode, shaking, rank, hold = false, onExit, onPlayAi, onFeedback, onReplay }: OnlineFlowProps) {
  const t = useT();
  const state = useOnlineFlow(flow);
  const session = flow.session();
  const snap = useOnlineSnapshot(state.phase === 'playing' ? session : null);
  const running = state.phase === 'searching' || (snap !== null && snap.result === null && snap.status !== 'WAITING_PLAYERS');
  const now = useNow(running);
  const [inspecting, setInspecting] = useState(false);
  const lastSeq = useRef(0);

  useEffect(() => {
    setInspecting(false);
    lastSeq.current = 0;
  }, [state]);

  useEffect(() => {
    if (snap === null) return;
    if (snap.sequence > lastSeq.current) onFeedback('move');
    lastSeq.current = snap.sequence;
  }, [snap?.sequence, snap, onFeedback]);

  useEffect(() => {
    if (snap?.result != null && snap.myPlayer !== null) onFeedback(outcomeOf(snap.result, snap.myPlayer));
  }, [snap?.result, snap?.myPlayer, onFeedback]);

  const exit = () => {
    flow.cancel();
    onExit();
  };

  if (state.phase === 'idle') return null;
  if (state.phase !== 'playing' || snap === null || session === null) {
    if (state.phase === 'playing') return null;
    return (
      <OnlineLobbyScreen
        state={state}
        now={now}
        onCancel={exit}
        onRetry={() => (state.phase === 'failed' ? flow.start(state.entry) : flow.again())}
        onPlayAi={() => (flow.cancel(), onPlayAi())}
        onShare={shareLink}
        onCopy={copyLink}
      />
    );
  }

  const record = snap.result !== null ? recordFromOnline(snap, state.timeControl, state.opponent, dayOf(new Date())) : null;

  return (
    <>
      <OnlineGameScreen
        snapshot={snap}
        opponent={state.opponent}
        now={now}
        inputMode={inputMode}
        shaking={shaking}
        rank={rank}
        onPlay={(move: Move) => session.submit(move)}
        onSelect={() => onFeedback('select')}
        onInvalidMove={() => onFeedback('invalid')}
        onResign={() => session.surrender()}
        onReconnect={() => flow.reconnect()}
        onBackHome={exit}
      />
      {snap.result !== null && snap.myPlayer !== null && !inspecting && !hold ? (
        <OnlineResultModal
          result={snap.result}
          myPlayer={snap.myPlayer}
          state={snap.state}
          hosting={state.phase === 'playing' && state.hosting}
          onAgain={() => flow.again()}
          onMenu={exit}
          onInspect={() => setInspecting(true)}
          onReplay={record !== null ? () => onReplay(record) : undefined}
          replayUnavailable={record === null ? t('replay.incomplete') : undefined}
        />
      ) : null}
    </>
  );
}
