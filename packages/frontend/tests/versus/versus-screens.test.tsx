// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { fakeVersusAi } from '../../src/mocks/fake-versus';

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('ttt2:prefs:v1', JSON.stringify({ reducedMotion: 'on', mobileInputMode: 'direct', soundEnabled: false }));
});
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const wait = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

async function until(done: () => boolean, what: string): Promise<void> {
  for (let i = 0; i < 200; i++) {
    if (done()) return;
    await wait(20);
  }
  throw new Error(`não chegou: ${what}`);
}

const status = () => screen.queryByTestId('turn-status')?.textContent;
const offer = () => screen.queryByTestId('power-offer');
const over = () => screen.queryByTestId('result-modal');

async function myTurn(): Promise<void> {
  await until(() => status() === 'Sua vez' || offer() !== null || over() !== null, 'minha vez');
}

async function playFirst(): Promise<void> {
  const cell = document.querySelector<HTMLElement>('[data-testid="versus-screen"] .ttt-quadrant[data-playable="true"] .ttt-cell:not(:disabled):not([aria-disabled="true"])')!;
  fireEvent.click(cell);
  await wait(10);
}

const start = () => {
  render(<App ai={new FakeAi()} versusAi={fakeVersusAi} />);
  click('open-classic');
  click('rules-powers');
  click('start-game');
};

describe('SPEC-032 §4: partida com poderes', () => {
  it('oferece quatro cartas no quarto turno; a escolhida vai para a mão e só vale depois', async () => {
    start();
    for (let turn = 1; turn <= 3; turn++) {
      await myTurn();
      expect(offer()).toBeNull();
      await playFirst();
    }
    await until(() => offer() !== null, 'oferta');
    expect([0, 1, 2, 3].map((i) => screen.queryByTestId(`offer-${i}`) !== null)).toEqual([true, true, true, true]);
    expect((screen.getByTestId('offer-confirm') as HTMLButtonElement).disabled || screen.getByTestId('offer-confirm').getAttribute('aria-disabled') === 'true').toBe(true);
    // Desfazer não fica preso na oferta: volta ao turno anterior, e as cartas são as mesmas depois.
    const cards = screen.getByTestId('power-offer').querySelector('[role="group"]')!.textContent;
    click('undo-btn');
    expect([offer(), status()]).toEqual([null, 'Sua vez']);
    await playFirst();
    await until(() => offer() !== null, 'oferta de novo');
    expect(screen.getByTestId('power-offer').querySelector('[role="group"]')!.textContent).toBe(cards);
    click('offer-0');
    click('offer-confirm');
    await until(() => offer() === null, 'oferta fechada');
    const card = screen.getByTestId('power-hand').querySelector('button')!;
    expect(card.getAttribute('aria-disabled')).toBe('true');
  }, 20_000);

  it('chega ao fim, com resultado e replay', async () => {
    start();
    for (let i = 0; i < 80 && over() === null; i++) {
      await myTurn();
      if (over() !== null) break;
      if (offer() !== null) {
        click('offer-1');
        click('offer-confirm');
        await until(() => offer() === null, 'oferta fechada');
        continue;
      }
      await playFirst();
    }
    expect(over()).not.toBeNull();
    click('result-replay');
    expect(screen.getByTestId('replay-screen')).toBeTruthy();
  }, 60_000);

  it('a regra normal continua abrindo a partida clássica', () => {
    render(<App ai={new FakeAi()} versusAi={fakeVersusAi} />);
    click('open-classic');
    click('start-game');
    expect(screen.queryByTestId('versus-screen')).toBeNull();
  });
});
