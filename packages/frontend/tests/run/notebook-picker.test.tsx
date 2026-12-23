// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Progress } from '@ttt/shared/contracts';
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

describe('SPEC-018 I2: escolha', () => {
  it('mostra vantagem, preço, selo e recorde', () => {
    open();
    expect(at('notebook-card').textContent).toBe('Caderno VelhoO jogo como ele é.Nenhum preço.Vencido até a tinta Azul · Recorde de páginas em branco: 3');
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
    fireEvent.click(at('ink-5'));
    expect(at('ink-text').textContent).toMatch(/1 de vida a menos.*Vença com a tinta Roxa/);
    expect(canStart(PROGRESS, now())).toBe(false);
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
