// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { INKS, NOTEBOOK_IDS, type Progress } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { NotebookPicker, canStart, type Choice } from '../../src/run/NotebookPicker';

afterEach(cleanup);
const PROGRESS: Progress = { ...progressEngine.empty, pagesRead: 8, notebooks: { velho: { bestInk: 2, bestPage: 3 } } };
const at = (id: string) => screen.getByTestId(id);

function open(progress = PROGRESS) {
  let now: Choice = { notebook: 'velho', ink: 1 };
  function Host() {
    const [choice, setChoice] = useState(now);
    now = choice;
    return <NotebookPicker progress={progress} choice={choice} onChoose={setChoice} />;
  }
  render(<Host />);
  return () => now;
}

describe('SPEC-018 I2 e SPEC-021 I5: escolha', () => {
  it('mostra vantagem, preço, selo e recorde', () => {
    open();
    expect(at('notebook-card').textContent).toBe('Caderno VelhoComeça com 3 de ouro.A primeira troca de cartas de cada loja é grátis.Nenhum preço.Vencido até a tinta Azul · Recorde de páginas em branco: 3');
    expect(at('notebook-velho').querySelector('.cover__seal')!.getAttribute('data-ink')).toBe('2');
  });
  it('escolher um caderno aberto já põe a maior tinta dele', () => {
    const now = open();
    fireEvent.click(at('notebook-receitas'));
    expect([now(), canStart(PROGRESS, now())]).toEqual([{ notebook: 'receitas', ink: 1 }, true]);
    expect(at('notebook-card').textContent).toContain('Ainda não vencido');
    fireEvent.click(at('notebook-velho'));
    expect(now()).toEqual({ notebook: 'velho', ink: 3 });
  });
  it('o fechado pode ser olhado, diz quanto falta e não começa', () => {
    const now = open();
    fireEvent.click(at('notebook-caligrafia'));
    expect(at('notebook-card').textContent).toContain('dobro de Força');
    expect(at('notebook-card').textContent).toContain('Páginas que faltam para abrir: 7');
    expect(at('notebook-caligrafia').getAttribute('aria-label')).toBe('Caderno de Caligrafia. Páginas que faltam para abrir: 7');
    expect(canStart(PROGRESS, now())).toBe(false);
  });
  it('tinta fechada explica como abrir', () => {
    const now = open();
    fireEvent.click(at('ink-4'));
    expect(at('ink-text').textContent).toMatch(/1 de vida a menos.*Vença com a tinta Vermelha/);
    expect(canStart(PROGRESS, now())).toBe(false);
  });
  it('cada caderno e cada tinta mostram os seus pontos, prêmio e peso', () => {
    open({ ...PROGRESS, pagesRead: 200 });
    const points = (id: string) => ['good', 'bad'].map((side) => at(id).querySelectorAll(`.facts__${side} li`).length);
    const books = NOTEBOOK_IDS.map((id) => {
      fireEvent.click(at(`notebook-${id}`));
      return [id, ...points('notebook-card')];
    });
    expect(books).toEqual([['velho', 2, 0], ['receitas', 2, 2], ['contas', 2, 1], ['caligrafia', 2, 2], ['rascunho', 2, 2], ['capadura', 2, 2], ['rasgado', 2, 1]]);
    const inks = INKS.map((ink) => {
      fireEvent.click(at(`ink-${ink}`));
      return points('ink-text');
    });
    expect(inks).toEqual([[0, 0], [2, 1], [3, 2], [4, 4]]);
  });
  it('a tinta fala do caderno escolhido: 6 cartas viram 7 no de Rascunho', () => {
    open({ ...PROGRESS, pagesRead: 200 });
    fireEvent.click(at('notebook-rascunho'));
    fireEvent.click(at('ink-3'));
    expect([at('notebook-card').textContent, at('ink-text').textContent]).toEqual([expect.stringContaining('A loja mostra 6 cartas'), expect.stringContaining('A loja mostra 7 cartas')]);
    expect(at('ink-text').textContent).toContain('Inimigos com 25% a mais de vida');
  });
  it('setas andam entre cadernos e entre tintas', () => {
    const now = open();
    at('notebook-velho').focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect([now().notebook, document.activeElement]).toEqual(['receitas', at('notebook-receitas')]);
    at('ink-1').focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(now().ink).toBe(2);
  });
});
