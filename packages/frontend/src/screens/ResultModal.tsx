/**
 * Modal de fim de partida (SPEC-005 R5.5): resumo claro e revanche em 1 clique.
 */

import { bitCount } from '@ttt/shared/domain';
import { endingOf } from '@ttt/shared/notation';
import type { GameSnapshot, LocalStats } from '@ttt/shared/contracts';
import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';
import { ENEMY_SPRITES } from '../characters/enemies';
import { RIVAL_OF } from '../home/rivals';
import { Talk } from '../story/Talk';
import { Icon } from '../ui/icons';
import { tiebreakKey } from './tiebreak';

export interface ResultModalProps {
  readonly snapshot: Pick<GameSnapshot, 'state' | 'mode' | 'humanPlayer' | 'difficulty'>;
  readonly stats: LocalStats;
  /** Cartas de poder que ficaram na mão. */
  readonly unused?: number;
  readonly onRematch: () => void;
  readonly onMenu: () => void;
  readonly onInspect: () => void;
  /** SPEC-009: abre o replay da partida. */
  readonly onReplay: () => void;
}

export function ResultModal({ snapshot, stats, unused = 0, onRematch, onMenu, onInspect, onReplay }: ResultModalProps) {
  const t = useT();
  const { state, mode, humanPlayer } = snapshot;
  const rival = RIVAL_OF[snapshot.difficulty];
  const name = t(`enemy.${rival}.name`);
  const xBoards = bitCount(state.macroX);
  const oBoards = bitCount(state.macroO);

  const reason = endingOf(state)?.termination === 'deadlock' ? t(tiebreakKey(state)) : state.winner === null ? t('online.drawReason') : mode === 'vs-ai' && state.winner === humanPlayer ? t('online.win.WIN') : mode === 'vs-ai' ? t('result.line', { who: name }) : t('result.line', { who: state.winner === 1 ? 'X' : 'O' });
  // Contra a IA, você vem primeiro: "1 – 5" numa vitória não se entende.
  const [mine, theirs] = mode === 'vs-ai' && humanPlayer === 2 ? [oBoards, xBoards] : [xBoards, oBoards];

  const title =
    state.status === 'draw'
      ? t('result.draw')
      : mode === 'vs-ai'
        ? state.winner === humanPlayer
          ? t('result.youWon')
          : t('result.rivalWon', { winner: name })
        : t('result.won', { mark: state.winner === 1 ? 'X' : 'O' });

  return (
    <Dialog labelledBy="result-title" testId="result-modal" onClose={onInspect}>
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="result-title" className="modal-card__title">{title}</h2>
          <button type="button" className="icon-btn" data-testid="result-inspect" onClick={onInspect}>
            {t('result.inspect')}
          </button>
        </div>

        <p className="online-result__reason" data-testid="result-reason">{reason}</p>
        {unused === 0 ? null : <p className="online-result__reason" data-testid="result-unused">{t('result.unused', { n: unused })}</p>}
        {mode !== 'vs-ai' || state.winner === null ? null : <Talk lines={[{ who: 'foe', text: t(`talk.${rival}.${state.winner === humanPlayer ? 'fall' : 'win'}`) }]} sprite={ENEMY_SPRITES[rival]} pose={state.winner === humanPlayer ? 'hit' : 'idle'} />}
        <div className="result-summary">
          <div className="result-stat">
            <span className="result-stat__val">{mine} – {theirs}</span>
            <span className="result-stat__lbl">{t('result.quadrants')}<br />{mode === 'vs-ai' ? `${t('common.you')} – ${name}` : 'X – O'}</span>
          </div>
          <div className="result-stat">
            <span className="result-stat__val">{state.moveCount}</span>
            <span className="result-stat__lbl">{t('result.moves')}</span>
          </div>
          {mode !== 'vs-ai' ? null : (
            <div className="result-stat">
              <span className="result-stat__val">{stats.currentStreak}</span>
              <span className="result-stat__lbl">{t('result.streak')}</span>
            </div>
          )}
        </div>

        <button type="button" className="secondary-btn result-replay" data-testid="result-replay" onClick={onReplay}>
          <Icon id="replay" />
          {t('replay.open')}
        </button>

        <div className="modal-card__actions">
          <button type="button" className="secondary-btn" data-testid="result-menu" onClick={onMenu}>
            {t('common.menu')}
          </button>
          <button type="button" className="primary-btn" data-testid="result-rematch" onClick={onRematch}>
            {t('result.rematch')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
