/**
 * Semiótica visual e helpers de estado do quadrante (SPEC-005).
 */

import { isBoardResolved, type GameState, type MicroStatus, type Move, type Player } from '@ttt/shared/domain';
import { MacroStamp, type StampId } from './marks';

export function ghostBoardOf(selection: Move | null): number | null {
  return selection === null ? null : selection.cell;
}

export function isFinalizedBoard(state: GameState, board: number): boolean {
  return isBoardResolved(state, board);
}

export function isActiveQuadrant(state: GameState, board: number): boolean {
  if (state.status !== 'in_progress') return false;
  if (state.activeBoard === null) return false;
  if (board !== state.activeBoard) return false;
  return !isBoardResolved(state, board);
}

const STAMP_BY_STATUS: Record<MicroStatus, StampId> = {
  active: 'D',
  wonX: 'X',
  wonO: 'O',
  tied: 'D',
};

export function glyphForStatus(status: MicroStatus): StampId {
  return STAMP_BY_STATUS[status];
}

export function winnerLabel(winner: Player | null): string {
  if (winner === 1) return 'X';
  if (winner === 2) return 'O';
  return 'D';
}

export function FinalOverlay({ board, status }: { readonly board: number; readonly status: MicroStatus }) {
  return (
    <div className="ttt-highlight--final" data-board={board} data-testid="final-overlay">
      <MacroStamp id={glyphForStatus(status)} seed={board} />
    </div>
  );
}
