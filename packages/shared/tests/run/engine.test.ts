import { describe, expect, it } from 'vitest';
import { RunStateSchema } from '@ttt/shared/contracts';
import { battleEngine, techniquesWith } from '@ttt/shared/battle';
import { ENEMIES, runEngine as engine } from '@ttt/shared/run';
import { ended, shopAfter } from './helpers';

describe('SPEC-015 I1: começo', () => {
  it('sem ouro, sem poderes, na luta 1', () => {
    const run = engine.start(9);
    expect(run).toMatchObject({ fight: 1, stage: 'fight', gold: 3, loadout: { relics: [], techniques: techniquesWith(0) } });
    expect(battleEngine.start(run.loadout, engine.battleSeed(run), engine.battleConfig(run))).toMatchObject({ bossLife: ENEMIES.aprendiz.life, status: 'fighting' });
  });
});

describe('SPEC-015 §2.1: percurso', () => {
  it('cinco inimigos na ordem, cada luta com outra semente, e vitória no fim', () => {
    let run = engine.start(3);
    const seen: string[] = [];
    const seeds = new Set<number>();
    while (run.stage === 'fight') {
      seen.push(engine.enemy(run));
      seeds.add(engine.battleSeed(run));
      run = engine.settle(run, ended(run));
      if (run.stage === 'shop') run = engine.leaveShop(run);
    }
    expect([seen, seeds.size, run.stage]).toEqual([['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho'], 5, 'turn']);
  });

  it('perder encerra; luta em curso não acerta contas', () => {
    const run = engine.start(1);
    expect(engine.settle(run, ended(run, 'lost', 0)).stage).toBe('lost');
    expect(() => engine.settle(run, { ...ended(run), status: 'fighting' })).toThrow(RangeError);
    expect(() => engine.leaveShop(run)).toThrow(RangeError);
  });
});

describe('SPEC-015 I9: formato salvo', () => {
  it('ida e volta em JSON; recusa o que é inválido', () => {
    const run = shopAfter(2, { spent: { brasa: 5 } });
    expect(RunStateSchema.parse(JSON.parse(JSON.stringify(run)))).toEqual(run);
    for (const bad of [null, {}, { ...run, version: 4 }, { ...run, gold: -1 }, { ...run, fight: 0 }, { ...run, ink: 7 }, { ...run, notebook: 'novo' }]) expect(RunStateSchema.safeParse(bad).success).toBe(false);
  });
});
