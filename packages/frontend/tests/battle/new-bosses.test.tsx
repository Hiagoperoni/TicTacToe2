// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BattleState, EnemyId } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, PAIR, TOP, engineAt, manualAi } from './kit';

afterEach(cleanup);
const text = (id: string) => screen.getByTestId(id).textContent;
const cell = (board: number, c: number) => document.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${c}"]`) as HTMLButtonElement;
const NEW = { traca: 2, carteiro: 3, professora: 4, autor: 5 } as const;

function fight(enemy: keyof typeof NEW, x: Record<number, number>, o: Record<number, number>, active: number, patch: Partial<BattleState> = {}) {
  const ai = manualAi();
  const run = runEngine.start(1);
  const at = NEW[enemy];
  const config = runEngine.battleConfig({ ...run, fight: at, path: run.path.map((id, i): EnemyId => (i === at - 1 ? enemy : id)) });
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
    expect([text('strike'), screen.getByTestId('strike-mark')]).toEqual(['Troca o destino em 1 turno · alvo: canto inferior esquerdo', expect.anything()]);
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('O Carteiro trocou o seu destino: canto inferior esquerdo');
    expect(cell(6, 0).getAttribute('aria-disabled')).not.toBe('true');
  });

  it('Professora: diz o último jeito e corta a Força na conta', () => {
    fight('professora', { 4: PAIR }, {}, 4, { lastKind: 'straight' });
    expect(text('strike')).toBe('Trinca repetida: Força ÷2 · última: Trinca reta');
    fireEvent.click(cell(4, 2));
    expect(text('score-hit')).toContain('Repetida Força →');
  });

  it('Autor: anuncia e apaga o último quadrante fechado', async () => {
    const boss = fight('autor', { 2: TOP }, {}, 0, { strikeIn: 1, closed: [2] });
    expect(text('strike')).toBe('Apaga em 1 turno · alvo: canto superior direito');
    fireEvent.click(cell(0, 8));
    await boss(8, 0);
    expect(text('battle-news')).toContain('O Autor apagou o quadrante: canto superior direito');
    expect(cell(2, 0).dataset.status).toBe('active');
  });
});
