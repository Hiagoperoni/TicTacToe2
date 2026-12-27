// @vitest-environment jsdom
/** Quarta rodada (SPEC-036 §9): toque duplo que não decide nada, a tinta de sempre e o que a História conta. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NO_SHEETS, simpleLoadout } from '@ttt/shared/battle';
import { progressEngine } from '@ttt/shared/progress';
import { runEngine } from '@ttt/shared/run';
import { Forecast } from '../../src/battle/Forecast';
import { Bag } from '../../src/run/Bag';
import { MapScreen } from '../../src/run/MapScreen';
import { RunEnd } from '../../src/run/RunEnd';
import { lastInk, rememberInk } from '../../src/run/progress-storage';
import { loadRun, saveRun } from '../../src/run/run-storage';
import { shopLessons } from '../../src/lessons/lessons';
import { offer, placed, shopping } from './kit';

const START = runEngine.start(1);

let now = 1_000;
beforeEach(() => {
  localStorage.clear();
  now = 1_000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const at = (id: string) => screen.getByTestId(id);
/** Toque de verdade: `detail` conta os toques; o teclado manda 0. */
const tap = (id: string) => fireEvent.click(at(id), { detail: 1 });
const none = () => undefined;

describe('toque duplo não decide nada', () => {
  it('desistir: o segundo toque imediato não apaga a história; o de propósito, sim', () => {
    const onClose = vi.fn();
    render(<MapScreen run={START} onBack={none} onChoose={none} onResume={none} onClose={onClose} />);
    tap('path-abandon');
    now += 80;
    tap('path-abandon');
    expect(onClose).not.toHaveBeenCalled();
    now += 600;
    tap('path-abandon');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('vitória: "Continuar" duas vezes não encerra nem vira a página', () => {
    const [turn, finish] = [vi.fn(), vi.fn()];
    render(<RunEnd settled={{ ...placed(START, 2, 2), stage: 'turn', sheets: { ...NO_SHEETS, straight: 2 } }} progress={progressEngine.empty} foe={{ enemy: 'espelho', rank: 'boss' }} memory={null} ink={null} onTurn={turn} onNewRun={finish} onAgain={none} onHome={none} />);
    // As folhas também são o que ela juntou.
    expect(at('run-carried').textContent).toContain('II');
    tap('run-prizes');
    now += 80;
    tap('run-turn');
    tap('run-finish');
    expect([turn.mock.calls.length, finish.mock.calls.length]).toEqual([0, 0]);
    now += 600;
    tap('run-turn');
    expect(turn).toHaveBeenCalledOnce();
  });

  it('vender: a pergunta fica à vista antes de valer', () => {
    const onSell = vi.fn();
    render(<Bag run={shopping({ loadout: simpleLoadout(['brasa'], 0) })} onMove={none} onSell={onSell} />);
    tap('sell-brasa');
    now += 80;
    tap('sell-brasa');
    expect(onSell).not.toHaveBeenCalled();
    now += 600;
    tap('sell-brasa');
    expect(onSell).toHaveBeenCalledWith('brasa');
  });
});

it('depois da vitória, sair se chama encerrar', () => {
  render(<MapScreen run={{ ...placed(START, 3, 0), stage: 'map' }} view={runEngine.view(START)} onBack={none} onChoose={none} onResume={none} onClose={none} />);
  expect(at('path-abandon').textContent).toBe('Encerrar com vitória');
  tap('path-abandon');
  expect(at('path-abandon').textContent).toContain('Sua vitória fica guardada');
});

it('tinta aberta não se escolhe sozinha: vale a última usada, até onde este caderno deixa', () => {
  const progress = { ...progressEngine.empty, notebooks: { velho: { bestInk: 2, bestPage: 0 } } } as typeof progressEngine.empty;
  expect(lastInk(progress, 'velho')).toBe(1);
  rememberInk(3);
  expect([lastInk(progress, 'velho'), lastInk(progress, 'receitas')]).toEqual([3, 1]);
});

it('save com vida 0 volta com 1', () => {
  saveRun({ ...START, life: 0 });
  expect(loadRun()?.life).toBe(1);
});

it('risco que acaba com a luta diz isso', () => {
  render(<Forecast hits={[]} lethal={false} risk={2} fatal held={null} />);
  expect(at('forecast-risk').textContent).toBe('Risco: você pode perder a luta');
});

it('loja: folhas antes de juros, e depois de comprar só se fala da bolsa', () => {
  const run = shopping({ stalls: ['plays'], offers: [offer({ kind: 'sheet', id: 'straight', to: 1 }, 3, 'plays')], loadout: simpleLoadout(['brasa'], 0) });
  const ids = (sold: number) => shopLessons(run, sold).map((l) => l.id);
  expect([ids(0), ids(1)]).toEqual([['shop', 'bag', 'sheet', 'interest', 'reroll'], ['bag']]);
});
