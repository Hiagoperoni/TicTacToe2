// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { BattleState } from '@ttt/shared/contracts';
import { battleEngine } from '@ttt/shared/battle';
import { progressEngine } from '@ttt/shared/progress';
import { runEngine } from '@ttt/shared/run';
import { lastNotebook, loadProgress, rememberNotebook, saveProgress } from '../../src/run/progress-storage';
import { loadRun } from '../../src/run/run-storage';
import { useRun } from '../../src/run/use-run';

const KEY = 'ttt2:progress:v1';
beforeEach(() => localStorage.clear());

const open = () => renderHook(() => useRun()).result;
function win(session: ReturnType<typeof open>, status: 'won' | 'lost' = 'won') {
  const run = session.current.run!;
  const battle: BattleState = { ...battleEngine.start(run.loadout, 1, runEngine.battleConfig(run), run.gold), status };
  act(() => session.current.finishFight(battle));
}

describe('SPEC-018 I6: progresso salvo', () => {
  it('luta vencida conta uma vez, mesmo repetida ou reabrindo o jogo', () => {
    const session = open();
    act(() => session.current.start(1, { notebook: 'velho', ink: 1 }));
    win(session);
    win(session);
    expect([session.current.gains.pages, loadProgress().pagesRead]).toEqual([1, 1]);
    const again = open();
    expect([again.current.run!.stage, again.current.progress.pagesRead]).toEqual(['shop', 1]);
  });

  it('a vitória fica valendo antes de virar a página', () => {
    const session = open();
    act(() => session.current.start(1, { notebook: 'velho', ink: 1 }));
    for (let fight = 1; fight <= 5; fight++) {
      win(session);
      if (fight < 5) {
        act(() => session.current.advance());
        act(() => session.current.act(runEngine.leaveShop));
      }
    }
    expect([session.current.gains.ink, loadProgress().notebooks.velho]).toEqual([2, { bestInk: 1, bestPage: 0 }]);
    const again = open();
    expect(again.current.run!.stage).toBe('turn');
    act(() => again.current.turnPage());
    act(() => again.current.act(runEngine.leaveShop));
    win(again);
    expect(loadProgress()).toMatchObject({ pagesRead: 6, notebooks: { velho: { bestInk: 1, bestPage: 1 } } });
  });

  it('SPEC-021 I6: dois toques antes de a tela redesenhar compram as duas cartas', () => {
    const session = open();
    act(() => session.current.start(5, { notebook: 'velho', ink: 1 }));
    win(session);
    act(() => session.current.advance());
    const { act: shop, run } = session.current;
    act(() => {
      shop((r) => runEngine.buy(r, 2));
      shop((r) => runEngine.buy(r, 3));
      shop((r) => runEngine.buy(r, 3)); // repetido: já não vale
    });
    const uses = Object.values(session.current.run!.loadout.techniques).reduce((n, t) => n + t.uses, 0);
    expect([uses, session.current.run!.gold]).toEqual([2, run!.gold - 10]);
    act(() => {
      session.current.act(runEngine.leaveShop);
      session.current.act(runEngine.leaveShop);
    });
    expect([session.current.run!.fight, loadRun()]).toEqual([2, session.current.run]);
  });

  it('a run leva só o que estava aberto', () => {
    saveProgress({ ...progressEngine.empty, pagesRead: 6 });
    const session = open();
    act(() => session.current.start(1, { notebook: 'receitas', ink: 1 }));
    expect(session.current.run).toMatchObject({ notebook: 'receitas', relicPool: expect.arrayContaining(['miolo']), notebookPool: ['velho', 'receitas'] });
    expect(session.current.run!.relicPool).not.toContain('clipe');
  });

  it('gravar junta com o que outra aba ganhou', () => {
    saveProgress({ ...progressEngine.empty, pagesRead: 9 });
    expect(saveProgress({ ...progressEngine.empty, pagesRead: 4 }).pagesRead).toBe(9);
  });

  it.each(['', '{', 'null', '{"version":2}', '{"version":1,"pagesRead":-1,"notebooks":{}}'])('dado inválido começa do zero: %s', (raw) => {
    localStorage.setItem(KEY, raw);
    expect(loadProgress()).toEqual(progressEngine.empty);
  });

  it('lembra o último caderno, se ainda estiver aberto', () => {
    rememberNotebook('contas');
    expect([lastNotebook(progressEngine.empty), lastNotebook({ ...progressEngine.empty, pagesRead: 15 })]).toEqual(['velho', 'contas']);
  });
});
