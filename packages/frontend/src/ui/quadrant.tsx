/**
 * Quadrante 3×3 (SPEC-005 A3): renderiza células, overlay conquistado e trinca local.
 */

import { microStatus, type GameState, type MicroStatus, type Move } from '@ttt/shared/domain';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { Cell } from './cell';
import { GridLines } from './grid-lines';
import { FinalOverlay } from './highlights';
import { WinLine } from './win-line';

export type QuadrantVariant = 'overview' | 'focused';

export interface QuadrantProps {
  readonly board: number;
  readonly variant: QuadrantVariant;
  readonly state: GameState;
  readonly isActive: boolean;
  /** Quadrante recebe jogada agora (ativo ou jogada livre) — SPEC-007 R7.9. */
  readonly isPlayable?: boolean;
  readonly isDestination?: boolean;
  readonly isWave?: boolean;
  readonly disabled?: boolean;
  readonly selectedCell: number | null;
  /** Célula deste quadrante que recebe o Tab. */
  readonly tabCell?: number | null;
  readonly lastMove?: Move | null;
  readonly onCellPress: (move: Move) => void;
  readonly onCellHover?: (move: Move | null) => void;
}

export function Quadrant({
  board,
  variant,
  state,
  isActive,
  isPlayable = isActive,
  isDestination = false,
  isWave = false,
  disabled = false,
  selectedCell,
  tabCell = null,
  lastMove,
  onCellPress,
  onCellHover,
}: QuadrantProps) {
  const t = useT();
  const status: MicroStatus = microStatus(state, board);
  const finalized = status !== 'active';

  const className = [
    'ttt-quadrant',
    `ttt-quadrant--${variant}`,
    isActive ? 'ttt-quadrant--active' : '',
    isPlayable && !finalized ? 'ttt-quadrant--playable' : '',
    isDestination ? 'ttt-quadrant--destination' : '',
    isWave ? 'ttt-quadrant--wave' : '',
    finalized ? 'ttt-quadrant--finalized' : '',
    status === 'wonX' ? 'ttt-quadrant--won-x' : '',
    status === 'wonO' ? 'ttt-quadrant--won-o' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const cells = [];
  for (let cell = 0; cell < 9; cell += 1) {
    const occupied = ((state.x[board] | state.o[board]) & (1 << cell)) !== 0;
    const isLast = lastMove !== undefined && lastMove !== null && lastMove.board === board && lastMove.cell === cell;
    cells.push(
      <Cell
        key={cell}
        board={board}
        cell={cell}
        state={state}
        selected={!finalized && selectedCell === cell}
        isLastMove={isLast}
        finalized={finalized}
        playable={isPlayable && !finalized && !occupied && state.status === 'in_progress'}
        disabled={disabled || finalized}
        tabbable={tabCell === cell}
        onPress={onCellPress}
        onHover={onCellHover}
      />,
    );
  }

  return (
    <div
      className={className}
      role="group"
      aria-label={t('technique.target', { quadrant: quadrantName(t, board) })}
      data-board={board}
      data-status={status}
      data-active={isActive ? 'true' : 'false'}
      data-playable={isPlayable && !finalized ? 'true' : 'false'}
    >
      <div className="ttt-quadrant__grid">
        <GridLines variant="micro" />
        {cells}
        {status === 'wonX' ? <WinLine mask={state.x[board]} winner={1} strokeWidth={4} /> : null}
        {status === 'wonO' ? <WinLine mask={state.o[board]} winner={2} strokeWidth={4} /> : null}
      </div>
      {finalized ? <FinalOverlay board={board} status={status} /> : null}
    </div>
  );
}
