// @vitest-environment jsdom
/** Falhas achadas pelos testadores na segunda rodada (SPEC-030 §2.9). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { Dialog } from '../../src/a11y/Dialog';
import { Rescue } from '../../src/app/Rescue';
import { useBattle } from '../../src/battle/use-battle';
import { LOADOUT, PAIR, engineAt, manualAi } from './kit';

afterEach(cleanup);

describe('SPEC-030: luta retomada', () => {
  it('a contagem do fim inclui o que já se jogou', () => {
    const saved = [{ by: 'player', board: 4, cell: 2 }] as const;
    const { result } = renderHook(() => useBattle({ loadout: LOADOUT, seed: 1, ai: manualAi().ai, engine: engineAt({ 4: PAIR }, {}, 4), saved }));
    expect(result.current.stats).toEqual({ moves: 1, damage: 30, best: 30 });
  });
});

describe('SPEC-030: a janela abre pelo título', () => {
  it('foco no botão de baixo não deixa a janela rolada', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement) {
      const card = this.closest('.modal-card');
      if (card !== null) card.scrollTop = 300;
    });
    render(<Dialog labelledBy="t" testId="d"><div className="modal-card"><h2 id="t">Oi</h2><button type="button">Ir</button></div></Dialog>);
    expect([focus.mock.calls.length > 0, document.querySelector('.modal-card')!.scrollTop]).toEqual([true, 0]);
    focus.mockRestore();
  });
});

describe('SPEC-030: tela que quebra', () => {
  it('mostra uma saída em vez do escuro', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const Broken = (): never => { throw new Error('x'); };
    render(<Rescue><Broken /></Rescue>);
    expect(screen.getByTestId('rescue').textContent).toContain('A página rasgou');
    quiet.mockRestore();
  });
});
