/**
 * Partida online (SPEC-008 §4.3 · R8.5–R8.7): o mesmo tabuleiro "#" da partida local,
 * relógios dos dois lados, oponente identificado (Humano/Bot), avisos de conexão e
 * de queda do oponente com a contagem do W.O., e desistência com confirmação.
 */

import { useRef, useState } from 'react';
import type { MobileInputMode, OnlineSnapshot, OpponentKind } from '@ttt/shared/contracts';
import { bitCount, type Move, type Player } from '@ttt/shared/domain';
import { COPY } from '../copy/pt-br';
import { ROOM_CLIENT_CONFIG } from '../net/config';
import { Board } from '../ui/board';
import { chargedSide, liveClocks } from '../ui/clock-display';
import { Icon } from '../ui/icons';
import { Mark } from '../ui/marks';
import { PlayerClock } from '../ui/player-clock';

export interface OnlineGameScreenProps {
  readonly snapshot: OnlineSnapshot;
  readonly opponent: OpponentKind;
  readonly now: number;
  readonly inputMode: MobileInputMode;
  readonly shaking: boolean;
  readonly onPlay: (move: Move) => void;
  readonly onSelect: () => void;
  readonly onInvalidMove: () => void;
  readonly onResign: () => void;
  readonly onBackHome: () => void;
}

const other = (p: Player): Player => (p === 1 ? 2 : 1);

function turnText(s: OnlineSnapshot, opponent: OpponentKind): string {
  if (s.result !== null || s.status === 'FINISHED') return COPY.online.turn.over;
  if (s.status === 'DISCONNECTED_GRACE_PERIOD') return COPY.online.turn.paused;
  if (s.myPlayer === null || s.status === 'WAITING_PLAYERS' || s.status === 'READY_CHECK') return COPY.online.turn.starting;
  if (s.pending === 'awaiting-server') return COPY.online.turn.sending;
  if (s.turn === s.myPlayer) return COPY.online.turn.yours;
  return opponent === 'bot' ? COPY.online.turn.bot : COPY.online.turn.theirs;
}

/** Instante local em que o oponente caiu (para contar a graça do W.O.). */
function useGraceSince(s: OnlineSnapshot, now: number): number | null {
  const since = useRef<number | null>(null);
  if (s.status === 'DISCONNECTED_GRACE_PERIOD' && !s.opponentConnected) since.current ??= now;
  else since.current = null;
  return since.current;
}

export function OnlineGameScreen(props: OnlineGameScreenProps) {
  const { snapshot: s, opponent, now } = props;
  const [confirming, setConfirming] = useState(false);
  const graceSince = useGraceSince(s, now);
  const me: Player = s.myPlayer ?? 1;
  const them = other(me);
  const clocks = liveClocks(s, now);
  const active = chargedSide(s);
  const live = s.status === 'IN_PROGRESS' || s.status === 'DISCONNECTED_GRACE_PERIOD';
  const canPlay = s.status === 'IN_PROGRESS' && s.pending === 'idle' && s.myPlayer !== null && s.turn === s.myPlayer && s.connection === 'open';
  const ms = (p: Player) => (p === 1 ? clocks.p1 : clocks.p2);
  const opponentName = opponent === 'bot' ? COPY.online.bot : COPY.online.human;
  const graceLeft = graceSince === null ? null : Math.max(0, Math.ceil((graceSince + ROOM_CLIENT_CONFIG.reconnectWindowMs - now) / 1_000));

  const back = () => (live && s.result === null ? setConfirming(true) : props.onBackHome());

  return (
    <>
      <header className="game-hud" data-testid="online-hud">
        <button type="button" className="icon-btn icon-btn--square" data-testid="online-game-back" aria-label={COPY.hud.menu} onClick={back}>
          <Icon id="menu" />
        </button>
        <div className="score-pill" aria-label={COPY.hud.scoreLabel(COPY.online.you, bitCount(me === 1 ? s.state.macroX : s.state.macroO), opponentName, bitCount(me === 1 ? s.state.macroO : s.state.macroX))}>
          <span className="score-pill__name">{COPY.online.you}</span>
          <strong>{bitCount(me === 1 ? s.state.macroX : s.state.macroO)}</strong>
          <span aria-hidden="true">–</span>
          <strong>{bitCount(me === 1 ? s.state.macroO : s.state.macroX)}</strong>
          <span className="score-pill__name">{opponentName}</span>
        </div>
        <span className="icon-btn--square" aria-hidden="true" />
      </header>

      <PlayerClock testId="clock-opponent" player={them} name={opponentName} badge={opponent === 'bot' ? COPY.online.botBadge : undefined} ms={ms(them)} active={active === them} />

      <div className="turn-banner" role="status" data-testid="online-turn">
        {live && s.result === null && s.myPlayer !== null ? (
          <span className={`turn-banner__mark turn-banner__mark--${s.turn === 1 ? 'x' : 'o'}${s.turn !== s.myPlayer ? ' turn-banner__mark--thinking' : ''}`}>
            <Mark id={s.turn === 1 ? 'X' : 'O'} />
          </span>
        ) : null}
        <span>{turnText(s, opponent)}</span>
      </div>

      {s.connection === 'reconnecting' ? (
        <div className="online-banner online-banner--warn" role="alert" data-testid="banner-reconnecting">{COPY.online.reconnecting}</div>
      ) : null}
      {graceLeft !== null ? (
        <div className="online-banner" role="alert" data-testid="banner-opponent-left">{COPY.online.opponentLeft(graceLeft)}</div>
      ) : null}

      <main className={`board-stage${props.shaking ? ' board-stage--shake' : ''}`}>
        <Board state={s.state} inputMode={props.inputMode} disabled={!canPlay} lastMove={s.lastMove} onPlay={props.onPlay} onSelect={props.onSelect} onInvalidMove={props.onInvalidMove} />
      </main>

      <PlayerClock testId="clock-me" player={me} name={COPY.online.you} ms={ms(me)} active={active === me} />

      <nav className="game-actions">
        {confirming ? (
          <div className="resign-confirm" role="alertdialog" aria-label={COPY.online.resignConfirm} data-testid="resign-confirm">
            <span>{COPY.online.resignConfirm}</span>
            <button type="button" className="secondary-btn" data-testid="resign-no" onClick={() => setConfirming(false)}>
              {COPY.online.resignNo}
            </button>
            <button type="button" className="primary-btn primary-btn--danger" data-testid="resign-yes" onClick={() => (setConfirming(false), props.onResign())}>
              {COPY.online.resignYes}
            </button>
          </div>
        ) : (
          <button type="button" className="icon-btn" data-testid="resign-btn" disabled={!live || s.result !== null} onClick={() => setConfirming(true)}>
            {COPY.online.resign}
          </button>
        )}
      </nav>
    </>
  );
}
