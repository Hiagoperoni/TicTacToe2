// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { applyMove, createInitialState, stateFromBoards } from '@ttt/shared/domain';
import { Board } from '../src/ui/board';

afterEach(cleanup);
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`)!;
const marks = () => Array.from(screen.getByTestId('next-board').children, (i) => i.getAttribute('data-mark') ?? '.').join('');

describe('prévia do quadrante do adversário, sem sair da ampliação', () => {
  it('mostra as peças do quadrante de destino e troca com a casa escolhida', () => {
    const state = [{ board: 4, cell: 2 }, { board: 2, cell: 6 }, { board: 6, cell: 0 }].reduce(applyMove, createInitialState());
    render(<Board state={state} inputMode="zoom-two-step" onPlay={() => undefined} />);
    fireEvent.click(cell(0, 2));
    expect([marks(), screen.getByTestId('next-board').getAttribute('aria-label')]).toEqual(['......O..', 'Próximo quadrante do adversário: canto superior direito. X: 0. O: 1.']);
    fireEvent.click(cell(0, 4));
    expect(marks()).toBe('..X......');
    // Mandar para o próprio quadrante já conta a peça escolhida.
    fireEvent.click(cell(0, 0));
    expect(marks()).toMatch(/^[XO]\.{8}$/);
  });

  it('some quando a jogada deixa o adversário livre', () => {
    const boards = Array.from({ length: 9 }, () => 0);
    const state = stateFromBoards({ x: boards.map((_, i) => (i === 4 ? 0b111 : 0)), o: boards, activeBoard: 0, moveCount: 3, player: 1 });
    render(<Board state={state} inputMode="zoom-two-step" onPlay={() => undefined} />);
    fireEvent.click(cell(0, 4));
    expect(screen.queryByTestId('next-board')).toBeNull();
  });
});
