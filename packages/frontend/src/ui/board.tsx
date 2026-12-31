/**
 * Tabuleiro 9×9 adaptativo (SPEC-005 A3):
 * - Modo `'direct'` (Desktop e opção Mobile): 1 clique aplica mantendo o 9×9 inteiro;
 * - Modo `'zoom-two-step'` (Mobile): zoom no quadrante com mini-mapa macro 3×3
 *   sempre visível e confirmação em 2 toques (troca de célula em 1 toque).
 */

import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { focusLost, focusPlay } from '../a11y/focus';
import {
  isLegalMove,
  applyMove,
  isShut,
  microStatus,
  type GameState,
  type MicroStatus,
  type Move,
} from '@ttt/shared/domain';
import type { MobileInputMode } from '@ttt/shared/contracts';
import { confirmSelection, initialSelection, type SelectionState } from './interaction/two-step';
import { quadrantName } from '../i18n/names';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { GridLines } from './grid-lines';
import { ghostBoardOf } from './highlights';
import { handleGridKeyDown, tabStopOf } from './keyboard-nav';
import { MiniMap } from './mini-map';
import { NextBoard } from './next-board';
import { SkinFrame } from '../skins/skin-frame';
import { useTilt } from './motion/use-tilt';
import { Quadrant, type Hazard, type Threat } from './quadrant';
import { WinLine } from './win-line';

export interface BoardProps {
  readonly state: GameState;
  readonly inputMode?: MobileInputMode;
  readonly disabled?: boolean;
  readonly lastMove?: Move | null;
  /** O que o inimigo anunciou (SPEC-019). */
  readonly threat?: Threat | null;
  /** Trancas e peças escondidas (SPEC-030). */
  readonly hazards?: readonly Hazard[];
  readonly onPlay: (move: Move) => void;
  readonly onSelect?: (move: Move) => void;
  /** Casa legal apontada, focada ou escolhida no primeiro toque; `null` quando nenhuma. */
  readonly onAim?: (move: Move | null) => void;
  readonly onZoom?: (board: number) => void;
  readonly onInvalidMove?: (move: Move) => void;
  /** SPEC-009: no replay a dica narra o próximo destino em vez de mandar jogar. */
  readonly hintMode?: 'play' | 'replay' | 'none';
}

/** Dica sob o tabuleiro: prévia do destino, ordem de jogo ou, no replay, a narração do próximo destino. */
function hintText(t: Translate, state: GameState, preview: Move | null, sendsFree: boolean, isFree: boolean, mode: 'play' | 'replay' | 'none'): string | null {
  if (mode === 'none') return null;
  if (preview !== null) return sendsFree ? t('hint.sendsFree') : t('hint.sendsTo', { quadrant: quadrantName(t, preview.cell) });
  if (isFree) return mode === 'replay' ? t('replay.nextFree') : t('hint.free');
  if (state.activeBoard === null || state.status !== 'in_progress') return null;
  return mode === 'replay' ? t('replay.nextIn', { quadrant: quadrantName(t, state.activeBoard) }) : t('hint.playIn', { quadrant: quadrantName(t, state.activeBoard) });
}

