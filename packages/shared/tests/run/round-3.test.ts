/** Falhas achadas pelos testadores na terceira rodada (SPEC-030 §2.9). */
import { describe, expect, it } from 'vitest';
import { runEngine as engine } from '@ttt/shared/run';
import { stallCards } from '@ttt/shared/run/stalls';
import { placed } from './helpers';

describe('SPEC-030: o mapa mostra a vida de verdade', () => {
  it('com a Folha de Rascunho na bolsa, a vida do mapa é a da luta', () => {
    for (const stage of [0, 1, 2]) {
      const run = { ...placed(engine.start(7), { stage, step: 0, branch: null }), supplies: ['rascunho' as const] };
      engine.view(run).choices.forEach((choice, i) => {
        if (choice.kind === 'fight') expect(choice.life).toBe(engine.battleConfig(engine.choose(run, i as 0 | 1)).bossLife);
      });
    }
  });
});

describe('SPEC-030: a última loja', () => {
  it('não vende melhoria do que só rende ouro', () => {
    const run = engine.start(7);
    const boss = run.map[2]!.islands[0]!.steps.length - 1;
    const last = placed({ ...run, loadout: { ...run.loadout, relics: [{ id: 'bilhete', level: 1 }] } }, { stage: 2, step: boss - 1, branch: 0 });
    expect(stallCards(last, 'level').some((c) => c.kind === 'upgrade' && c.id === 'bilhete')).toBe(false);
  });
});
