/**
 * Célula individual do sub-tabuleiro (SPEC-005 A3).
 */

import { microStatus, type GameState, type MicroStatus } from '@ttt/shared/domain';
import { Mark, type MarkId } from './marks';
import { useT } from '../i18n/use-i18n';

export interface CellProps {
  readonly board: number;
  readonly cell: number;
  readonly state: GameState;
  readonly selected: boolean;
  readonly isLastMove: boolean;
  readonly finalized: boolean;
  /** Jogada legal nesta célula agora (SPEC-007 R7.9). */
  readonly playable?: boolean;
  /** O inimigo anunciou que vai comer esta peça (SPEC-019). */
  readonly marked?: boolean;
  /** As peças deste quadrante estão escondidas (SPEC-030): a casa não diz se está ocupada. */
  readonly covered?: boolean;
  readonly disabled: boolean;
  /** Única célula do tabuleiro no Tab; as setas andam pelas outras. */
  readonly tabbable?: boolean;
  readonly onPress: (move: { readonly board: number; readonly cell: number }) => void;
  readonly onHover?: (move: { readonly board: number; readonly cell: number } | null) => void;
}

function glyphAt(state: GameState, board: number, cell: number): MarkId | null {
  const bit = 1 << cell;
  if ((state.x[board] & bit) !== 0) return 'X';
  if ((state.o[board] & bit) !== 0) return 'O';
  return null;
}

/** Foco devolvido por código depois de um toque não deve abrir a prévia. */
function byKeyboard(el: HTMLElement): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true; // navegador sem `:focus-visible`
  }
}

export function Cell({
  board,
  cell,
  state,
  selected,
  isLastMove,
  finalized,
  playable = true,
  marked = false,
  covered = false,
  disabled,
  tabbable = false,
  onPress,
  onHover,
}: CellProps) {
  const t = useT();
  const status: MicroStatus = microStatus(state, board);
  const glyph = covered ? null : glyphAt(state, board, cell);
  const playerMark: MarkId = state.player === 1 ? 'X' : 'O';

  // `aria-disabled` em vez de `disabled`: quem joga pelo teclado não perde o lugar.
  const blocked = disabled || finalized;

  const className = [
    'ttt-cell',
    selected ? 'ttt-cell--selected' : '',
    isLastMove ? 'ttt-cell--last' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const label = [
    t('board.cell', { board: board + 1, cell: cell + 1 }),
    ...(glyph !== null ? [t('board.cellMark', { mark: glyph })] : []),
    ...(covered ? [t('battle.coveredCell')] : []),
    ...(finalized ? [t('board.cellClosed')] : selected ? [t('board.cellSelected')] : []),
  ].join(', ');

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
      data-marked={marked ? 'true' : undefined}
      tabIndex={tabbable ? 0 : -1}
      aria-disabled={blocked || !playable ? 'true' : undefined}
      aria-label={label}
      onClick={() => {
        if (!blocked) onPress({ board, cell });
      }}
      onMouseEnter={onHover === undefined || blocked ? undefined : () => onHover({ board, cell })}
      onMouseLeave={onHover === undefined ? undefined : () => onHover(null)}
      onFocus={onHover === undefined || blocked ? undefined : (e) => byKeyboard(e.currentTarget) && onHover({ board, cell })}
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
