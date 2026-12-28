// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { setLanguage } from '../../src/i18n/store';
import { FakeAi } from '../../src/mocks/fake-ai';
import { lockedModes } from '../../src/home/LockedItem';

beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  await setLanguage('pt-BR');
});
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const page = () => document.querySelector('.notebook__page--menu')!.getAttribute('data-page');

describe('SPEC-022 etapa 2: entrada', () => {
  it('a campanha é a primeira ação e abre em um toque', () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    expect(document.querySelector('.notebook button')!.getAttribute('data-testid')).toBe('campaign-card');
    // Título à vista mesmo com campanha salva, e o clássico logo depois.
    expect(Array.from(document.querySelectorAll('.notebook button'), (b) => b.getAttribute('data-testid')).slice(0, 3)).toEqual(['campaign-card', 'open-classic', 'open-online']);
    expect(screen.getByTestId('campaign-card').textContent).toContain('História');
    click('campaign-card');
    expect(screen.getByTestId('run-path')).toBeTruthy();
  });

  it.each([['classic', 'start-game'], ['online', 'online-quick'], ['puzzles', 'puzzle-train']])('%s abre a própria página e volta com o foco no lugar', (id, action) => {
    render(<App locked={[]} ai={new FakeAi()} />);
    click(`open-${id}`);
    expect(page()).toBe(id);
    expect(document.activeElement!.tagName).toBe('H2');
    expect(screen.getByTestId(action)).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(page()).toBe('menu');
    expect((document.activeElement as HTMLElement).dataset['testid']).toBe(`open-${id}`);
  });

  it('trocar o tipo de partida clássica não tira o foco do botão', () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    click('open-classic');
    screen.getByTestId('mode-local-2p').focus();
    click('mode-local-2p');
    expect((document.activeElement as HTMLElement).dataset['testid']).toBe('mode-local-2p');
    expect(screen.queryByTestId('diff-casual')).toBeNull();
  });

  it('depois de uma partida clássica, volta à mesma página', () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    click('open-classic');
    click('start-game');
    click('back-home');
    expect(page()).toBe('classic');
  });
});

describe('SPEC-022 §2.10: modos trancados', () => {
  it('com o layout novo, nenhum modo fica trancado', () => {
    render(<App ai={new FakeAi()} />);
    expect(document.querySelector('.menu-item--locked')).toBeNull();
    for (const id of ['open-classic', 'open-online', 'daily-card', 'open-puzzles']) expect(screen.getByTestId(id)).toBeTruthy();
  });

  it.each([['classic', 'Jogo clássico'], ['daily', 'Desafio do dia'], ['online', 'Online'], ['puzzles', 'Puzzles']])('%s mostra o cadeado, avisa "Em breve" e não abre', (id, name) => {
    render(<App locked={['classic', 'daily', 'online', 'puzzles']} ai={new FakeAi()} />);
    const door = screen.getByTestId(`locked-${id}`);
    expect(screen.queryByTestId(id === 'daily' ? 'daily-card' : `open-${id}`)).toBeNull();
    expect([door.getAttribute('aria-disabled'), door.tabIndex, door.textContent]).toEqual(['true', 0, `${name}, Em breve`]);
    expect([door.querySelector('.menu-item__lock') !== null, door.dataset['told']]).toEqual([true, 'false']);
    fireEvent.click(door);
    expect([page(), door.dataset['told']]).toEqual(['menu', 'true']);
    expect(screen.getByTestId('announcer').textContent).toContain(`${name}: Em breve`);
  });

  it('a campanha, as skins e os ajustes continuam abertos', () => {
    render(<App ai={new FakeAi()} />);
    for (const id of ['campaign-card', 'open-skins', 'open-settings', 'open-tutorial']) expect(screen.getByTestId(id).getAttribute('aria-disabled')).toBeNull();
  });
});

describe('SPEC-022 §2.8: nome', () => {
  it('"O Último X" em português e "The Last Cross" nas outras, no título e na capa', async () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    expect([document.title, document.querySelector('h1 .ttt-visually-hidden')!.textContent]).toEqual(['O Último X', 'O Último X']);
    expect(document.querySelector('.logo__last')).toBeNull();
    await act(async () => void (await setLanguage('ja')));
    expect([document.title, document.querySelector('h1 .ttt-visually-hidden')!.textContent]).toEqual(['The Last Cross', 'The Last Cross']);
    expect(document.querySelector('.logo__last')!.textContent).toBe('Cross');
  });
});

describe('site publicado sem servidor (docs/release/publicar-web.md)', () => {
  it('só o Online tranca, e abre quando há endereço de servidor', () => {
    expect(lockedModes({ PROD: true })).toEqual(['online']);
    expect(lockedModes({ PROD: true, VITE_ROOM_SERVER_URL: ' ' })).toEqual(['online']);
    expect(lockedModes({ PROD: true, VITE_ROOM_SERVER_URL: 'wss://sala.example' })).toEqual([]);
    expect(lockedModes({ PROD: true, VITE_ONLINE_TRANSPORT: 'mock' })).toEqual([]);
    expect(lockedModes({ PROD: false })).toEqual([]);
  });
});