export function Board({
  state,
  inputMode = 'direct',
  disabled = false,
  lastMove,
  threat = null,
  hazards = [],
  onPlay,
  onSelect,
  onAim,
  onZoom,
  onInvalidMove,
  hintMode = 'play',
}: BoardProps) {
  const t = useT();
  const [selection, setSelection] = useState<SelectionState>(() => initialSelection());
  const [zoomedBoard, setZoomedBoard] = useState<number | null>(null);
  const [hovered, setHovered] = useState<Move | null>(null);
  const tiltRef = useTilt();
  /** Última célula focada: é por ela que o Tab volta ao tabuleiro. */
  const [cursor, setCursor] = useState<Move | null>(null);
  const focusedView = useRef<HTMLDivElement>(null);
  const rememberFocus = (event: FocusEvent<HTMLElement>) => {
    const { board, cell } = event.target.dataset;
    if (board !== undefined && cell !== undefined) setCursor({ board: Number(board), cell: Number(cell) });
  };
  const tabStop = tabStopOf(state, cursor, inputMode === 'zoom-two-step' ? zoomedBoard : null);

  useEffect(() => {
    setSelection(initialSelection());
    setZoomedBoard(null);
    setHovered(null);
  }, [state]);

  // O zoom troca as células por outras: o foco segue para a mesma casa.
  useEffect(() => {
    if (cursor !== null && focusLost()) focusPlay(focusedView.current?.isConnected === true ? focusedView.current : document);
  }, [zoomedBoard]);

  const handleBack = () => {
    setSelection(initialSelection());
    setHovered(null);
    setZoomedBoard(null);
  };

  const handleGridKeys = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && zoomedBoard !== null) {
      event.preventDefault(); // só o zoom fecha; a tela fica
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
  useEffect(() => onAim?.(previewMove), [previewMove?.board, previewMove?.cell]);
  const destinationBoard = previewMove === null ? null : previewMove.cell;
  // Pelo tabuleiro depois da jogada: ela mesma pode fechar o quadrante de destino.
  const after = previewMove !== null && isLegalMove(state, previewMove) ? applyMove(state, previewMove) : state;
  const sendsToFreeMove = destinationBoard !== null && isShut(after, destinationBoard);
  const isFreeMove = state.activeBoard === null && state.status === 'in_progress';

  /** De quem é a vez: o brilho é dourado para quem joga aqui e da cor da peça quando se espera o outro lado. */
  const turn = { 'data-turn': state.player === 1 ? 'x' : 'o', 'data-waiting': disabled ? 'true' : 'false' };
  const hint = hintText(t, state, previewMove, sendsToFreeMove, isFreeMove, hintMode);

  if (inputMode === 'zoom-two-step' && zoomedBoard !== null) {
    const status: MicroStatus = microStatus(state, zoomedBoard);
    return (
      <div ref={focusedView} dir="ltr" className="ttt-board ttt-board--focused" data-board={zoomedBoard} {...turn} onKeyDown={handleGridKeys} onFocus={rememberFocus}>
        <div className="ttt-focus-top">
          <button type="button" className="icon-btn" data-testid="board-back" onClick={handleBack}>
            <span className="back-arrow" aria-hidden="true">◀</span> {t('board.overview')}
          </button>
          {hazards.some((h) => h.kind === 'blank' && h.board === selectedMove?.cell) ? null : <NextBoard state={state} move={selectedMove} />}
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
          isActive={status === 'active' && !isShut(state, zoomedBoard) && (state.activeBoard === zoomedBoard || state.activeBoard === null)}
          disabled={disabled}
          selectedCell={selectedMove !== null && selectedMove.board === zoomedBoard ? selectedMove.cell : null}
          tabCell={tabStop.cell}
          lastMove={lastMove}
          threat={threat?.board === zoomedBoard ? threat : null}
          hazards={hazards}
          onCellPress={handlePress}
          onCellHover={setHovered}
        />
        <div className="ttt-board__bar">
          <span className="ttt-board__hint" dir="auto" data-visible="true" data-free={sendsToFreeMove ? 'true' : 'false'} data-testid="board-hint" role="status">
            {selectedMove !== null
              ? t('hint.confirm', { effect: sendsToFreeMove ? t('hint.sendsFree') : t('hint.sendsTo', { quadrant: quadrantName(t, selectedMove.cell) }) })
              : t('hint.tapToSelect')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div ref={tiltRef} dir="ltr" className="ttt-board" data-mode="overview" {...turn} data-free-move={isFreeMove ? 'true' : 'false'} onKeyDown={handleGridKeys} onFocus={rememberFocus}>
      <SkinFrame />
      <div className="ttt-board__grid">
        {Array.from({ length: 9 }, (_, board) => {
          const status: MicroStatus = microStatus(state, board);
          const finalized = status !== 'active';
          const isActive = !finalized && state.status === 'in_progress' && state.activeBoard === board;
          const isPlayable = isActive || (isFreeMove && !isShut(state, board));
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
              tabCell={tabStop.board === board ? tabStop.cell : null}
              lastMove={lastMove}
              threat={threat?.board === board ? threat : null}
              hazards={hazards}
              onCellPress={handlePress}
              onCellHover={setHovered}
            />
          );
        })}
        <GridLines variant="macro" />
        {isFreeMove ? <span className="ttt-beacon ttt-beacon--board" data-testid="beacon-free" aria-hidden="true" /> : null}
        {state.status === 'wonX' ? <WinLine mask={state.macroX} winner={1} strokeWidth={3.2} /> : null}
        {state.status === 'wonO' ? <WinLine mask={state.macroO} winner={2} strokeWidth={3.2} /> : null}
      </div>
      <div className="ttt-board__bar">
        <span
          className="ttt-board__hint" dir="auto"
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
          {t('board.lastMove', { board: lastMove.board + 1, cell: lastMove.cell + 1 })}
        </span>
      ) : null}
    </div>
  );
}
