// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BattleState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, PAIR, TOP, engineAt, manualAi } from './kit';
import { versus } from '../run/kit';

afterEach(cleanup);
const text = (id: string) => screen.getByTestId(id).textContent;
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`) as HTMLButtonElement;

function fight(enemy: 'traca' | 'carteiro' | 'professora' | 'autor' | 'chiclete' | 'sombra' | 'ferro', x: Record<number, number>, o: Record<number, number>, active: number, patch: Partial<BattleState> = {}) {
  const ai = manualAi();
  const config = runEngine.battleConfig(versus(enemy));
  render(<BattleScreen enemy={enemy} loadout={LOADOUT} config={config} gold={7} result={null} seed={1} ai={ai.ai} inputMode="direct" engine={engineAt(x, o, active, patch)} pace={0} onBack={vi.fn()} onEnd={vi.fn()} />);
  return async (board: number, c: number) => {
    await waitFor(() => expect(ai.request).toHaveBeenCalledTimes(1));
    await act(async () => ai.reply({ board, cell: c }));
  };
}

describe('SPEC-019 I9: cada inimigo novo avisa e narra', () => {
  it('Traça: marca a peça que vai comer e conta depois', async () => {
    const boss = fight('traca', { 4: PAIR }, {}, 0, { strikeIn: 1 });
    expect(text('strike')).toBe('Come uma peça em 1 turno · alvo: central');
    expect(document.querySelectorAll('[data-marked="true"]')).toHaveLength(1);
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('A Traça comeu uma peça sua: central');
  });

  it('Carteiro: o envelope mostra o endereço e a vez vai para lá', async () => {
    const boss = fight('carteiro', { 4: PAIR }, {}, 0, { strikeIn: 1, envelope: 6 });
    expect([text('strike'), screen.getByTestId('strike-mark')]).toEqual(['Troca o destino em 1 turno · alvo: inferior esquerdo', expect.anything()]);
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('O Carteiro trocou o seu destino: inferior esquerdo');
    expect(cell(6, 0).getAttribute('aria-disabled')).not.toBe('true');
  });

  it('Professora: diz o último jeito e corta a Força na conta', () => {
    fight('professora', { 4: PAIR }, {}, 4, { lastKind: 'straight' });
    expect(text('strike')).toBe('Trinca repetida: Força ÷1.5 · última: Trinca reta');
    fireEvent.click(cell(4, 2));
    expect(text('score-hit')).toContain('Repetida Força →');
  });

  it('Autor: anuncia e apaga o último quadrante fechado', async () => {
    const boss = fight('autor', { 2: TOP }, {}, 0, { strikeIn: 1, closed: [2] });
    expect(text('strike')).toBe('Apaga em 1 turno · alvo: superior direito');
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('O Autor apagou o quadrante: superior direito');
    expect(cell(2, 0).dataset.status).toBe('active');
  });

  it('Chiclete: marca a casa vazia onde vai grudar e conta depois', async () => {
    const boss = fight('chiclete', { 4: PAIR }, {}, 0, { strikeIn: 1 });
    expect(text('strike')).toContain('Gruda uma peça em 1 turno');
    expect(document.querySelectorAll('[data-marked="true"]')).toHaveLength(1);
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('O Chiclete grudou uma peça dele: central');
  });

  it('Sombra: marca a peça que vai tomar e conta depois', async () => {
    const boss = fight('sombra', { 4: PAIR }, {}, 0, { strikeIn: 1 });
    expect(text('strike')).toContain('Toma uma peça em 1 turno');
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('central');
  });

  it('Ferro: diz quantas velhas vai apagar, e apaga', async () => {
    const boss = fight('ferro', { 4: PAIR }, {}, 0, { strikeIn: 1, velha: 2 });
    expect(text('strike')).toBe('Passa a ferro em 1 turno · Velhas −2');
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('ferro');
  });
});
