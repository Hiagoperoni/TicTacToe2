/**
 * Tela de replay (SPEC-009 R9.4–R9.6): tabuleiro somente leitura no quadro atual,
 * controles (início · voltar · play · avançar · fim + trilho), lista de lances em
 * DAN, teclado (←/→/Home/End/espaço) e compartilhar link/PGN.
 */

import { useEffect, useMemo, useState } from 'react';
import type { MatchRecord } from '@ttt/shared/contracts';
import { boardName, buildReplay, toPgn, type ReplayFrame } from '@ttt/shared/notation';
import { COPY } from '../copy/pt-br';
import { replayUrl, type ShareEnv, type ShareOutcome } from '../replay/share-replay';
import { useReplayCursor, type CursorAction, type TimerPort } from '../replay/use-replay';
import { Board } from '../ui/board';
import { Icon, type IconId } from '../ui/icons';
import { MoveList } from '../ui/move-list';

const R = COPY.replay;

export interface ReplayScreenProps {
  readonly record: MatchRecord;
  readonly shareEnv: ShareEnv;
  readonly onShare: (record: MatchRecord) => Promise<ShareOutcome>;
  readonly onCopyPgn: (record: MatchRecord) => Promise<ShareOutcome>;
  readonly onBack: () => void;
  readonly timers?: TimerPort;
}

const KEYS: Record<string, CursorAction['type']> = { ArrowLeft: 'prev', ArrowRight: 'next', Home: 'first', End: 'last', ' ': 'toggle' };
const markOf = (p: 1 | 2) => (p === 1 ? 'X' : 'O');
const noop = () => undefined;

export function ReplayScreen({ record, shareEnv, onShare, onCopyPgn, onBack, timers }: ReplayScreenProps) {
  const replay = useMemo(() => buildReplay(record), [record]);
  const frames = replay.ok ? replay.value.frames : [];
  const cursor = useReplayCursor(frames.length, timers);
  const [notice, setNotice] = useState<string | null>(null);
  /** Sem área de transferência: o texto aparece selecionado para copiar à mão. */
  const [manual, setManual] = useState<string | null>(null);
  const { dispatch } = cursor;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const type = KEYS[e.key];
      if (type === undefined || (e.target instanceof HTMLElement && e.target.closest('input, textarea'))) return;
      e.preventDefault();
      dispatch({ type } as CursorAction);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  if (!replay.ok) {
    return (
      <section className="replay" data-testid="replay-screen">
        <p className="replay__error" role="alert">{R.broken}</p>
        <button type="button" className="secondary-btn" onClick={onBack}>{R.back}</button>
      </section>
    );
  }

  // `replay.ok` garante ao menos o quadro 0.
  const frame = (frames[cursor.index] ?? frames[0]) as ReplayFrame;
  const total = frames.length - 1;
  const { ending } = replay.value;
  const winnerLabel = ending?.winner === 1 ? record.meta.x : ending?.winner === 2 ? record.meta.o : null;
  const resultText = ending === null ? R.unfinished : R.result(winnerLabel, R.ending[ending.termination]);
  const url = replayUrl(record, shareEnv.href);
  const report = (outcome: ShareOutcome, text: string) => {
    setNotice(outcome === 'shared' ? R.shared : outcome === 'copied' ? R.copied : R.failed);
    setManual(outcome === 'failed' ? text : null);
  };
  const control = (type: CursorAction['type'], icon: IconId, label: string, disabled = false) => (
    <button type="button" className="icon-btn icon-btn--square" aria-label={label} title={label} data-testid={`replay-${type}`} disabled={disabled} onClick={() => dispatch({ type } as CursorAction)}>
      <Icon id={icon} />
    </button>
  );

  return (
    <section className="replay" data-testid="replay-screen" aria-label={R.title}>
      <header className="replay__hud">
        <button type="button" className="icon-btn icon-btn--square" aria-label={R.back} data-testid="replay-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <div className="replay__title">
          <h2>{R.title}</h2>
          <p data-testid="replay-players">
            <span className="replay__x">{record.meta.x}</span> × <span className="replay__o">{record.meta.o}</span> · <span data-testid="replay-result">{resultText}</span>
          </p>
        </div>
      </header>

      <div className="replay__status" role="status" data-testid="replay-status">
        <strong>{total === 0 ? R.start : R.step(cursor.index, total)}</strong>
        <span>
          {frame.move !== null && frame.player !== null && frame.dan !== null
            ? `${R.played(markOf(frame.player), frame.dan)}${frame.capturedBoard !== null ? ` ${R.captured(boardName(frame.capturedBoard))}` : ''}`
            : R.start}
        </span>
      </div>

      <main className="board-stage replay__board">
        <Board state={frame.state} disabled lastMove={frame.move} onPlay={noop} hintMode={cursor.index === total && ending !== null ? 'none' : 'replay'} />
      </main>

      <div className="replay__controls">
        {control('first', 'first', R.controls.first, cursor.index === 0)}
        {control('prev', 'prev', R.controls.prev, cursor.index === 0)}
        {control('toggle', cursor.playing ? 'pause' : 'play', cursor.playing ? R.controls.pause : R.controls.play, total === 0)}
        {control('next', 'next', R.controls.next, cursor.index === total)}
        {control('last', 'last', R.controls.last, cursor.index === total)}
        <input
          className="replay__slider"
          type="range"
          min={0}
          max={total}
          value={cursor.index}
          aria-label={R.controls.slider}
          data-testid="replay-slider"
          onChange={(e) => dispatch({ type: 'jump', index: Number(e.target.value) })}
        />
      </div>

      <MoveList frames={frames} current={cursor.index} onJump={(index) => dispatch({ type: 'jump', index })} label={R.moves} capturedLabel={R.capturedMark} />

      <div className="replay__actions">
        {url !== null ? (
          <button type="button" className="primary-btn" data-testid="replay-share" onClick={() => void onShare(record).then((o) => report(o, url))}>
            <Icon id="share" />
            {shareEnv.share !== undefined ? R.shareLink : R.copyLink}
          </button>
        ) : null}
        <button type="button" className="secondary-btn" data-testid="replay-pgn" onClick={() => void onCopyPgn(record).then((o) => report(o, toPgn(record)))}>
          <Icon id="copy" />
          {R.copyPgn}
        </button>
      </div>
      {notice !== null ? (
        <p className="replay__notice" role="status" data-testid="replay-notice">{notice}</p>
      ) : null}
      {manual !== null ? (
        <textarea
          className="replay__manual"
          readOnly
          value={manual}
          aria-label={R.manual}
          data-testid="replay-manual"
          ref={(el) => el?.select()}
          onFocus={(e) => e.currentTarget.select()}
        />
      ) : null}
    </section>
  );
}
