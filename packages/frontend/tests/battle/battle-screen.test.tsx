// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BattleEngine } from '@ttt/shared/contracts';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { PAIR, RELICS, TOP, engineAt, manualAi } from './kit';

afterEach(cleanup);
const at = (id: string) => screen.getByTestId(id);
const text = (id: string) => at(id).textContent;
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`) as HTMLButtonElement;

function view(engine: BattleEngine) {
  const ai = manualAi();
  const props = { onBack: vi.fn(), onAgain: vi.fn(), onChange: vi.fn(), onFeedback: vi.fn() };
  render(<BattleScreen relics={RELICS} seed={1} ai={ai.ai} inputMode="direct" engine={engine} hitPauseMs={0} {...props} />);
  const boss = async (board: number, c: number) => {
    await waitFor(() => expect(ai.request).toHaveBeenCalled());
    await act(async () => ai.reply({ board, cell: c }));
  };
  return { ...props, ai, boss };
}

describe('SPEC-014 I12: placar', () => {
  it('vidas, tabuleiro, corrente, relíquias em ordem e golpe anunciado', () => {
    view(engineAt({ 4: PAIR }, {}, 4));
    expect([text('boss-life'), at('player-life').dataset.life, text('board-number'), text('chain')]).toEqual(['600', '4', 'Tabuleiro 1 de 3', 'Corrente 0']);
    expect(text('relics')).toBe('EsquadroCantoneiraBrasa');
    expect(text('strike')).toBe('Inverte em 4 turnos · alvo: central');
    expect(at('battle-board').dataset.strike).toBe('4');
  });

  it('avisa o golpe iminente e narra quando acontece', async () => {
    const v = view(engineAt({ 3: 0b1 }, {}, 4, { strikeIn: 1 }));
    expect(text('strike')).toContain('Inverte em 1 turno ·');
    fireEvent.click(cell(4, 8));
    await v.boss(8, 0);
    expect(text('battle-news')).toContain('O Espelho inverteu o quadrante do meio à esquerda');
    expect(v.onFeedback).toHaveBeenLastCalledWith('strike');
  });
});

describe('SPEC-014 I13: conta visível', () => {
  it('mostra os passos em ordem e o dano', () => {
    const v = view(engineAt({ 0: 0b000010001 }, {}, 0));
    fireEvent.click(cell(0, 8));
    expect(text('score-hit')).toBe('Trinca diagonal 30×2Esquadro 30×6Cantoneira 30×12360 de dano');
    expect(text('boss-life')).toBe('240');
    expect(v.onFeedback).toHaveBeenLastCalledWith('hit');
  });
});

describe('SPEC-014 I14: técnicas e fim', () => {
  it('mira tocando no tabuleiro, mostra a prévia e só gasta ao confirmar', () => {
    view(engineAt({ 4: PAIR }, {}, 4));
    fireEvent.click(at('technique-invert'));
    expect((at('pick-confirm') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(cell(4, 5));
    expect(cell(4, 0).getAttribute('aria-label')).toContain('marca O');
    fireEvent.click(at('pick-cancel'));
    expect(cell(4, 0).getAttribute('aria-label')).toContain('marca X');
    expect(text('technique-invert')).toBe('Inversão1 uso');

    fireEvent.click(at('technique-invert'));
    fireEvent.click(at('pick-4'));
    fireEvent.click(at('pick-confirm'));
    expect(cell(4, 0).getAttribute('aria-label')).toContain('marca O');
    expect(text('technique-invert')).toBe('Inversãousada');
    expect((at('technique-swap') as HTMLButtonElement).disabled).toBe(true);
    expect(cell(4, 5).disabled).toBe(false);
  });

  it('Permuta alcança quadrante fechado e alvo ilegal não confirma', () => {
    view(engineAt({ 0: TOP, 4: PAIR }, {}, 4));
    fireEvent.click(at('technique-swap'));
    fireEvent.click(document.querySelector('.ttt-quadrant[data-board="0"]')!);
    fireEvent.click(at('pick-5'));
    expect((at('pick-confirm') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(at('pick-cancel'));
    fireEvent.click(at('technique-rotate'));
    fireEvent.click(at('pick-0'));
    expect((at('pick-confirm') as HTMLButtonElement).disabled).toBe(true);
    expect(text('picker')).toContain('já está fechado');
  });

  it('na vez do chefe tudo trava', () => {
    view(engineAt({}, {}, 4));
    fireEvent.click(cell(4, 2));
    expect(document.querySelectorAll('.ttt-board button:not([disabled]), .techniques button:not([disabled])')).toHaveLength(0);
  });

  it('falha da IA oferece tentar de novo', async () => {
    const v = view(engineAt({}, {}, 4));
    fireEvent.click(cell(4, 2));
    await waitFor(() => expect(v.ai.request).toHaveBeenCalled());
    await act(async () => v.ai.fail());
    fireEvent.click(at('ai-retry'));
    await waitFor(() => expect(v.ai.request).toHaveBeenCalledTimes(2));
  });

  it('entre tabuleiros mostra a Execução e o novo ritmo', () => {
    view(engineAt({ 0: TOP, 1: TOP, 2: PAIR }, {}, 2));
    fireEvent.click(cell(2, 2));
    expect(text('interlude')).toContain('Execução 100×3300 de dano');
    expect(text('interlude')).toContain('Agora ele inverte a cada 3 turnos');
    fireEvent.click(at('interlude-go'));
    expect(screen.queryByTestId('interlude')).toBeNull();
    expect(text('board-number')).toBe('Tabuleiro 2 de 3');
  });

  it('vitória: números da luta e as duas saídas', () => {
    const v = view(engineAt({ 4: PAIR }, {}, 4, { bossLife: 20 }));
    fireEvent.click(cell(4, 2));
    expect(text('battle-end')).toContain('O Espelho caiu!');
    expect(v.onFeedback).toHaveBeenLastCalledWith('won');
    fireEvent.click(at('battle-again'));
    fireEvent.click(at('battle-change'));
    expect([v.onAgain.mock.calls.length, v.onChange.mock.calls.length]).toEqual([1, 1]);
  });

  it('derrota explica o motivo', async () => {
    const v = view(engineAt({}, { 2: PAIR }, 4, { playerLife: 1 }));
    fireEvent.click(cell(4, 2));
    await v.boss(2, 2);
    expect(text('battle-end')).toContain('Você caiu');
    expect(text('battle-end')).toContain('Faltavam 600 de vida do chefe');
  });
});
