/**
 * Resultado da partida online (SPEC-008 R8.6): vitória/derrota/empate com o motivo
 * em texto (nada de "você perdeu" mudo) e "Jogar de novo" em 1 toque.
 */

import type { OnlineResult } from '@ttt/shared/contracts';
import { bitCount, type GameState, type Player } from '@ttt/shared/domain';
import { COPY } from '../copy/pt-br';
import { Icon } from '../ui/icons';

export interface OnlineResultModalProps {
  readonly result: OnlineResult;
  readonly myPlayer: Player;
  readonly state: GameState;
  readonly onAgain: () => void;
  readonly onMenu: () => void;
  readonly onInspect: () => void;
  /** SPEC-009: abre o replay; ausente/indisponível desabilita o botão com o motivo. */
  readonly onReplay?: () => void;
  readonly replayUnavailable?: string;
}

export type OnlineOutcome = 'win' | 'loss' | 'draw';

export function outcomeOf(result: OnlineResult, me: Player): OnlineOutcome {
  if (result.winner === null) return 'draw';
  return result.winner === me ? 'win' : 'loss';
}

export function OnlineResultModal({ result, myPlayer, state, onAgain, onMenu, onInspect, onReplay, replayUnavailable }: OnlineResultModalProps) {
  const outcome = outcomeOf(result, myPlayer);
  const reason = outcome === 'draw' ? COPY.online.reason.draw : COPY.online.reason[result.reason](outcome === 'win');
  const mine = bitCount(myPlayer === 1 ? state.macroX : state.macroO);
  const theirs = bitCount(myPlayer === 1 ? state.macroO : state.macroX);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="online-result-title" data-testid="online-result" data-outcome={outcome}>
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="online-result-title" className="modal-card__title">{COPY.online.result[outcome]}</h2>
          <button type="button" className="icon-btn" data-testid="online-result-inspect" onClick={onInspect}>
            {COPY.online.result.inspect}
          </button>
        </div>
        <p className="online-result__reason" data-testid="online-result-reason">{reason}</p>
        <div className="result-summary">
          <div className="result-stat">
            <span className="result-stat__val">{mine} – {theirs}</span>
            <span className="result-stat__lbl">{COPY.online.result.quadrants}</span>
          </div>
          <div className="result-stat">
            <span className="result-stat__val">{state.moveCount}</span>
            <span className="result-stat__lbl">{COPY.online.result.moves}</span>
          </div>
        </div>
        <button
          type="button"
          className="secondary-btn result-replay"
          data-testid="online-result-replay"
          disabled={onReplay === undefined}
          title={replayUnavailable}
          onClick={onReplay}
        >
          <Icon id="replay" />
          {COPY.replay.open}
        </button>
        {onReplay === undefined && replayUnavailable !== undefined ? (
          <p className="result-replay__why" data-testid="online-result-replay-why">{replayUnavailable}</p>
        ) : null}
        <div className="modal-card__actions">
          <button type="button" className="secondary-btn" data-testid="online-result-menu" onClick={onMenu}>
            {COPY.online.result.menu}
          </button>
          <button type="button" className="primary-btn" data-testid="online-result-again" onClick={onAgain}>
            {COPY.online.result.again}
          </button>
        </div>
      </div>
    </div>
  );
}
