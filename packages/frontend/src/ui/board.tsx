/**
 * Tabuleiro 9×9 adaptativo (SPEC-005 A3):
 * - Modo `'direct'` (Desktop e opção Mobile): 1 clique aplica mantendo o 9×9 inteiro;
 * - Modo `'zoom-two-step'` (Mobile): zoom no quadrante com mini-mapa macro 3×3
 *   sempre visível e confirmação em 2 toques (troca de célula em 1 toque).
 */

import { useEffect, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  isBoardResolved,
  isLegalMove,
  microStatus,
  type GameState,
  type MicroStatus,
  type Move,
} from '@ttt/shared/domain';
import type { MobileInputMode } from '@ttt/shared/contracts';
import { confirmSelection, initialSelection, type SelectionState } from './interaction/two-step';
import { COPY, quadrantName } from '../copy/pt-br';
import { GridLines } from './grid-lines';
import { ghostBoardOf } from './highlights';
import { handleGridKeyDown } from './keyboard-nav';
import { MiniMap } from './mini-map';
import { SkinFrame } from '../skins/skin-frame';
import { useTilt } from './motion/use-tilt';
import { Quadrant } from './quadrant';
import { WinLine } from './win-line';

export interface BoardProps {
  readonly state: GameState;
  readonly inputMode?: MobileInputMode;
  readonly disabled?: boolean;
  readonly lastMove?: Move | null;
  readonly onPlay: (move: Move) => void;
  readonly onSelect?: (move: Move) => void;
  readonly onZoom?: (board: number) => void;
  readonly onInvalidMove?: (move: Move) => void;
  /** SPEC-009: no replay a dica narra o próximo destino em vez de mandar jogar. */
  readonly hintMode?: 'play' | 'replay' | 'none';
}

/** Dica sob o tabuleiro: prévia do destino, ordem de jogo ou, no replay, a narração do próximo destino. */
function hintText(state: GameState, preview: Move | null, sendsFree: boolean, isFree: boolean, mode: 'play' | 'replay' | 'none'): string | null {
  if (mode === 'none') return null;
  if (preview !== null) return sendsFree ? COPY.hint.sendsFree : COPY.hint.sendsTo(preview.cell);
  if (isFree) return mode === 'replay' ? COPY.replay.nextFree : COPY.hint.free;
  if (state.activeBoard === null || state.status !== 'in_progress') return null;
  return mode === 'replay' ? COPY.replay.nextIn(quadrantName(state.activeBoard)) : COPY.hint.playIn(state.activeBoard);
}

