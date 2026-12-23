// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));

it('SPEC-022 §2.12: a partida clássica acontece na mesa, na folha do caderno e com retratos', () => {
  render(<App ai={new FakeAi()} />);
  click('open-classic');
  click('start-game');
  const desk = screen.getByTestId('game-screen');
  expect(desk.querySelector('canvas.attic')).toBeTruthy();
  expect(desk.querySelector('main')!.getAttribute('data-notebook')).toBe('true');
  expect(desk.querySelector('main svg[data-mark-skin="classic"]')).toBeNull();
  expect(screen.getByTestId('score-pill').querySelectorAll('.score-pill__face, .piece-tile')).toHaveLength(4);
});

it('SPEC-022 §2.12: skin escolhida mantém a própria superfície', () => {
  render(<App ai={new FakeAi()} />);
  click('open-skins');
  click('skin-wood');
  click('close-skins');
  click('open-classic');
  click('start-game');
  expect(screen.getByTestId('game-screen').querySelector('main')!.hasAttribute('data-notebook')).toBe(false);
  expect(screen.getByTestId('score-pill').querySelector('.piece-tile')!.getAttribute('data-skin')).toBe('wood');
});

it('SPEC-022 §2.12: puzzle e online também usam a mesa e o caderno', () => {
  render(<App ai={new FakeAi()} />);
  click('daily-card');
  expect(screen.getByTestId('puzzle-screen').querySelector('.board-stage')!.getAttribute('data-notebook')).toBe('true');
});
