/**
 * O que a partida mudou (SPEC-034 §5): os pontos contam, a barra anda e, ao mudar de elo, o
 * adesivo antigo sai e o novo cola. Com movimento reduzido, tudo já aparece no fim.
 */

import { useEffect, useState } from 'react';
import type { RankedChange } from '@ttt/shared/contracts';
import { RANKED_CONFIG, gamesOf, placementLeft, shownPoints } from '@ttt/shared/ranked';
import { announce } from '../a11y/announcer';
import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';
import { motionReduced } from '../platform/motion';
import { RankBadge, rankName } from './RankBadge';
import { Signed, progressOf } from './RankedScreen';

export const RANK_MS = { count: 900, swap: 450, settle: 700 } as const;
type Phase = 'count' | 'swap' | 'done';

const MOVED = new Set(['placed', 'tier-up', 'division-up', 'division-down', 'tier-down']);

export interface RankChangeProps {
  readonly change: RankedChange;
  readonly onClose: () => void;
  /** Toca quando o adesivo novo cola. */
  readonly onMoved?: (up: boolean) => void;
}

/** Número que anda de `from` a `to` em `ms`. */
function useCount(from: number, to: number, ms: number, on: boolean): number {
  const [value, setValue] = useState(on ? from : to);
  useEffect(() => {
    if (!on) return setValue(to);
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setValue(Math.round(from + (to - from) * p));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, ms, on]);
  return value;
}

export function RankChange({ change, onClose, onMoved }: RankChangeProps) {
  const t = useT();
  const { before, after, delta, move, outcome, capped } = change;
  const moved = MOVED.has(move);
  const up = move === 'placed' || move === 'tier-up' || move === 'division-up';
  const [phase, setPhase] = useState<Phase>(() => (motionReduced() ? 'done' : 'count'));
  const points = useCount(shownPoints(before), shownPoints(after), RANK_MS.count, phase === 'count');

  const shown = phase === 'done' ? after : before;
  const rank = rankName(t, after.rank);
  const title = { placing: t(`ranked.outcome.${outcome}`), placed: t('ranked.move.placed'), 'tier-up': t('ranked.move.tierUp'), 'division-up': t('ranked.move.divisionUp'), stay: t(`ranked.outcome.${outcome}`), shielded: t('ranked.move.shielded'), 'division-down': t('ranked.move.divisionDown'), 'tier-down': t('ranked.move.tierDown') }[move];
  const left = placementLeft(after);
  const detail = move === 'placing' ? t('ranked.placement', { n: gamesOf(after), total: RANKED_CONFIG.placement }) : move === 'shielded' ? t('ranked.shieldHeld', { rank, n: after.shield }) : move === 'tier-up' ? t('ranked.shield', { n: after.shield }) : capped ? t('ranked.how.bot', { rank: t(`ranked.tier.${RANKED_CONFIG.botTop}`) }) : null;

  useEffect(() => {
    if (phase === 'done') {
      announce(`${title}: ${rank}`, ...(left > 0 ? [] : [t('ranked.points', { n: shownPoints(after) })]), ...(detail === null ? [] : [detail]));
      if (moved) onMoved?.(up);
      return undefined;
    }
    const timer = setTimeout(() => setPhase(phase === 'count' && moved ? 'swap' : 'done'), phase === 'count' ? RANK_MS.count + 200 : RANK_MS.swap);
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <Dialog labelledBy="rank-change-title" testId="rank-change" className="rank-change" onClose={onClose} outcome={outcome}>
      <div className="modal-card" data-phase={phase} data-move={move} onClick={() => setPhase('done')}>
        <h2 id="rank-change-title" className="modal-card__title">{phase === 'done' ? title : t(`ranked.outcome.${outcome}`)}</h2>
        <div className="rank-change__stage">
          {phase === 'done' && moved && up ? <span className="rank-change__rays" aria-hidden="true" /> : null}
          <RankBadge key={phase === 'done' ? 'after' : 'before'} rank={shown.rank} size="large" decorative />
        </div>
        <p className="rank-change__name" data-testid="rank-change-name">{phase === 'done' ? rank : rankName(t, before.rank)}</p>
        {left > 0 ? null : (
          <p className="rank-change__points"><strong data-testid="rank-change-points">{t('ranked.points', { n: phase === 'count' ? points : shownPoints(after) })}</strong> <b data-up={delta >= 0} data-testid="rank-change-delta"><Signed n={delta} /></b></p>
        )}
        <div key={phase === 'count' ? 'before' : 'after'} className="ranked__bar" aria-hidden="true"><span style={{ width: `${phase === 'count' && move === 'placed' ? 100 : progressOf(phase === 'count' ? { ...before, points } : after)}%` }} /></div>
        {detail === null ? null : <p data-testid="rank-change-detail" style={{ visibility: phase === 'done' ? undefined : 'hidden' }}>{detail}</p>}
        <button type="button" className="primary-btn" data-testid="rank-change-close" onClick={(e) => (e.stopPropagation(), onClose())}>{t('ranked.continue')}</button>
      </div>
    </Dialog>
  );
}