export function Board({
  state,
  inputMode = 'direct',
  disabled = false,
  lastMove,
  onPlay,
  onSelect,
  onZoom,
  onInvalidMove,
  hintMode = 'play',
}: BoardProps) {
  const [selection, setSelection] = useState<SelectionState>(() => initialSelection());
  const [zoomedBoard, setZoomedBoard] = useState<number | null>(null);
  const [hovered, setHovered] = useState<Move | null>(null);
  const tiltRef = useTilt();

  useEffect(() => {
    setSelection(initialSelection());
    setZoomedBoard(null);
    setHovered(null);
  }, [state]);

  const handleBack = () => {
    setSelection(initialSelection());
    setHovered(null);
    setZoomedBoard(null);
  };

  const handleGridKeys = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && zoomedBoard !== null) {
      handleBack();
      return;
    }
    if (handleGridKeyDown(event)) event.preventDefault();
  };

  const handlePress = (move: Move) => {
    if (disabled) return;
    if (!isLegalMove(state, move)) {
      onInvalidMove?.(move);
      return;
    }
    if (inputMode === 'direct') {
      onPlay(move);
      return;
    }
    const result = confirmSelection(selection, move);
    setSelection(result.selection);
    if (result.moveToPlay !== null) {
      onPlay(result.moveToPlay);
      return;
    }
    onSelect?.(move);
    if (zoomedBoard !== move.board) {
      setZoomedBoard(move.board);
      onZoom?.(move.board);
    }
  };

  const selectedMove = selection.phase === 'pending' ? selection.move : null;
  const previewMove =
    selectedMove !== null ? selectedMove : hovered !== null && isLegalMove(state, hovered) ? hovered : null;
  const destinationBoard = previewMove === null ? null : previewMove.cell;
  const sendsToFreeMove = destinationBoard !== null && isBoardResolved(state, destinationBoard);
  const isFreeMove = state.activeBoard === null && state.status === 'in_progress';

  const hint = hintText(state, previewMove, sendsToFreeMove, isFreeMove, hintMode);

  if (inputMode === 'zoom-two-step' && zoomedBoard !== null) {
    const status: MicroStatus = microStatus(state, zoomedBoard);
    return (
      <div className="ttt-board ttt-board--focused" data-board={zoomedBoard} onKeyDown={handleGridKeys}>
        <div className="ttt-focus-top">
          <button type="button" className="icon-btn" data-testid="board-back" onClick={handleBack}>
            ◀ Visão geral
          </button>
          <MiniMap
            state={state}
            focusBoard={zoomedBoard}
            destinationBoard={ghostBoardOf(selectedMove)}
            onExitFocus={handleBack}
          />
        </div>
        <Quadrant
          board={zoomedBoard}
          variant="focused"
          state={state}
          isActive={status === 'active' && (state.activeBoard === zoomedBoard || state.activeBoard === null)}
          disabled={disabled}
          selectedCell={selectedMove !== null && selectedMove.board === zoomedBoard ? selectedMove.cell : null}
          lastMove={lastMove}
          onCellPress={handlePress}
          onCellHover={setHovered}
        />
        <div className="ttt-board__bar">
          <span className="ttt-board__hint" data-visible="true" data-free={sendsToFreeMove ? 'true' : 'false'} data-testid="board-hint" role="status">
            {selectedMove !== null
              ? COPY.hint.confirm(sendsToFreeMove ? COPY.hint.sendsFree : COPY.hint.sendsTo(selectedMove.cell))
              : COPY.hint.tapToSelect}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div ref={tiltRef} className="ttt-board" data-mode="overview" data-free-move={isFreeMove ? 'true' : 'false'} onKeyDown={handleGridKeys}>
      <SkinFrame />
      <div className="ttt-board__grid">
        {Array.from({ length: 9 }, (_, board) => {
          const status: MicroStatus = microStatus(state, board);
          const finalized = status !== 'active';
          const isActive = !finalized && state.status === 'in_progress' && state.activeBoard === board;
          const isPlayable = isActive || (isFreeMove && !finalized);
          return (
            <Quadrant
              key={board}
              board={board}
              variant="overview"
              state={state}
              isActive={isActive}
              isPlayable={isPlayable}
              isDestination={!finalized && destinationBoard === board && !sendsToFreeMove}
              isWave={lastMove !== undefined && lastMove !== null && lastMove.board === board}
              disabled={disabled}
              selectedCell={selectedMove !== null && selectedMove.board === board ? selectedMove.cell : null}
              lastMove={lastMove}
              onCellPress={handlePress}
              onCellHover={setHovered}
            />
          );
        })}
        <GridLines variant="macro" />
        {state.status === 'wonX' ? <WinLine mask={state.macroX} winner={1} strokeWidth={3.2} /> : null}
        {state.status === 'wonO' ? <WinLine mask={state.macroO} winner={2} strokeWidth={3.2} /> : null}
      </div>
      <div className="ttt-board__bar">
        <span
          className="ttt-board__hint"
          data-visible={hint === null ? 'false' : 'true'}
          data-free={isFreeMove || sendsToFreeMove ? 'true' : 'false'}
          data-testid="board-hint"
          role="status"
        >
          {hint ?? ''}
        </span>
      </div>
      {lastMove !== undefined && lastMove !== null ? (
        <span className="ttt-visually-hidden" data-testid="last-move">
          última jogada: quadrante {lastMove.board + 1}, célula {lastMove.cell + 1}
        </span>
      ) : null}
    </div>
  );
}
