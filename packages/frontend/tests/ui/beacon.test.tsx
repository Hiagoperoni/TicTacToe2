// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { applyMove, createInitialState } from '@ttt/shared/domain';
import { Board } from '../../src/ui/board';

afterEach(cleanup);
const none = () => undefined;
const board = () => document.querySelector<HTMLElement>('.ttt-board')!;

describe('SPEC-038 §2.3: o brilho da próxima jogada', () => {
  it('jogada livre: em volta do tabuleiro; com destino: só no quadrante da vez', () => {
    const start = createInitialState();
    const { rerender } = render(<Board state={start} onPlay={none} />);
    expect([screen.queryAllByTestId('beacon').length, screen.queryAllByTestId('beacon-free').length]).toEqual([0, 1]);
    rerender(<Board state={applyMove(start, { board: 4, cell: 2 })} onPlay={none} />);
    expect(screen.queryByTestId('beacon-free')).toBeNull();
    expect(screen.getAllByTestId('beacon').map((b) => b.closest<HTMLElement>('.ttt-quadrant')!.dataset.board)).toEqual(['2']);
  });
  it('diz de quem é a vez e se é hora de esperar', () => {
    const start = createInitialState();
    const { rerender } = render(<Board state={start} onPlay={none} />);
    expect([board().dataset.turn, board().dataset.waiting]).toEqual(['x', 'false']);
    rerender(<Board state={applyMove(start, { board: 4, cell: 2 })} disabled onPlay={none} />);
    expect([board().dataset.turn, board().dataset.waiting]).toEqual(['o', 'true']);
  });
  it('mirar uma casa marca o destino, e o quadrante ampliado também brilha', () => {
    const start = applyMove(createInitialState(), { board: 4, cell: 2 });
    render(<Board state={start} inputMode="zoom-two-step" onPlay={none} />);
    const cell = () => document.querySelector<HTMLElement>('.ttt-cell[data-board="2"][data-cell="7"]')!;
    fireEvent.mouseEnter(cell());
    expect(document.querySelector<HTMLElement>('.ttt-quadrant--destination')!.dataset.board).toBe('7');
    fireEvent.click(cell());
    expect(document.querySelector('.ttt-quadrant--focused > [data-testid="beacon"]')).not.toBeNull();
  });
});
