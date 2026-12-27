/**
 * Partida online (SPEC-008 §4.3 · R8.5–R8.7): o mesmo tabuleiro "#" da partida local,
 * relógios dos dois lados, oponente identificado (Humano/Bot), avisos de conexão e
 * de queda do oponente com a contagem do W.O., e desistência com confirmação.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MobileInputMode, OnlineSnapshot, OpponentKind } from '@ttt/shared/contracts';
import { bitCount, type Move, type Player } from '@ttt/shared/domain';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { Dialog } from '../a11y/Dialog';
import { useKeepFocus, useScreenFocus } from '../a11y/focus';
import { useEscape } from '../a11y/use-escape';
import { useMoveAnnouncer } from '../a11y/use-move-announcer';
import { announce } from '../a11y/announcer';
import { ROOM_CLIENT_CONFIG } from '../net/config';
import { Board } from '../ui/board';
import { chargedSide, isLowTime, liveClocks } from '../ui/clock-display';
import { Icon } from '../ui/icons';
import { AtticScene } from '../pixel/AtticScene';
import { PieceTile, Sheet, useSheet } from '../pixel/Sheet';
import { PlayerClock } from '../ui/player-clock';

export interface OnlineGameScreenProps {
  readonly snapshot: OnlineSnapshot;
  readonly opponent: OpponentKind;
  readonly now: number;
  readonly inputMode: MobileInputMode;
  readonly shaking: boolean;
  /** Seu elo, quando a partida vale pontos. */
  readonly rank?: ReactNode;
  readonly onPlay: (move: Move) => void;
  readonly onSelect: () => void;
  readonly onInvalidMove: () => void;
  readonly onResign: () => void;
  /** A conexão foi dada por perdida: tentar a mesma sala outra vez. */
  readonly onReconnect: () => void;
  readonly onBackHome: () => void;
}

const other = (p: Player): Player => (p === 1 ? 2 : 1);

function turnText(t: Translate, s: OnlineSnapshot, opponent: OpponentKind): string {
  if (s.result !== null || s.status === 'FINISHED') return t('online.turn.over');
  if (s.status === 'DISCONNECTED_GRACE_PERIOD' || s.connection === 'closed') return t('online.turn.paused');
  if (s.myPlayer === null || s.status === 'WAITING_PLAYERS' || s.status === 'READY_CHECK') return t('online.turn.starting');
  if (s.pending === 'awaiting-server') return t('online.turn.sending');
  if (s.turn === s.myPlayer) return t('turn.yours');
  return opponent === 'bot' ? t('online.turn.bot') : t('online.turn.theirs');
}

/** Instante local em que o oponente caiu (para contar a graça do W.O.). */
function useGraceSince(s: OnlineSnapshot, now: number): number | null {
  const since = useRef<number | null>(null);
  if (s.status === 'DISCONNECTED_GRACE_PERIOD' && !s.opponentConnected) since.current ??= now;
  else since.current = null;
  return since.current;
}

