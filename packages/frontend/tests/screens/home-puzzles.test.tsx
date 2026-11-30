// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PUZZLE_PACK } from '@ttt/shared/puzzles';
import { DailyCard, TrainingPanel } from '../../src/puzzles/PuzzleHome';

afterEach(cleanup);

const DAILY = PUZZLE_PACK.find((p) => p.winIn === 3)!;

describe('Desafio do dia e Treino na Home (SPEC-010 I10)', () => {
  it.each([
    ['new', 'Novo hoje', 'Jogar'],
    ['solved', 'Resolvido hoje ✓', 'Jogar de novo'],
    ['failed', 'Hoje não deu — volta amanhã', 'Jogar de novo'],
  ] as const)('card no estado %s', (status, text, cta) => {
    const onPlay = vi.fn();
    render(<DailyCard puzzle={DAILY} status={status} streak={0} onPlay={onPlay} />);
    expect(screen.getByTestId('daily-status').textContent).toBe(text);
    expect(screen.getByTestId('daily-card').textContent).toContain('Difícil · vence em 3 lances');
    expect(screen.getByTestId('daily-card').textContent).toContain(cta);
    expect(screen.queryByTestId('daily-streak')).toBeNull();
    fireEvent.click(screen.getByTestId('daily-card'));
    expect(onPlay).toHaveBeenCalled();
  });

  it('mostra a sequência de dias', () => {
    render(<DailyCard puzzle={DAILY} status="solved" streak={4} onPlay={vi.fn()} />);
    expect(screen.getByTestId('daily-streak').textContent).toBe('Sequência: 4 dias');
  });

  it('treino: escolhe nível, mostra progresso e treina', () => {
    const onLevel = vi.fn();
    const onTrain = vi.fn();
    const solved = PUZZLE_PACK.filter((p) => p.winIn === 2).slice(0, 3).map((p) => p.id);
    render(<TrainingPanel level={2} progress={{ solved, daily: {} }} onLevel={onLevel} onTrain={onTrain} />);
    expect(screen.getByTestId('training-progress').textContent).toBe(`3/${PUZZLE_PACK.filter((p) => p.winIn === 2).length} resolvidos`);
    expect(screen.getByTestId('plevel-2').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('plevel-4'));
    expect(onLevel).toHaveBeenCalledWith(4);
    fireEvent.click(screen.getByTestId('puzzle-train'));
    expect(onTrain).toHaveBeenCalled();
  });
});
