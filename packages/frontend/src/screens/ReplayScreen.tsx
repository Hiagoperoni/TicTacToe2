/**
 * Tela de replay (SPEC-009 R9.4–R9.6): tabuleiro somente leitura no quadro atual,
 * controles (início · voltar · play · avançar · fim + trilho), lista de lances em
 * DAN, teclado (←/→/Home/End/espaço) e compartilhar link/PGN.
 */

import { useEffect, useMemo, useState } from 'react';
import type { MatchRecord } from '@ttt/shared/contracts';
import { boardName, toPgn, type ReplayFrame } from '@ttt/shared/notation';
import { buildMatchReplay } from '@ttt/shared/versus';
import { useT } from '../i18n/use-i18n';
import { useScreenFocus } from '../a11y/focus';
import { useEscape } from '../a11y/use-escape';
import { hazardsOf } from '../battle/marks';
import { replayUrl, type ShareEnv, type ShareOutcome } from '../replay/share-replay';
import { useReplayCursor, type CursorAction, type TimerPort } from '../replay/use-replay';
import { AtticScene } from '../pixel/AtticScene';
import { Sheet, useSheet } from '../pixel/Sheet';
import { actionText } from '../versus/texts';
import { Board } from '../ui/board';
import { Icon, type IconId } from '../ui/icons';
import { MoveList } from '../ui/move-list';

export interface ReplayScreenProps {
  readonly record: MatchRecord;
  readonly shareEnv: ShareEnv;
  readonly onShare: (record: MatchRecord) => Promise<ShareOutcome>;
  readonly onCopyPgn: (record: MatchRecord) => Promise<ShareOutcome>;
  readonly fromStart?: boolean;
  readonly onBack: () => void;
  readonly timers?: TimerPort;
}

const KEYS: Record<string, CursorAction['type']> = { ArrowLeft: 'prev', ArrowRight: 'next', Home: 'first', End: 'last', ' ': 'toggle' };
const markOf = (p: 1 | 2) => (p === 1 ? 'X' : 'O');
const noop = () => undefined;

