/**
 * Modal de fim de partida (SPEC-005 R5.5): resumo claro e revanche em 1 clique.
 */

import { bitCount } from '@ttt/shared/domain';
import type { GameSnapshot, LocalStats } from '@ttt/shared/contracts';
import { COPY } from '../copy/pt-br';
import { Icon } from '../ui/icons';

export interface ResultModalProps {
  readonly snapshot: GameSnapshot;
  readonly stats: LocalStats;
  readonly onRematch: () => void;
  readonly onMenu: () => void;
  readonly onInspect: () => void;
  /** SPEC-009: abre o replay da partida. */
  readonly onReplay: () => void;
}

export function ResultModal({ snapshot, stats, onRematch, onMenu, onInspect, onReplay }: ResultModalProps) {
  const { state, mode, humanPlayer } = snapshot;
  const xBoards = bitCount(state.macroX);
  const oBoards = bitCount(state.macroO);

  const title =
    state.status === 'draw'
      ? 'Empate!'
      : mode === 'vs-ai'
        ? state.winner === humanPlayer
          ? 'Você venceu!'
          : 'A IA venceu'
        : state.winner === 1
          ? 'X venceu!'
          : 'O venceu!';

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-title" data-testid="result-modal">
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="result-title" className="modal-card__title">{title}</h2>
          <button type="button" className="icon-btn" data-testid="result-inspect" onClick={onInspect}>
            Ver tabuleiro
          </button>
        </div>

        <div className="result-summary">
          <div className="result-stat">
            <span className="result-stat__val">{xBoards} – {oBoards}</span>
            <span className="result-stat__lbl">Quadrantes</span>
          </div>
          <div className="result-stat">
            <span className="result-stat__val">{state.moveCount}</span>
            <span className="result-stat__lbl">Jogadas</span>
          </div>
          <div className="result-stat">
            <span className="result-stat__val">{stats.currentStreak}</span>
            <span className="result-stat__lbl">Sequência</span>
          </div>
        </div>

        <button type="button" className="secondary-btn result-replay" data-testid="result-replay" onClick={onReplay}>
          <Icon id="replay" />
          {COPY.replay.open}
        </button>

        <div className="modal-card__actions">
          <button type="button" className="secondary-btn" data-testid="result-menu" onClick={onMenu}>
            Menu
          </button>
          <button type="button" className="primary-btn" data-testid="result-rematch" onClick={onRematch}>
            Revanche
          </button>
        </div>
      </div>
    </div>
  );
}
