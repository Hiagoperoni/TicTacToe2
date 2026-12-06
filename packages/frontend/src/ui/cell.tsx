/**
 * Célula individual do sub-tabuleiro (SPEC-005 A3).
 */

import { microStatus, type GameState, type MicroStatus } from '@ttt/shared/domain';
import { Mark, type MarkId } from './marks';

export interface CellProps {
  readonly board: number;
  readonly cell: number;
  readonly state: GameState;
  readonly selected: boolean;
  readonly isLastMove: boolean;
  readonly finalized: boolean;
  /** Jogada legal nesta célula agora (SPEC-007 R7.9). */
  readonly playable?: boolean;
  readonly disabled: boolean;
  readonly onPress: (move: { readonly board: number; readonly cell: number }) => void;
  readonly onHover?: (move: { readonly board: number; readonly cell: number } | null) => void;
}

function glyphAt(state: GameState, board: number, cell: number): MarkId | null {
  const bit = 1 << cell;
  if ((state.x[board] & bit) !== 0) return 'X';
  if ((state.o[board] & bit) !== 0) return 'O';
  return null;
}

export function Cell({
  board,
  cell,
  state,
  selected,
  isLastMove,
  finalized,
  playable = true,
  disabled,
  onPress,
  onHover,
}: CellProps) {
  const status: MicroStatus = microStatus(state, board);
  const glyph = glyphAt(state, board, cell);
  const playerMark: MarkId = state.player === 1 ? 'X' : 'O';

  const className = [
    'ttt-cell',
    selected ? 'ttt-cell--selected' : '',
    isLastMove ? 'ttt-cell--last' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const label =
    `Quadrante ${board + 1}, célula ${cell + 1}` +
    (glyph !== null ? `, marca ${glyph}` : '') +
    (finalized ? ', quadrante finalizado' : selected ? ', pré-selecionada' : '');

  return (
    <button
      type="button"
      className={className}
      data-board={board}
      data-cell={cell}
      data-status={status}
      data-selected={selected ? 'true' : 'false'}
      data-last-move={isLastMove ? 'true' : 'false'}
      data-playable={playable ? 'true' : 'false'}
      aria-disabled={!playable && !(disabled || finalized) ? 'true' : undefined}
      disabled={disabled || finalized}
      aria-label={label}
      onClick={() => onPress({ board, cell })}
      onMouseEnter={onHover === undefined ? undefined : () => onHover({ board, cell })}
      onMouseLeave={onHover === undefined ? undefined : () => onHover(null)}
      onFocus={onHover === undefined ? undefined : () => onHover({ board, cell })}
      onBlur={onHover === undefined ? undefined : () => onHover(null)}
      style={finalized ? { pointerEvents: 'none' } : undefined}
    >
      {glyph !== null ? (
        <span className={`ttt-cell__glyph ttt-cell__glyph--${glyph.toLowerCase()} ttt-cell__glyph--played`}>
          <Mark id={glyph} seed={board * 9 + cell} />
        </span>
      ) : selected ? (
        <span className={`ttt-cell__glyph ttt-cell__glyph--${playerMark.toLowerCase()} ttt-cell__glyph--ghost`}>
          <Mark id={playerMark} seed={board * 9 + cell} />
        </span>
      ) : (
        <span className="ttt-cell__glyph" aria-hidden="true" />
      )}
    </button>
  );
}
