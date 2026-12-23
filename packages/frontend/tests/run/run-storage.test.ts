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
  it.each(['', '{', 'null', '{"version":2}', JSON.stringify({ ...runEngine.start(1), version: 2 }), JSON.stringify({ ...runEngine.start(1), gold: 'muito' })])('ignora dado inválido: %s', (raw) => {
    localStorage.setItem(KEY, raw);
    expect(loadRun()).toBeNull();
  });
});