export function OnlineGameScreen(props: OnlineGameScreenProps) {
  const t = useT();
  const { snapshot: s, opponent, now } = props;
  const screen = useScreenFocus<HTMLElement>();
  const [confirming, setConfirming] = useState(false);
  const graceSince = useGraceSince(s, now);
  const me: Player = s.myPlayer ?? 1;
  const them = other(me);
  const clocks = liveClocks(s, now);
  const active = chargedSide(s);
  const live = s.status === 'IN_PROGRESS' || s.status === 'DISCONNECTED_GRACE_PERIOD';
  /** Acabou o tempo de tentar voltar e não há resultado: sem saída própria, a tela ficaria presa. */
  const lost = live && s.result === null && s.connection === 'closed';
  const canPlay = s.status === 'IN_PROGRESS' && s.pending === 'idle' && s.myPlayer !== null && s.turn === s.myPlayer && s.connection === 'open';
  const ms = (p: Player) => (p === 1 ? clocks.p1 : clocks.p2);
  const opponentName = opponent === 'bot' ? t('common.bot') : t('common.opponent');
  const graceLeft = graceSince === null ? null : Math.max(0, Math.ceil((graceSince + ROOM_CLIENT_CONFIG.reconnectWindowMs - now) / 1_000));

  useMoveAnnouncer(s.state, s.lastMove, (p) => (p === me ? t('common.you') : opponentName));
  // Uma vez só: a contagem na tela muda a cada segundo.
  useEffect(() => {
    if (graceLeft !== null) announce(t('online.opponentLeft', { seconds: graceLeft }));
  }, [graceLeft === null]);

  const hurry = live && s.result === null && isLowTime(ms(me));
  useEffect(() => {
    if (hurry) announce(t('online.lowTime'));
  }, [hurry]);

  const back = () => (live && s.result === null && !lost ? setConfirming(true) : props.onBackHome());

  useEscape(screen, back);
  useKeepFocus(screen, lost);
  /** Sem rede o pedido não chega: sair basta, e o oponente vence pela ausência. */
  const resign = () => {
    setConfirming(false);
    if (s.connection === 'open') props.onResign();
    else props.onBackHome();
  };

  return (
    <section className="desk desk--online px-ui" data-testid="online-screen">
      <h1 className="ttt-visually-hidden">{t('online.mode')}</h1>
      <AtticScene scene="desk" />
      <header className="game-hud" data-testid="online-hud">
        <button type="button" className="icon-btn icon-btn--square" data-testid="online-game-back" aria-label={t('common.menu')} onClick={back}>
          <Icon id="menu" />
        </button>
        <div className="score-pill plank" role="img" aria-label={t('hud.score', { a: t('common.you'), aScore: bitCount(me === 1 ? s.state.macroX : s.state.macroO), b: opponentName, bScore: bitCount(me === 1 ? s.state.macroO : s.state.macroX) })}>
          <span className="score-pill__name">{t('common.you')}</span>
          <strong>{bitCount(me === 1 ? s.state.macroX : s.state.macroO)}</strong>
          <span aria-hidden="true">–</span>
          <strong>{bitCount(me === 1 ? s.state.macroO : s.state.macroX)}</strong>
          <span className="score-pill__name">{opponentName}</span>
        </div>
      </header>

      <PlayerClock testId="clock-opponent" side="them" face={opponent === 'bot' ? 'computer' : undefined} player={them} name={opponentName} badge={opponent === 'bot' ? t('online.botBadge') : undefined} ms={ms(them)} active={active === them} />

      <div className="desk__news plank">
      <div className="turn-banner" role="status" data-testid="online-turn">
        {live && s.result === null && s.myPlayer !== null ? (
          <PieceTile mark={s.turn === 1 ? 'X' : 'O'} className={`turn-banner__mark${s.turn !== s.myPlayer ? ' turn-banner__mark--thinking' : ''}`} />
        ) : null}
        <span>{turnText(t, s, opponent)}</span>
      </div>

      {lost ? (
        <div className="online-banner online-banner--warn online-lost" role="alert" data-testid="banner-lost">
          {t('online.lost')}
          <button type="button" className="secondary-btn" data-testid="online-reconnect" onClick={props.onReconnect}>{t('common.retry')}</button>
        </div>
      ) : null}
      {live && s.result === null && (s.connection === 'reconnecting' || s.connection === 'connecting') ? (
        <div className="online-banner online-banner--warn" role="alert" data-testid="banner-reconnecting">{t('online.reconnecting')}</div>
      ) : null}
      {graceLeft !== null ? (
        <div className="online-banner" data-testid="banner-opponent-left">{t('online.opponentLeft', { seconds: graceLeft })}</div>
      ) : null}
      </div>

      <main ref={screen} tabIndex={-1} data-screen aria-label={t('skins.board')} className={`board-stage${props.shaking ? ' board-stage--shake' : ''}`} data-notebook={useSheet()}>
        <Sheet><Board state={s.state} inputMode={props.inputMode} disabled={!canPlay} lastMove={s.lastMove} onPlay={props.onPlay} onSelect={props.onSelect} onInvalidMove={props.onInvalidMove} /></Sheet>
      </main>

      <PlayerClock testId="clock-me" side="me" face="me" player={me} name={t('common.you')} rank={props.rank} ms={ms(me)} active={active === me} />

      <nav className="game-actions">
        <button type="button" className="icon-btn" data-testid="resign-btn" disabled={!live || s.result !== null || lost} onClick={() => setConfirming(true)}>
          {t('online.resign')}
        </button>
      </nav>
      {confirming ? (
        <Dialog labelledBy="resign-title" testId="resign-confirm" onClose={() => setConfirming(false)}>
          <div className="modal-card">
            <h2 id="resign-title" className="modal-card__title">{t('online.resign')}</h2>
            <p>{t('online.resignConfirm')}</p>
            <div className="modal-card__actions">
              <button type="button" className="secondary-btn" data-testid="resign-no" autoFocus onClick={() => setConfirming(false)}>{t('online.resignNo')}</button>
              <button type="button" className="primary-btn primary-btn--danger" data-testid="resign-yes" onClick={resign}>{t('online.resignYes')}</button>
            </div>
          </div>
        </Dialog>
      ) : null}
    </section>
  );
}
