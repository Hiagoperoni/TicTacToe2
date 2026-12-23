// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Puzzle } from '@ttt/shared/contracts';
import { legalMoves, type Move } from '@ttt/shared/domain';
import { parseFen, toDan } from '@ttt/shared/notation';
import { PUZZLE_PACK, lineOf, moveWins, newBudget } from '@ttt/shared/puzzles';
import { PuzzleScreen } from '../../src/screens/PuzzleScreen';

afterEach(cleanup);

const PUZZLE = PUZZLE_PACK.find((p) => p.winIn === 2 && lineOf(p).length === 3) as Puzzle;

function view(puzzle: Puzzle = PUZZLE, withNext = false) {
  const queue: Array<() => void> = [];
  const timers = { setTimeout: (fn: () => void) => queue.push(fn), clearTimeout: () => undefined };
  const props = { onBack: vi.fn(), onSolution: vi.fn(), onFinish: vi.fn(), onFeedback: vi.fn(), onNext: withNext ? vi.fn() : undefined };
  render(<PuzzleScreen puzzle={puzzle} title="Desafio do dia" inputMode="direct" timers={timers} {...props} />);
  const cell = (m: Move) => document.querySelector(`.ttt-cell[data-board="${m.board}"][data-cell="${m.cell}"]`) as HTMLButtonElement;
  const flush = () => act(() => queue.splice(0).forEach((fn) => fn()));
  return { ...props, cell, flush, panel: () => screen.getByTestId('puzzle-panel') };
}

describe('tela do puzzle (SPEC-010 I8)', () => {
  it('objetivo, lances restantes e resposta do oponente com respiro', () => {
    const v = view();
    const start = parseFen(PUZZLE.fen);
    const mark = start.ok && start.value.player === 1 ? 'X' : 'O';
    expect(screen.getByTestId('puzzle-goal').textContent).toContain(`${mark} joga e vence em 2 lances`);
    expect(screen.getByTestId('puzzle-left').getAttribute('aria-label')).toBe('Restam 2 lances');
    const [first] = lineOf(PUZZLE);
    fireEvent.click(v.cell(first as Move));
    expect(v.panel().textContent).toContain('Oponente respondendo');
    expect(document.querySelectorAll('.ttt-board button:not([aria-disabled="true"])')).toHaveLength(0); // travado
    v.flush();
    expect(screen.getByTestId('puzzle-left').getAttribute('aria-label')).toBe('Resta 1 lance');
    expect(v.onFeedback).toHaveBeenCalledWith('reply');
  });
});

describe('fim do puzzle (SPEC-010 I9)', () => {
  it('resolver: veredito, onFinish(solved) uma vez, Próximo no treino', () => {
    const v = view(PUZZLE, true);
    const line = lineOf(PUZZLE);
    fireEvent.click(v.cell(line[0] as Move));
    v.flush();
    fireEvent.click(v.cell(line[2] as Move));
    expect(v.panel().dataset.status).toBe('solved');
    expect(v.panel().textContent).toContain('Resolvido!');
    expect(v.onFinish).toHaveBeenCalledTimes(1);
    expect(v.onFinish).toHaveBeenCalledWith('solved');
    fireEvent.click(screen.getByTestId('puzzle-next'));
    expect(v.onNext).toHaveBeenCalled();
  });

  it('errar: explica, "Tentar de novo" volta à posição e "Ver solução" abre o replay', () => {
    const v = view();
    const start = parseFen(PUZZLE.fen);
    if (!start.ok) throw new Error('fen');
    const wrong = legalMoves(start.value).find((m) => !moveWins(start.value, m, 2, newBudget(2_000_000))) as Move;
    fireEvent.click(v.cell(wrong));
    expect(v.panel().dataset.status).toBe('failed');
    expect(v.panel().textContent).toContain('Esse lance não força a vitória');
    expect(v.onFinish).toHaveBeenCalledWith('failed');
    fireEvent.click(screen.getByTestId('puzzle-solution'));
    expect(v.onSolution).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('puzzle-retry'));
    expect(v.panel().dataset.status).toBe('playing');
    expect(v.cell(wrong).getAttribute('aria-label')).not.toMatch(/marca/);
    expect(toDan(wrong)).toMatch(/^[A-C][1-3]\.[a-c][1-3]$/);
  });

  it('desafio do dia resolvido oferece Voltar (sem Próximo)', () => {
    const v = view();
    const line = lineOf(PUZZLE);
    fireEvent.click(v.cell(line[0] as Move));
    v.flush();
    fireEvent.click(v.cell(line[2] as Move));
    expect(screen.queryByTestId('puzzle-next')).toBeNull();
    fireEvent.click(screen.getByTestId('puzzle-done'));
    expect(v.onBack).toHaveBeenCalled();
  });
});
