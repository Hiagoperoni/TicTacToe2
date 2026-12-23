// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { loadRun, saveRun } from '../../src/run/run-storage';

const KEY = 'ttt2:run:v1';
beforeEach(() => localStorage.clear());

describe('SPEC-015 I9: salvamento', () => {
  it('ida e volta', () => {
    const run = runEngine.start(7);
    saveRun(run);
    expect(loadRun()).toEqual(run);
  });
  it('venceu a campanha e ainda não escolheu: continua salva', () => {
    const run: RunState = { ...runEngine.start(7), fight: 5, stage: 'turn' };
    saveRun(run);
    expect(loadRun()).toEqual(run);
  });
  it('run encerrada é apagada', () => {
    saveRun(runEngine.start(7));
    saveRun({ ...runEngine.start(7), stage: 'lost' });
    expect(localStorage.getItem(KEY)).toBeNull();
  });
  it('SPEC-021 I4: a run da versão 4 segue, com a tinta equivalente', () => {
    const run = runEngine.start(7);
    const inks = [1, 2, 3, 4, 5, 6].map((ink) => {
      localStorage.setItem(KEY, JSON.stringify({ ...run, version: 4, ink }));
      return loadRun()?.ink;
    });
    expect(inks).toEqual([1, 2, 2, 2, 3, 4]);
    localStorage.setItem(KEY, JSON.stringify({ ...run, version: 4, ink: 1 }));
    expect(loadRun()).toEqual(run);
  });
  it.each(['', '{', 'null', '{"version":2}', JSON.stringify({ ...runEngine.start(1), version: 2 }), JSON.stringify({ ...runEngine.start(1), gold: 'muito' })])('ignora dado inválido: %s', (raw) => {
    localStorage.setItem(KEY, raw);
    expect(loadRun()).toBeNull();
  });
});
