// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { RunState } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { runEngine } from '@ttt/shared/run';
import type { Gains } from '../../src/run/gains';
import { Reward } from '../../src/run/Reward';

afterEach(cleanup);

function view(patch: Partial<RunState>, fight = 2, gains: Gains = { pages: 1, opened: [], ink: null }) {
  const onShop = vi.fn();
  render(<Reward settled={{ ...runEngine.start(1), fight, stage: 'shop', ...patch }} progress={{ ...progressEngine.empty, pagesRead: 3 }} gains={gains} onShop={onShop} />);
  return onShop;
}
const text = () => screen.getByTestId('reward').textContent;

describe('SPEC-015 I10: renda', () => {
  it('mostra cada parcela e o saldo', () => {
    const onShop = view({ gold: 21, lastIncome: { interest: 2, prize: 6, flawless: 2, items: 0 } });
    expect(text()).toContain('Prêmio da vitória+6Sem perder vida+2Juros (11 guardados)+2Você tem agora21');
    fireEvent.click(screen.getByTestId('to-shop'));
    expect(screen.getByTestId('story-line').textContent).toContain('Ele girava');
    expect(onShop).toHaveBeenCalledTimes(1);
  });
  it('SPEC-017: contra o Agiota, juros em dobro sobre o que sobrou', () => {
    view({ gold: 17, lastIncome: { interest: 2, prize: 7, flawless: 0, items: 0 } }, 3);
    expect(text()).toContain('Juros em dobro (8 guardados)+2');
  });
  it('SPEC-020: o ouro das relíquias tem linha própria', () => {
    view({ gold: 21, lastIncome: { interest: 2, prize: 6, flawless: 2, items: 3 } });
    expect(text()).toContain('Juros (8 guardados)+2Relíquias+3Você tem agora21');
  });
  it('SPEC-018: a página lida, o que abriu e o próximo', () => {
    view({ gold: 8, lastIncome: { interest: 0, prize: 8, flawless: 0, items: 0 } }, 1, { pages: 1, opened: [{ kind: 'relic', id: 'miolo' }], ink: null });
    expect(text()).toContain('Páginas lidas+1Total: 3Abriu: MioloVale a partir da próxima campanha.Próximo: Caderno de Receitas · páginas que faltam: 3');
  });
});
