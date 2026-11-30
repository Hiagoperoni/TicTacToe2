/**
 * Espera do modo online (SPEC-008 §4.3): procurando oponente (com o prazo do Bot à
 * vista), convite com link para compartilhar, ou falha com saída clara (C2 · R8.9).
 */

import { useState } from 'react';
import { COPY, timeControlLabel } from '../copy/pt-br';
import type { OnlineFlowState } from '../session/online-flow';
import { Icon } from '../ui/icons';

type WaitingState = Extract<OnlineFlowState, { phase: 'searching' | 'inviting' | 'failed' }>;

export interface OnlineLobbyScreenProps {
  readonly state: WaitingState;
  readonly now: number;
  readonly onCancel: () => void;
  readonly onRetry: () => void;
  readonly onPlayAi: () => void;
  /** Compartilha o link (Web Share API); `false` = indisponível, a tela copia. */
  readonly onShare: (link: string) => Promise<boolean>;
  readonly onCopy: (link: string) => Promise<void>;
}

const seconds = (ms: number) => Math.max(0, Math.ceil(ms / 1_000));

function Searching({ state, now }: { readonly state: Extract<WaitingState, { phase: 'searching' }>; readonly now: number }) {
  const left = state.fallbackAt === null ? null : seconds(state.fallbackAt - now);
  return (
    <>
      <div className="online-wait__pulse" aria-hidden="true" />
      <h2 className="online-wait__title">{COPY.online.searching}</h2>
      <p className="online-wait__meta" data-testid="queue-elapsed">
        {timeControlLabel(state.timeControl)} · {COPY.online.inQueue(seconds(now - state.startedAt))}
      </p>
      {left !== null ? (
        <p className="online-wait__hint" data-testid="bot-countdown">
          {left > 0 ? COPY.online.botIn(left) : COPY.online.botSoon}
        </p>
      ) : null}
    </>
  );
}

function Inviting(props: {
  readonly state: Extract<WaitingState, { phase: 'inviting' }>;
  readonly onShare: OnlineLobbyScreenProps['onShare'];
  readonly onCopy: OnlineLobbyScreenProps['onCopy'];
}) {
  const [copied, setCopied] = useState(false);
  const { link, timeControl } = props.state;
  const share = async () => {
    if (await props.onShare(link)) return;
    await props.onCopy(link);
    setCopied(true);
  };
  return (
    <>
      <h2 className="online-wait__title">{COPY.online.inviteTitle}</h2>
      <p className="online-wait__hint">{COPY.online.inviteHint}</p>
      <div className="invite-link" data-testid="invite-link">
        <span className="invite-link__url">{link}</span>
      </div>
      <button type="button" className="primary-btn" data-testid="invite-share" onClick={() => void share()}>
        {copied ? COPY.online.copied : COPY.online.share}
      </button>
      <p className="online-wait__meta">
        <span className="online-wait__dot" aria-hidden="true" /> {COPY.online.waitingFriend} · {timeControlLabel(timeControl)}
      </p>
    </>
  );
}

export function OnlineLobbyScreen({ state, now, onCancel, onRetry, onPlayAi, onShare, onCopy }: OnlineLobbyScreenProps) {
  return (
    <section className="online-wait" data-testid="online-lobby" data-phase={state.phase}>
      <header className="game-hud">
        <button type="button" className="icon-btn icon-btn--square" data-testid="online-back" aria-label={COPY.online.back} onClick={onCancel}>
          <Icon id="menu" />
        </button>
        <span className="online-wait__mode">{COPY.online.mode}</span>
        <span className="icon-btn--square" aria-hidden="true" />
      </header>

      <div className="online-wait__card" role="status" aria-live="polite">
        {state.phase === 'searching' ? <Searching state={state} now={now} /> : null}
        {state.phase === 'inviting' ? <Inviting state={state} onShare={onShare} onCopy={onCopy} /> : null}
        {state.phase === 'failed' ? (
          <>
            <h2 className="online-wait__title" data-testid="online-failed">{COPY.online.failed[state.reason]}</h2>
            <button type="button" className="primary-btn" data-testid="online-retry" onClick={onRetry}>
              {COPY.online.retry}
            </button>
            <button type="button" className="secondary-btn" data-testid="online-play-ai" onClick={onPlayAi}>
              {COPY.online.playAi}
            </button>
          </>
        ) : null}
      </div>

      {state.phase !== 'failed' ? (
        <nav className="game-actions">
          <button type="button" className="secondary-btn" data-testid="online-cancel" onClick={onCancel}>
            {COPY.online.cancel}
          </button>
        </nav>
      ) : null}
    </section>
  );
}
