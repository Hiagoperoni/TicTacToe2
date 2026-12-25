// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { loadRun, saveRun } from '../../src/run/run-storage';
import { offer, shopping } from '../run/kit';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const text = (id: string) => screen.getByTestId(id).textContent;

describe('SPEC-015 A3: campanha pela Home', () => {
  it('começa sem poderes contra o Aprendiz, joga, sai e pode continuar', async () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    // O primeiro ponto é um lacaio do Aprendiz; só há ele, e já vem marcado.
    expect([text('map-stage'), text('map-way'), screen.getByTestId('choice-0').getAttribute('aria-checked')]).toEqual(['Etapa 1 de 3', 'Faltam 2 pontos até o chefe?', 'true']);
    click('map-about');
    expect(text('map-boss')).toContain('O Aprendiz');
    click('map-boss-close');
    click('path-go');
    expect(text('battle-screen')).toContain('O Borrão');
    expect(text('battle-stage')).toBe('Etapa 1 de 3');
    const free = Array.from(document.querySelectorAll<HTMLButtonElement>('.battle .ttt-cell[data-playable="true"]'));
    expect(free.length).toBeGreaterThan(50);
    fireEvent.click(free[0]!);
    await waitFor(() => expect(document.querySelectorAll('.battle .ttt-cell[data-last-move="true"]')).toHaveLength(1));
    click('battle-back');
    expect(text('path-go')).toBe('Voltar à luta');
    click('path-back');
    expect(screen.queryByTestId('run-path')).toBeNull();
    expect(text('campaign-card')).toContain('Continuar');
    expect(text('campaign-card')).toBe('HistóriaEtapa 1 de 3 · 3 de ouroContinuar');
  });

  it('retoma na loja, compra, volta ao mapa e entra na luta com o poder, gravando cada passo', () => {
    const run = shopping({ gold: 10, stalls: ['novelty'], offers: [offer({ kind: 'relic', id: 'brasa' }, 5)] });
    saveRun(run);
    render(<App locked={[]} ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    click('offer-0');
    expect(loadRun()).toMatchObject({ gold: 5, loadout: { relics: [{ id: 'brasa', level: 1 }] } });
    click('leave-shop');
    expect([text('map-stage'), loadRun()?.stage]).toEqual(['Etapa 2 de 3', 'map']);
    click('path-go');
    expect(document.querySelector<HTMLElement>('.battle')!.dataset.enemy).toBe(loadRun()!.map[1]!.islands[0].boss);
    expect([text('gold'), screen.getByTestId('my-brasa').getAttribute('aria-label')]).toEqual(['5', 'Brasa']);
    expect(loadRun()).toMatchObject({ place: { stage: 1, trail: [0, 1] }, stage: 'fight' });
  });

  it('abandonar pede confirmação', () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    click('path-abandon');
    expect(loadRun()).not.toBeNull();
    click('path-abandon');
    expect(loadRun()).toBeNull();
    expect(text('path-go')).toBe('Começar');
  });
});
