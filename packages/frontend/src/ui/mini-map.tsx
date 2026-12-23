/**
 * Mini-mapa macro 3×3 exibido durante o zoom mobile (SPEC-005 R5.3):
 * mantém leitura global do tabuleiro enquanto o jogador foca em um quadrante.
 */

import { microStatus, type GameState } from '@ttt/shared/domain';
import { useT } from '../i18n/use-i18n';
import { Mark } from './marks';

export interface MiniMapProps {
  readonly state: GameState;
  readonly focusBoard: number;
  readonly destinationBoard: number | null;
  readonly onExitFocus: () => void;
}

export function MiniMap({ state, focusBoard, destinationBoard, onExitFocus }: MiniMapProps) {
  const t = useT();
  return (
    <button
      type="button"
      className="ttt-minimap"
      data-testid="macro-minimap"
      aria-label={t('board.minimap')}
      onClick={onExitFocus}
    >
      {Array.from({ length: 9 }, (_, board) => {
        const status = microStatus(state, board);
        const cls = [
          'ttt-minimap__tile',
          board === focusBoard ? 'ttt-minimap__tile--focus' : '',
          destinationBoard === board && status === 'active' ? 'ttt-minimap__tile--dest' : '',
          status === 'wonX' ? 'ttt-minimap__tile--wonx' : '',
          status === 'wonO' ? 'ttt-minimap__tile--wono' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <span key={board} className={cls} aria-hidden="true">
            {status === 'wonX' || status === 'wonO' ? <Mark id={status === 'wonX' ? 'X' : 'O'} /> : status === 'tied' ? '·' : null}
          </span>
        );
      })}
    </button>
  );
}
