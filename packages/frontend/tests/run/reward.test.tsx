// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { EnemyId, RunState } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import type { Gains } from '../../src/run/gains';
import { Reward } from '../../src/run/Reward';
import { placed, versus } from './kit';

afterEach(cleanup);

function view(patch: Partial<RunState>, enemy: EnemyId = 'moinho', gains: Gains = { pages: 1, opened: [], ink: null, memory: null }, fought = versus(enemy)) {
  const onMap = vi.fn();
  render(<Reward fought={fought} settled={{ ...fought, stage: 'map', ...patch }} progress={{ ...progressEngine.empty, pagesRead: 3 }} gains={gains} onMap={onMap} />);
  return onMap;
}
const text = () => screen.getByTestId('reward').textContent;

describe('SPEC-015 I10: renda', () => {
  it('mostra cada parcela e o saldo', () => {
    const onMap = view({ gold: 21, lastIncome: { interest: 2, prize: 6, flawless: 2, items: 0 } });
    expect(text()).toContain('Prêmio da vitória+6Sem perder vida+2Juros (11 guardados)+2Você tem agora21');
    fireEvent.click(screen.getByTestId('to-map'));
    expect(screen.getByTestId('story-line').textContent).not.toBe('');
    expect(onMap).toHaveBeenCalledTimes(1);
  });
  it('SPEC-017: contra o Agiota, juros em dobro sobre o que sobrou', () => {
    view({ gold: 17, lastIncome: { interest: 2, prize: 7, flawless: 0, items: 0 } }, 'agiota');
    expect(text()).toContain('Juros em dobro (8 guardados)+2');
  });
  it('SPEC-020: o ouro das relíquias tem linha própria', () => {
    view({ gold: 21, lastIncome: { interest: 2, prize: 6, flawless: 2, items: 3 } });
    expect(text()).toContain('Juros (8 guardados)+2Relíquias+3Você tem agora21');
  });
  it('SPEC-018: a página lida, o que abriu e o próximo', () => {
    view({ gold: 8, lastIncome: { interest: 0, prize: 8, flawless: 0, items: 0 } }, 'aprendiz', { pages: 1, opened: [{ kind: 'relic', id: 'miolo' }], ink: null, memory: null });
    expect(text()).toContain('Páginas lidas+1Total: 3Abriu: MioloFechou o quadrante central: Mult ×4Vale a partir da próxima história.Próximo: Compasso · páginas que faltam: 2');
  });
  it('SPEC-023: lacaio não paga juros e mostra o material que deixou cair', () => {
    view({ gold: 6, supplies: ['cola'], lastIncome: { interest: 0, prize: 4, flawless: 2, items: 0 } }, 'moinho', undefined, placed(versus('moinho'), 1, 1));
    expect(text()).not.toContain('Juros');
    expect(screen.getByTestId('loot').textContent).toBe(' Deixou cair: Cola');
    expect(screen.getByTestId('story-line').textContent).not.toBe('');
  });
});
