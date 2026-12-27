/**
 * Modal de fim de partida (SPEC-005 R5.5): resumo claro e revanche em 1 clique.
 */

import { bitCount } from '@ttt/shared/domain';
import type { GameSnapshot, LocalStats } from '@ttt/shared/contracts';
import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';
import { Icon } from '../ui/icons';

export interface ResultModalProps {
  readonly snapshot: Pick<GameSnapshot, 'state' | 'mode' | 'humanPlayer'>;
  readonly stats: LocalStats;
  readonly onRematch: () => void;
  readonly onMenu: () => void;
  readonly onInspect: () => void;
  /** SPEC-009: abre o replay da partida. */
  readonly onReplay: () => void;
}

export function ResultModal({ snapshot, stats, onRematch, onMenu, onInspect, onReplay }: ResultModalProps) {
  const t = useT();
  const { state, mode, humanPlayer } = snapshot;
  const xBoards = bitCount(state.macroX);
  const oBoards = bitCount(state.macroO);

  const title =
    state.status === 'draw'
      ? t('result.draw')
      : mode === 'vs-ai'
        ? state.winner === humanPlayer
          ? t('result.youWon')
          : t('turn.aiWon')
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

        <div className="result-summary">
          <div className="result-stat">
            <span className="result-stat__val">{xBoards} – {oBoards}</span>
            <span className="result-stat__lbl">{t('result.quadrants')}</span>
          </div>
          <div className="result-stat">
            <span className="result-stat__val">{state.moveCount}</span>
            <span className="result-stat__lbl">{t('result.moves')}</span>
          </div>
          <div className="result-stat">
            <span className="result-stat__val">{stats.currentStreak}</span>
            <span className="result-stat__lbl">{t('result.streak')}</span>
          </div>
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
