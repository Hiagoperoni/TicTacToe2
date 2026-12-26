// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, engineAt, manualAi } from './kit';

afterEach(cleanup);
const at = (id: string) => screen.getByTestId(id);
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`) as HTMLButtonElement;

it('SPEC-022 §2.11: etiquetas dizem quem é X e quem é O, e acendem na vez de cada um', async () => {
  const { ai } = manualAi();
  render(<BattleScreen enemy="agiota" loadout={LOADOUT} gold={0} result={null} seed={1} ai={ai} inputMode="direct" engine={engineAt({}, {}, 4)} pace={0} onBack={vi.fn()} onEnd={vi.fn()} />);
  expect([at('piece-x'), at('piece-o')].map((e) => e.getAttribute('aria-label'))).toEqual(['Você: X', 'O Agiota: O']);
  expect(at('battle-sides').textContent).toBe('Você: X · O Agiota: O');
  const turns = () => [at('piece-x').dataset['turn'], at('piece-o').dataset['turn']];
  expect(turns()).toEqual(['true', 'false']);
  fireEvent.click(cell(4, 0));
  await waitFor(() => expect(turns()).toEqual(['false', 'true']));
});

it('SPEC-022 §2.11: a casa é marcada antes, e o som da peça toca uma vez, quando ela cai', async () => {
  const boss = manualAi();
  const heard = vi.fn();
  render(<BattleScreen enemy="aprendiz" rank="minion" loadout={LOADOUT} gold={0} result={null} seed={1} ai={boss.ai} inputMode="direct" engine={engineAt({}, {}, 4)} pace={0.1} onFeedback={heard} onBack={vi.fn()} onEnd={vi.fn()} />);
  fireEvent.click(cell(4, 0));
  await waitFor(() => expect(boss.request).toHaveBeenCalledTimes(1));
  heard.mockClear();
  await act(async () => boss.reply({ board: 0, cell: 5 }));
  await waitFor(() => expect(at('foe-aim').hidden).toBe(false));
  expect(cell(0, 5).querySelector('.ttt-mark')).toBeNull();
  await waitFor(() => expect(cell(0, 5).querySelector('[data-mark="O"]')).not.toBeNull());
  expect([at('foe-aim').hidden, cell(0, 5).dataset['lastMove']]).toEqual([true, 'true']);
  await waitFor(() => expect(at('piece-x').dataset['turn']).toBe('true'));
  expect(heard.mock.calls).toEqual([['move']]);
});
