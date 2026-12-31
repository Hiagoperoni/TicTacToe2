// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NOTEBOOK_IDS, RELIC_IDS, type Ink, type Progress, type RunState } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { runEngine } from '@ttt/shared/run';
import { RunEnd } from '../../src/run/RunEnd';
import { placed, versus } from './kit';

const START = runEngine.start(1);

afterEach(cleanup);

function view(patch: Partial<RunState>, progress: Partial<Progress>, ink: Ink | null = null) {
  const on = { onTurn: vi.fn(), onNewRun: vi.fn(), onAgain: vi.fn(), onHome: vi.fn() };
  render(<RunEnd settled={{ ...runEngine.start(1), ...patch }} progress={{ ...progressEngine.empty, ...progress }} foe={{ enemy: 'espelho', rank: patch.stage === 'lost' ? 'minion' : 'boss' }} memory={null} ink={ink} {...on} />);
  return on;
}
const text = (id: string) => screen.getByTestId(id).textContent;
const click = (id: string) => fireEvent.click(screen.getByTestId(id));

describe('SPEC-018 I7: fim de run', () => {
  it('derrota diz onde parou, quantas páginas valeu, o que abriu e o próximo', () => {
    const on = view({ ...placed(START, 2, 1), stage: 'lost' }, { pagesRead: 6 });
    expect(text('run-lost')).toContain('etapa 3 de 3');
    expect(text('story-line')).not.toBe('');
    expect(text('pages-read')).toMatch(/\+3Total: 6Abriu: Miolo.*Abriu: Compasso.*Abriu: Caderno de Receitas/);
    expect(text('pages-read')).toContain('Próximo: Rabisco · páginas que faltam: 2');
    click('run-again');
    click('run-change');
    click('run-home');
    expect([on.onAgain.mock.calls.length, on.onNewRun.mock.calls.length, on.onHome.mock.calls.length]).toEqual([1, 1, 1]);
  });
  it('vitória garante a tinta nova e oferece encerrar ou virar a página', () => {
    const on = view({ ...versus('espelho'), stage: 'turn' }, { pagesRead: 5, notebooks: { velho: { bestInk: 1, bestPage: 0 } } }, 2);
    expect(text('run-won')).toContain('Você venceu a história!');
    // Primeiro a história; a conta e o que se abriu vêm na segunda página.
    expect(screen.queryByTestId('pages-read')).toBeNull();
    click('run-prizes');
    expect(text('pages-read')).not.toContain('Você já abriu tudo');
    expect(text('pages-read')).toMatch(/\+4.*Abriu: Caderno de Receitas.*Nova tinta: Azul/);
    click('run-turn');
    click('run-finish');
    expect([on.onTurn.mock.calls.length, on.onNewRun.mock.calls.length]).toEqual([1, 1]);
  });
  it('SPEC-021 I3: a vitória com tinta mostra as páginas a mais', () => {
    view({ ...versus('espelho'), stage: 'turn', ink: 3 }, { pagesRead: 11 }, 4);
    click('run-prizes');
    expect(text('pages-read')).toContain('+10Total: 11');
  });
  it('cair nas páginas em branco não tira a vitória e mostra o recorde', () => {
    view({ ...placed(START, 5, 2), stage: 'lost', relicPool: RELIC_IDS, notebookPool: NOTEBOOK_IDS }, { pagesRead: 100, notebooks: { velho: { bestInk: 1, bestPage: 4 } } });
    expect(text('run-lost')).toContain('Você venceu a história. Páginas em branco vencidas: 2.');
    expect(text('run-lost')).toContain('Recorde de páginas em branco: 4');
    expect(text('pages-read')).toContain('Você já abriu tudo.');
    cleanup();
    view({ ...placed(START, 3, 2), stage: 'lost' }, { pagesRead: 100, notebooks: { velho: { bestInk: 1, bestPage: 0 } } });
    expect(text('run-lost')).not.toContain('Recorde');
  });
});
