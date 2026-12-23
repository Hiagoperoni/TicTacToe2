// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { Reward } from '../../src/run/Reward';

afterEach(cleanup);

function view(patch: Partial<RunState>, fight = 2) {
  const props = { onShop: vi.fn(), onNewRun: vi.fn(), onHome: vi.fn() };
  const run: RunState = { ...runEngine.start(1), fight, gold: 11 };
  render(<Reward run={run} settled={{ ...run, ...patch }} {...props} />);
  return props;
}

describe('SPEC-015 I10: renda', () => {
  it('mostra cada parcela e o saldo', () => {
    const v = view({ stage: 'shop', gold: 21, lastIncome: { interest: 2, prize: 6, flawless: 2 } });
    expect(screen.getByTestId('reward').textContent).toContain('Prêmio da vitória+6Sem perder vida+2Juros (11 guardados)+2Você tem agora21');
    fireEvent.click(screen.getByTestId('to-shop'));
    expect(screen.getByTestId('story-line').textContent).toContain('Ele girava');
    expect(v.onShop).toHaveBeenCalledTimes(1);
  });
  it('SPEC-017: contra o Agiota, juros em dobro sobre o que sobrou', () => {
    view({ stage: 'shop', gold: 17, lastIncome: { interest: 2, prize: 7, flawless: 0 } }, 3);
    expect(screen.getByTestId('reward').textContent).toContain('Juros em dobro (8 guardados)+2');
  });
  it('derrota diz onde a run parou e oferece outra', () => {
    const v = view({ stage: 'lost' });
    expect(screen.getByTestId('run-lost').textContent).toContain('luta 2 de 5');
    expect(screen.getByTestId('story-line').textContent).toContain('A tinta seca');
    fireEvent.click(screen.getByTestId('run-again'));
    expect(v.onNewRun).toHaveBeenCalledTimes(1);
  });
  it('vencer a última encerra a campanha', () => {
    view({ stage: 'won' });
    expect(screen.getByTestId('run-won').textContent).toContain('Você venceu a campanha!');
  });
});
