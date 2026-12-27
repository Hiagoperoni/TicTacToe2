// @vitest-environment jsdom
/** Quarta rodada de qualidade (SPEC-036 §9): convite no meio da partida e o que a tela diz. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { translate as t } from '../../src/i18n/store';


const announcedIn = () => Array.from(screen.getByTestId('announcer').querySelectorAll('p'), (p) => p.textContent);
const ROOM = '3f2b8c1e-5d4a-4f6b-8a7c-9e0d1f2a3b4c';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('ttt2:prefs:v1', JSON.stringify({ reducedMotion: 'on', mobileInputMode: 'direct', soundEnabled: false }));
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const cell = (b: number, c: number) => document.querySelector<HTMLElement>(`.ttt-cell[data-board="${b}"][data-cell="${c}"]`)!;
const pieces = () => document.querySelectorAll('.ttt-cell .ttt-mark').length;
const invite = (hash: string) => act(() => {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
});
function match() {
  render(<App ai={new FakeAi()} />);
  click('open-classic');
  click('mode-local-2p');
  click('start-game');
  fireEvent.click(cell(4, 0));
}

describe('convite no meio da partida', () => {
  it('estragado avisa e não custa a partida', () => {
    match();
    invite('#room=abc');
    expect(screen.queryByTestId('leave-dialog')).toBeNull();
    expect(screen.getByTestId('invite-broken').textContent).toContain(t('online.failed.BAD_INVITE'));
    fireEvent.click(screen.getByText(t('online.resignNo')));
    expect([screen.queryByTestId('invite-broken'), screen.queryByTestId('game-screen') !== null, pieces()]).toEqual([null, true, 1]);
  });
  it('por cima dos Ajustes, fecha os Ajustes e pergunta à vista, com o foco em continuar', () => {
    match();
    click('game-settings-btn');
    invite(`#room=${ROOM}&tc=blitz`);
    expect(screen.getAllByRole('dialog').map((d) => d.dataset.testid)).toEqual(['leave-dialog']);
    expect(screen.getByTestId('leave-dialog').textContent).toContain(t('leave.invite'));
    expect(document.activeElement).toBe(screen.getByTestId('leave-no'));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect([screen.queryByRole('dialog'), pieces()]).toEqual([null, 1]);
  });
  it('sem partida, o link estragado vai para a tela online, sem "tentar de novo"', () => {
    render(<App ai={new FakeAi()} />);
    invite('#room=abc');
    expect(screen.getByTestId('online-failed').textContent).toBe(t('online.failed.BAD_INVITE'));
    expect(screen.queryByTestId('online-retry')).toBeNull();
  });
});

describe('tabuleiro novo', () => {
  it('o segundo toque de "Jogar" não vira lance; o teclado joga na hora', () => {
    render(<App ai={new FakeAi()} />);
    click('open-classic');
    click('mode-local-2p');
    click('start-game');
    fireEvent.click(cell(4, 4), { detail: 2 });
    expect(pieces()).toBe(0);
    fireEvent.click(cell(4, 4), { detail: 0 });
    expect(pieces()).toBe(1);
  });
  it('lance fora do lugar diz onde jogar', () => {
    match();
    const before = announcedIn().length;
    fireEvent.click(cell(8, 8));
    expect(announcedIn().slice(before).join()).toContain(t('hint.playIn', { quadrant: t('quadrant.0') }));
  });
});
