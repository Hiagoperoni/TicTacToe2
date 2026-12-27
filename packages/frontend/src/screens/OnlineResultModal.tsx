/**
 * Resultado da partida online (SPEC-008 R8.6): vitória/derrota/empate com o motivo
 * em texto (nada de "você perdeu" mudo) e "Jogar de novo" em 1 toque.
 */

import type { OnlineResult } from '@ttt/shared/contracts';
import { bitCount, type GameState, type Player } from '@ttt/shared/domain';
import { endingOf } from '@ttt/shared/notation';
import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';
import { Icon } from '../ui/icons';
import { tiebreakKey } from './tiebreak';

export interface OnlineResultModalProps {
  readonly result: OnlineResult;
  readonly myPlayer: Player;
  readonly state: GameState;
  /** Quem convidou recomeça por outro link: o botão diz isso. */
  readonly hosting?: boolean;
  readonly onAgain: () => void;
  readonly onMenu: () => void;
  readonly onInspect: () => void;
  /** SPEC-009: abre o replay; ausente/indisponível desabilita o botão com o motivo. */
  readonly onReplay?: () => void;
  readonly replayUnavailable?: string;
}

export type OnlineOutcome = 'win' | 'loss' | 'draw';

const TITLE = { win: 'result.youWon', loss: 'result.youLost', draw: 'turn.draw' } as const;

export function outcomeOf(result: OnlineResult, me: Player): OnlineOutcome {
  if (result.winner === null) return 'draw';
  return result.winner === me ? 'win' : 'loss';
}

export function OnlineResultModal({ result, myPlayer, state, hosting = false, onAgain, onMenu, onInspect, onReplay, replayUnavailable }: OnlineResultModalProps) {
  const t = useT();
  const outcome = outcomeOf(result, myPlayer);
  const reason = result.reason === 'WIN' && endingOf(state)?.termination === 'deadlock' ? t(tiebreakKey(state)) : outcome === 'draw' ? t('online.drawReason') : t(`online.${outcome}.${result.reason}`);
  const mine = bitCount(myPlayer === 1 ? state.macroX : state.macroO);
  const theirs = bitCount(myPlayer === 1 ? state.macroO : state.macroX);
  return (
    <Dialog labelledBy="online-result-title" testId="online-result" onClose={onInspect} outcome={outcome}>
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="online-result-title" className="modal-card__title">{t(TITLE[outcome])}</h2>
          <button type="button" className="icon-btn" data-testid="online-result-inspect" onClick={onInspect}>
            {t('result.inspect')}
          </button>
        </div>
        <p className="online-result__reason" data-testid="online-result-reason">{reason}</p>
        <div className="result-summary">
          <div className="result-stat">
            <span className="result-stat__val">{mine} – {theirs}</span>
            <span className="result-stat__lbl">{t('result.quadrants')}</span>
          </div>
          <div className="result-stat">
            <span className="result-stat__val">{state.moveCount}</span>
            <span className="result-stat__lbl">{t('result.moves')}</span>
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
          {t('replay.open')}
        </button>
        {onReplay === undefined && replayUnavailable !== undefined ? (
          <p className="result-replay__why" data-testid="online-result-replay-why">{replayUnavailable}</p>
        ) : null}
        <div className="modal-card__actions">
          <button type="button" className="secondary-btn" data-testid="online-result-menu" onClick={onMenu}>
            {t('common.menu')}
          </button>
          <button type="button" className="primary-btn" data-testid="online-result-again" onClick={onAgain}>
            {t(hosting ? 'online.invite' : 'common.playAgain')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
