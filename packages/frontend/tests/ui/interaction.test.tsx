// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { applyMove, createInitialState } from '@ttt/shared/domain';
import type { MobileInputMode } from '@ttt/shared/contracts';
import { Board } from '../../src/ui/board';

afterEach(cleanup);

function setup(inputMode: MobileInputMode) {
  const onPlay = vi.fn();
  const onZoom = vi.fn();
  const onSelect = vi.fn();
  const onInvalidMove = vi.fn();
  const state = applyMove(createInitialState(), { board: 4, cell: 6 });
  render(
    <Board
      state={state}
      inputMode={inputMode}
      onPlay={onPlay}
      onSelect={onSelect}
      onZoom={onZoom}
      onInvalidMove={onInvalidMove}
    />,
  );
  const cell = (board: number, cell: number) =>
    document.querySelector(`[data-board="${board}"][data-cell="${cell}"]`) as HTMLElement;
  return { onPlay, onZoom, onSelect, onInvalidMove, cell };
}

describe('Board interaction (SPEC-005 R5.3)', () => {
  it('modo direct (Desktop): 1 clique aplica a jogada mantendo todas as 81 células visíveis', () => {
    const { cell, onPlay } = setup('direct');
    fireEvent.click(cell(6, 2));
    expect(onPlay).toHaveBeenCalledWith({ board: 6, cell: 2 });
    expect(document.querySelectorAll('.ttt-cell')).toHaveLength(81);
  });

  it('toque ilegal não aplica jogada e dispara onInvalidMove', () => {
    const { cell, onPlay, onInvalidMove } = setup('direct');
    fireEvent.click(cell(0, 0));
    expect(onPlay).not.toHaveBeenCalled();
    expect(onInvalidMove).toHaveBeenCalled();
  });

  it('modo zoom-two-step (Mobile): abre zoom com mini-mapa, troca célula em 1 toque e confirma no 2º', () => {
    const { cell, onPlay, onZoom, onSelect } = setup('zoom-two-step');
    fireEvent.click(cell(6, 2));
    expect(onZoom).toHaveBeenCalledWith(6);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('macro-minimap')).toBeTruthy();
    expect(cell(6, 2).dataset.selected).toBe('true');

    // Trocar de ideia para outra célula deve selecionar em 1 toque (não voltar para idle)
    fireEvent.click(cell(6, 5));
    expect(onPlay).not.toHaveBeenCalled();
    expect(cell(6, 5).dataset.selected).toBe('true');
    expect(cell(6, 2).dataset.selected).toBe('false');

    // 2º toque na mesma célula confirma
    fireEvent.click(cell(6, 5));
    expect(onPlay).toHaveBeenCalledWith({ board: 6, cell: 5 });
  });
});
