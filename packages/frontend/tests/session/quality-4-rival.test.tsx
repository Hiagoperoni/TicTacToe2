// @vitest-environment jsdom
/** Quarta rodada (SPEC-036 §9): o rival tem nome e fala, e o empate em tudo se explica. */
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { DEFAULT_STATS } from '@ttt/shared/contracts';
import { createInitialState, type GameState } from '@ttt/shared/domain';
import { ResultModal } from '../../src/screens/ResultModal';
import { tiebreakKey } from '../../src/screens/tiebreak';

afterEach(cleanup);
const none = () => undefined;
const show = (state: GameState) =>
  render(<ResultModal snapshot={{ state, mode: 'vs-ai', humanPlayer: 1, difficulty: 'mestre' }} stats={DEFAULT_STATS} onRematch={none} onMenu={none} onInspect={none} onReplay={none} />);
const lineOfO: GameState = { ...createInitialState(), macroO: 0b111, status: 'wonO', winner: 2 };

it('derrota: título com o nome, motivo com o nome e a frase dele', () => {
  show(lineOfO);
  const text = screen.getByTestId('result-modal').textContent!;
  expect(text).toContain('O Autor venceu');
  expect(screen.getByTestId('result-reason').textContent).toBe('O Autor fechou três quadrantes em linha.');
  expect(screen.getByTestId('story-line').textContent).not.toBe('');
  expect(text).not.toMatch(/\bIA\b/);
});

it('desempate: só quando tudo empata a janela fala do O', () => {
  const base = createInitialState();
  const x = Uint16Array.from([0b11, 0, 0, 0, 0, 0, 0, 0, 0]) as unknown as GameState['x'];
  expect(tiebreakKey(base)).toBe('result.tieAll');
  expect(tiebreakKey({ ...base, x })).toBe('result.tiebreak');
  expect(tiebreakKey({ ...base, macroX: 1 })).toBe('result.tiebreak');
});
