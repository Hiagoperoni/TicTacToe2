// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { applyMove, createInitialState, stateFromBoards } from '@ttt/shared/domain';
import { Board } from '../../src/ui/board';

afterEach(cleanup);

const initialState = () => createInitialState();

describe('Board (SPEC-005 A3)', () => {
  it('renderiza 81 células a partir do GameState', () => {
    const { container } = render(<Board state={initialState()} onPlay={() => {}} />);
    expect(container.querySelectorAll('.ttt-cell')).toHaveLength(81);
  });

  it('renderiza marca X e destaca última jogada (data-last-move)', () => {
    const move = { board: 4, cell: 6 };
    const state = applyMove(initialState(), move);
    render(<Board state={state} lastMove={move} onPlay={() => {}} />);
    const cell = document.querySelector('[data-board="4"][data-cell="6"]') as HTMLElement;
    expect(cell.querySelector('svg[data-mark="X"]')).toBeTruthy();
    expect(cell.dataset.lastMove).toBe('true');
  });

  it('quadrante finalizado: overlay de glifo gigante, win-line e pointer-events none', () => {
    const state = stateFromBoards({
      x: [7, 0, 0, 0, 0, 0, 0, 0, 0],
      o: new Array<number>(9).fill(0),
      activeBoard: null,
      player: 1,
      moveCount: 0,
    });
    render(<Board state={state} onPlay={() => {}} />);
    expect(screen.getByTestId('final-overlay')).toBeTruthy();
    expect(screen.getByTestId('win-line')).toBeTruthy();
    const cell = document.querySelector('[data-board="0"][data-cell="0"]') as HTMLButtonElement;
    expect(cell.disabled).toBe(true);
    expect(cell.style.pointerEvents).toBe('none');
  });
});
