// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { loadRun, saveRun } from '../../src/run/run-storage';
import { versus } from './kit';

const KEY = 'ttt2:run:v1';
beforeEach(() => localStorage.clear());

describe('SPEC-015 I9: salvamento', () => {
  it('ida e volta', () => {
    const run = runEngine.start(7);
    saveRun(run);
    expect(loadRun()).toEqual(run);
  });
  it('venceu a campanha e ainda não escolheu: continua salva', () => {
    const run: RunState = { ...versus('espelho', runEngine.start(7)), stage: 'turn' };
    saveRun(run);
    expect(loadRun()).toEqual(run);
  });
  it('run encerrada é apagada', () => {
    saveRun(runEngine.start(7));
    saveRun({ ...runEngine.start(7), stage: 'lost' });
    expect(localStorage.getItem(KEY)).toBeNull();
  });
  /** Como a run ficava salva antes do mapa. */
  const five = (patch: object) => {
    const { map: _map, place: _place, life: _life, healed: _healed, sheets: _sheets, stalls: _stalls, ...rest } = runEngine.start(7);
    return JSON.stringify({ ...rest, version: 5, path: ['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho'], fight: 1, stage: 'fight', ...patch });
  };
  it('SPEC-021 I4: a run da versão 4 segue, com a tinta equivalente', () => {
    const inks = [1, 2, 3, 4, 5, 6].map((ink) => {
      localStorage.setItem(KEY, five({ version: 4, ink }));
      return loadRun()?.ink;
    });
    expect(inks).toEqual([1, 2, 2, 2, 3, 4]);
  });
  it('SPEC-023: a run da versão 5 cai na etapa equivalente do mapa, com ouro e itens', () => {
    const offers = [{ card: { kind: 'relic', id: 'lupa' }, price: 5, sold: false }];
    const cases = [{ fight: 1 }, { fight: 1, stage: 'shop', offers }, { fight: 3 }, { fight: 4 }, { fight: 5 }, { fight: 7 }, { fight: 5, stage: 'turn' }].map((patch) => {
      localStorage.setItem(KEY, five({ gold: 9, supplies: ['cola'], ...patch }));
      const run = loadRun();
      return [run?.version, run?.place.stage, run?.stage, run?.gold, run?.supplies.join()];
    });
    expect(cases).toEqual([[0, 'map'], [1, 'map'], [1, 'map'], [2, 'map'], [2, 'map'], [4, 'map'], [2, 'turn']].map(([at, stage]) => [6, at, stage, 9, 'cola']));
  });
  it('um lugar que não existe no mapa é ignorado', () => {
    const run = runEngine.start(7);
    localStorage.setItem(KEY, JSON.stringify({ ...run, place: { stage: 0, island: 0, trail: [1, 1], branch: null } }));
    expect(loadRun()).toBeNull();
  });
  it.each(['', '{', 'null', '{"version":2}', JSON.stringify({ ...runEngine.start(1), version: 2 }), JSON.stringify({ ...runEngine.start(1), gold: 'muito' })])('ignora dado inválido: %s', (raw) => {
    localStorage.setItem(KEY, raw);
    expect(loadRun()).toBeNull();
  });
});
