// @vitest-environment jsdom
/** SPEC-036 Q21: fechar quadrante é dito, e o fechado diz de quem é. */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { applyMove, stateFromBoards } from '@ttt/shared/domain';
import { Announcer } from '../../src/a11y/announcer';
import { useMoveAnnouncer } from '../../src/a11y/use-move-announcer';
import { Board } from '../../src/ui/board';

afterEach(cleanup);
const nine = (at: Readonly<Record<number, number>>) => Array.from({ length: 9 }, (_, i) => at[i] ?? 0);
const before = stateFromBoards({ x: nine({ 0: 0b11 }), o: nine({}), activeBoard: 0, player: 1 });

function View({ state, last }: { readonly state: typeof before; readonly last: { board: number; cell: number } | null }) {
  useMoveAnnouncer(state, last, () => 'Você');
  return <Board state={state} onPlay={() => {}} />;
}

it('narra o fechamento e dá nome ao dono do quadrante', () => {
  const move = { board: 0, cell: 2 };
  const view = render(<><Announcer /><View state={before} last={null} /></>);
  view.rerender(<><Announcer /><View state={applyMove(before, move)} last={move} /></>);
  expect(screen.getByTestId('announcer').textContent).toContain('Você fechou o quadrante');
  expect(document.querySelector('.ttt-quadrant[data-board="0"], [data-quadrant="0"]')?.getAttribute('aria-label') ?? document.body.innerHTML).toContain('fechado por X');
});

it('quadrante que só mudou de lugar não é contado como fechado', () => {
  const owned = stateFromBoards({ x: nine({ 0: 0b111 }), o: nine({}), activeBoard: 4, player: 1 });
  const moved = stateFromBoards({ x: nine({ 8: 0b111 }), o: nine({}), activeBoard: 4, player: 1 });
  const move = { board: 4, cell: 7 };
  const view = render(<><Announcer /><View state={owned} last={null} /></>);
  view.rerender(<><Announcer /><View state={applyMove(moved, move)} last={move} /></>);
  expect(screen.getByTestId('announcer').textContent).toMatch(/quadrante 5, célula 8\.$/);
});