export function ReplayScreen({ record, shareEnv, onShare, onCopyPgn, onBack, fromStart = false, timers }: ReplayScreenProps) {
  const t = useT();
  const sheet = useSheet();
  const screen = useScreenFocus<HTMLElement>();
  useEscape(screen, onBack);
  const replay = useMemo(() => buildMatchReplay(record), [record]);
  const frames = replay.ok ? replay.value.frames : [];
  const cursor = useReplayCursor(frames.length, timers, undefined, fromStart);
  const [notice, setNotice] = useState<string | null>(null);
  /** Sem área de transferência: o texto aparece selecionado para copiar à mão. */
  const [manual, setManual] = useState<string | null>(null);
  const { dispatch } = cursor;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const type = KEYS[e.key];
      if (type === undefined || e.defaultPrevented || (e.key === ' ' && e.target instanceof HTMLButtonElement) || (e.target instanceof HTMLElement && e.target.closest('input, textarea'))) return;
      e.preventDefault();
      dispatch({ type } as CursorAction);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  if (!replay.ok) {
    return (
      <section className="desk desk--broken px-ui" data-testid="replay-screen">
        <AtticScene scene="desk" />
        <p className="replay__error plank" role="alert">{t('replay.broken')}</p>
        <button type="button" className="secondary-btn" onClick={onBack}>{t('common.back')}</button>
      </section>
    );
  }

  // `replay.ok` garante ao menos o quadro 0.
  const frame = (frames[cursor.index] ?? frames[0]) as ReplayFrame;
  const total = frames.length - 1;
  const { ending } = replay.value;
  // Com poderes, escolha e uso também são passos (SPEC-032 P1).
  const power = actionText(t, frame, frames[cursor.index - 1], record.versus?.seed ?? 0);
  const winnerLabel = ending?.winner === 1 ? record.meta.x : ending?.winner === 2 ? record.meta.o : null;
  const resultText = ending === null ? t('replay.unfinished') : winnerLabel === null ? t('replay.resultDraw', { how: t(`replay.ending.${ending.termination}`) }) : t('replay.resultWon', { winner: winnerLabel, how: t(`replay.ending.${ending.termination}`) });
  const url = replayUrl(record, shareEnv.href);
  const report = (outcome: ShareOutcome, text: string) => {
    setNotice(outcome === 'shared' ? t('replay.shared') : outcome === 'copied' ? t('replay.copied') : t('replay.failed'));
    setManual(outcome === 'failed' ? text : null);
  };
  const control = (type: CursorAction['type'], icon: IconId, label: string, disabled = false) => (
    <button type="button" className="icon-btn icon-btn--square" aria-label={label} title={label} data-testid={`replay-${type}`} disabled={disabled} onClick={() => dispatch({ type } as CursorAction)}>
      <Icon id={icon} />
    </button>
  );

  return (
    <section ref={screen} tabIndex={-1} data-screen className="desk desk--replay px-ui" data-testid="replay-screen" aria-label={t('replay.title')}>
      <AtticScene scene="desk" />
      <header className="replay__hud">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="replay-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <div className="replay__title plank">
          <h2>{t('replay.title')}</h2>
          <p data-testid="replay-players">
            <span className="replay__x">{record.meta.x}</span> × <span className="replay__o">{record.meta.o}</span> · <span data-testid="replay-result">{resultText}</span>
          </p>
        </div>
      </header>

      <div className="replay__status plank" role="status" data-testid="replay-status">
        <strong>{total === 0 ? t('replay.start') : record.versus !== undefined ? <bdi dir="ltr">{cursor.index} / {total}</bdi> : t('replay.step', { k: cursor.index, n: total })}</strong>
        <span>
          {frame.move !== null && frame.player !== null && frame.dan !== null
            ? frame.capturedBoard !== null
              ? t('replay.playedCaptured', { mark: markOf(frame.player), move: frame.dan, quadrant: boardName(frame.capturedBoard) })
              : t('replay.played', { mark: markOf(frame.player), move: frame.dan })
            : (power ?? t('replay.start'))}
        </span>
      </div>

      <div className="board-stage" data-notebook={sheet}>
        <Sheet><Board state={frame.state} hazards={hazardsOf({ seals: frame.seals ?? [], blank: null })} disabled lastMove={frame.move} onPlay={noop} hintMode={cursor.index === total && ending !== null ? 'none' : 'replay'} /></Sheet>
      </div>

      <div className="replay__controls plank" dir="ltr">
        {control('first', 'first', t('replay.first'), cursor.index === 0)}
        {control('prev', 'prev', t('replay.prev'), cursor.index === 0)}
        {control('toggle', cursor.playing ? 'pause' : 'play', cursor.playing ? t('replay.pause') : t('replay.play'), total === 0)}
        {control('next', 'next', t('replay.next'), cursor.index === total)}
        {control('last', 'last', t('replay.last'), cursor.index === total)}
        <input
          className="replay__slider"
          type="range"
          min={0}
          max={total}
          value={cursor.index}
          aria-label={t('replay.slider')}
          data-testid="replay-slider"
          onChange={(e) => dispatch({ type: 'jump', index: Number(e.target.value) })}
        />
      </div>

      <MoveList frames={frames} current={cursor.index} onJump={(index) => dispatch({ type: 'jump', index })} label={t('common.moves')} capturedLabel={t('replay.capturedMark')} />

      <div className="replay__actions">
        {url !== null ? (
          <button type="button" className="primary-btn" data-testid="replay-share" onClick={() => void onShare(record).then((o) => report(o, url))}>
            <Icon id="share" />
            {shareEnv.share !== undefined ? t('replay.share') : t('common.copyLink')}
          </button>
        ) : null}
        {record.versus !== undefined ? null : (
          <button type="button" className="secondary-btn" data-testid="replay-pgn" onClick={() => void onCopyPgn(record).then((o) => report(o, toPgn(record)))}>
            <Icon id="copy" />
            {t('replay.copyPgn')}
          </button>
        )}
      </div>
      {notice !== null ? (
        <p className="replay__notice" role="status" data-testid="replay-notice">{notice}</p>
      ) : null}
      {manual !== null ? (
        <textarea
          className="replay__manual"
          readOnly
          value={manual}
          aria-label={t('replay.manual')}
          data-testid="replay-manual"
          ref={(el) => el?.select()}
          onFocus={(e) => e.currentTarget.select()}
        />
      ) : null}
    </section>
  );
}
