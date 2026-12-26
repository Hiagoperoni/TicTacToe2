// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
    expect(cell.getAttribute('aria-disabled')).toBe('true');
    expect(cell.style.pointerEvents).toBe('none');
  });
});

describe('Board legibilidade (SPEC-007 A2)', () => {
  it('desenha o "#" grande (macro) e um "#" pequeno em cada quadrante', () => {
    render(<Board state={initialState()} onPlay={() => {}} />);
    expect(screen.getAllByTestId('grid-lines-macro')).toHaveLength(1);
    expect(screen.getAllByTestId('grid-lines-micro')).toHaveLength(9);
    expect(screen.getByTestId('grid-lines-macro').querySelectorAll('line')).toHaveLength(4);
  });

  it('células fora do quadrante jogável são aria-disabled mas ainda dão feedback de jogada inválida', () => {
    const onInvalidMove = vi.fn();
    const state = applyMove(initialState(), { board: 4, cell: 6 });
    render(<Board state={state} onPlay={() => {}} onInvalidMove={onInvalidMove} />);
    const outside = document.querySelector('[data-board="0"][data-cell="0"]') as HTMLButtonElement;
    const inside = document.querySelector('[data-board="6"][data-cell="0"]') as HTMLButtonElement;
    expect(outside.getAttribute('aria-disabled')).toBe('true');
    expect(outside.dataset.playable).toBe('false');
    expect(inside.getAttribute('aria-disabled')).toBeNull();
    expect(inside.dataset.playable).toBe('true');
    fireEvent.click(outside);
    expect(onInvalidMove).toHaveBeenCalledWith({ board: 0, cell: 0 });
  });

  it('célula ocupada no quadrante ativo não é jogável', () => {
    const state = applyMove(applyMove(initialState(), { board: 4, cell: 4 }), { board: 4, cell: 0 });
    render(<Board state={state} onPlay={() => {}} />);
    const taken = document.querySelector('[data-board="4"][data-cell="4"]') as HTMLButtonElement;
    expect(taken.dataset.playable).toBe('false');
  });

  it('dica usa nome espacial do quadrante em vez de número', () => {
    const state = applyMove(initialState(), { board: 0, cell: 4 });
    render(<Board state={state} onPlay={() => {}} />);
    expect(screen.getByTestId('board-hint').textContent).toBe('Jogue no quadrante: central');
  });
});
