// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { loadRun, saveRun } from '../../src/run/run-storage';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const text = (id: string) => screen.getByTestId(id).textContent;

describe('SPEC-015 A3: campanha pela Home', () => {
  it('começa sem poderes contra o Aprendiz, joga, sai e pode continuar', async () => {
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    expect(screen.getByTestId('path-1').getAttribute('aria-current')).toBe('step');
    click('path-go');
    expect(text('battle-screen')).toContain('O Aprendiz');
    expect(text('battle-stage')).toBe('Luta 1 de 5');
    const free = Array.from(document.querySelectorAll<HTMLButtonElement>('.battle .ttt-cell[data-playable="true"]'));
    expect(free).toHaveLength(63);
    fireEvent.click(free[0]!);
    await waitFor(() => expect(document.querySelectorAll('.battle .ttt-cell[data-last-move="true"]')).toHaveLength(1));
    click('battle-back');
    click('path-back');
    expect(screen.queryByTestId('run-path')).toBeNull();
    expect(text('campaign-card')).toContain('Continuar');
    expect(text('campaign-card')).toContain('Luta 1 de 5');
  });

  it('retoma na loja, compra, segue para a luta 2 com o poder e grava cada passo', () => {
    const run: RunState = {
      ...runEngine.start(5), fight: 1, stage: 'shop', gold: 10, spent: {}, rerolls: 0, lastIncome: { interest: 0, prize: 8, flawless: 2, items: 0 },
      loadout: { relics: [], techniques: { invert: { uses: 0, sharp: false }, rotate: { uses: 0, sharp: false }, swap: { uses: 0, sharp: false } } },
      offers: [{ card: { kind: 'relic', id: 'brasa' }, price: 5, sold: false }],
    };
    saveRun(run);
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    click('offer-0');
    expect(loadRun()).toMatchObject({ gold: 5, loadout: { relics: [{ id: 'brasa', level: 1 }] } });
    click('leave-shop');
    expect(text('battle-screen')).toContain('O Moinho');
    expect([text('gold'), screen.getByTestId('my-brasa').getAttribute('aria-label')]).toEqual(['5', 'Brasa']);
    expect(loadRun()).toMatchObject({ fight: 2, stage: 'fight' });
  });

  it('abandonar pede confirmação', () => {
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    click('battle-back');
    click('path-abandon');
    expect(loadRun()).not.toBeNull();
    click('path-abandon');
    expect(loadRun()).toBeNull();
    expect(text('path-go')).toBe('Começar');
  });
});
