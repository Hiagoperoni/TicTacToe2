/**
 * Espera do modo online (SPEC-008 §4.3): procurando oponente (com o prazo do Bot à
 * vista), convite com link para compartilhar, ou falha com saída clara (C2 · R8.9).
 */

import { useRef, useState } from 'react';
import { useT } from '../i18n/use-i18n';
import { useScreenFocus } from '../a11y/focus';
import { useEscape } from '../a11y/use-escape';
import { timeControlLabel } from '../online/time-control-label';
import type { OnlineFlowState } from '../session/online-flow';
import { AtticScene } from '../pixel/AtticScene';
import { PageLight } from '../pixel/PageLight';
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
  /** `false`: o navegador não deixou copiar. */
  readonly onCopy: (link: string) => Promise<boolean>;
}

const seconds = (ms: number) => Math.max(0, Math.ceil(ms / 1_000));

function Searching({ state, now }: { readonly state: Extract<WaitingState, { phase: 'searching' }>; readonly now: number }) {
  const t = useT();
  const left = state.fallbackAt === null ? null : seconds(state.fallbackAt - now);
  return (
    <>
      <div className="online-wait__pulse" aria-hidden="true" />
      <h1 className="online-wait__title"><span role="status">{t('online.searching')}</span></h1>
      <p className="online-wait__meta" data-testid="queue-elapsed">
        {timeControlLabel(t, state.timeControl)} · {t('online.inQueue', { seconds: seconds(now - state.startedAt) })}
      </p>
      {left !== null ? (
        <p className="online-wait__hint" data-testid="bot-countdown">
          {left > 0 ? t('online.botIn', { seconds: left }) : t('online.botSoon')}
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
  const t = useT();
  const [copied, setCopied] = useState<boolean | null>(null);
  const url = useRef<HTMLSpanElement>(null);
  const { link, timeControl } = props.state;
  const share = async () => {
    if (await props.onShare(link)) return;
    const done = await props.onCopy(link);
    setCopied(done);
    if (!done && url.current !== null) window.getSelection()?.selectAllChildren(url.current);
  };
  return (
    <>
      <h1 className="online-wait__title"><span role="status">{t('online.inviteTitle')}</span></h1>
      <p className="online-wait__hint">{t('online.inviteHint')}</p>
      <div className="invite-link" data-testid="invite-link">
        <span ref={url} className="invite-link__url">{link}</span>
      </div>
      <button type="button" className="primary-btn" data-testid="invite-share" onClick={() => void share()}>
        {copied === true ? t('online.copied') : t('online.share')}
      </button>
      {copied === false ? <p className="online-wait__hint" role="alert" data-testid="invite-failed">{t('online.copyFailed')}</p> : null}
      <p className="online-wait__meta">
        <span className="online-wait__dot" aria-hidden="true" /> {t('online.waitingFriend')} · {timeControlLabel(t, timeControl)}
      </p>
    </>
  );
}

export function OnlineLobbyScreen({ state, now, onCancel, onRetry, onPlayAi, onShare, onCopy }: OnlineLobbyScreenProps) {
  const t = useT();
  const screen = useScreenFocus<HTMLElement>();
  useEscape(screen, onCancel);
  return (
    <main ref={screen} tabIndex={-1} data-screen aria-label={t('online.mode')} className="online-wait px-ui" data-testid="online-lobby" data-phase={state.phase}>
      <AtticScene />
      <header className="online-wait__hud">
        <button type="button" className="icon-btn icon-btn--square" data-testid="online-back" aria-label={t('common.back')} onClick={onCancel}>
          <Icon id="menu" />
        </button>
      </header>

      <div className="notebook">
        <PageLight scene="attic" />
        <div className="notebook__page online-wait__card">
        <span className="online-wait__mode">{t('online.mode')}</span>
        {state.phase === 'searching' ? <Searching state={state} now={now} /> : null}
        {state.phase === 'inviting' ? <Inviting state={state} onShare={onShare} onCopy={onCopy} /> : null}
        {state.phase === 'failed' ? (
          <>
            <h1 className="online-wait__title" data-testid="online-failed"><span role="alert">{t(`online.failed.${state.reason}`)}</span></h1>
            {/* Link quebrado não se conserta tentando de novo. */}
            {state.reason === 'BAD_INVITE' ? null : (
              <button type="button" className="primary-btn" data-testid="online-retry" onClick={onRetry}>
                {t('common.retry')}
              </button>
            )}
            <button type="button" className="secondary-btn" data-testid="online-play-ai" onClick={onPlayAi}>
              {t('online.playAi')}
            </button>
          </>
        ) : (
          <button type="button" className="secondary-btn" data-testid="online-cancel" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        )}
        </div>
      </div>
    </main>
  );
}
