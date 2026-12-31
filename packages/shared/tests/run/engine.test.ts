import { describe, expect, it } from 'vitest';
import { RunStateSchema, type EnemyId } from '@ttt/shared/contracts';
import { battleEngine, techniquesWith } from '@ttt/shared/battle';
import { FOES, FIRST_ENEMIES, convertRun, isConsistent, pageOf, runEngine as engine, type RunFive } from '@ttt/shared/run';
import { ended, placed, shopAt } from './helpers';

describe('SPEC-015 I1: começo', () => {
  it('sem poderes, no mapa, com o primeiro lacaio à frente', () => {
    const run = engine.start(9);
    expect(run).toMatchObject({ stage: 'map', gold: 3, life: 4, healed: false, place: { stage: 0, island: 0, trail: [], branch: null }, loadout: { relics: [], techniques: techniquesWith(0) } });
    const fight = engine.choose(run, 0);
    expect(battleEngine.start(fight.loadout, engine.battleSeed(fight), engine.battleConfig(fight))).toMatchObject({ bossLife: FOES.minion.life[0], status: 'fighting' });
  });
  it('perder encerra; luta em curso não acerta contas', () => {
    const run = engine.choose(engine.start(1), 0);
    expect(engine.settle(run, ended(run, 'lost', 0)).stage).toBe('lost');
    expect(() => engine.settle(run, { ...ended(run), status: 'fighting' })).toThrow(RangeError);
  });
});

describe('SPEC-023 I9: formato salvo', () => {
  it('ida e volta em JSON; recusa o que é inválido', () => {
    const run = shopAt({ spent: { brasa: 5 } });
    expect(RunStateSchema.parse(JSON.parse(JSON.stringify(run)))).toEqual(run);
    // Antes da SPEC-027 a run salva só tinha três técnicas: continua valendo.
    const { invert, rotate, swap } = run.loadout.techniques;
    expect(RunStateSchema.parse({ ...run, loadout: { ...run.loadout, techniques: { invert, rotate, swap } } })).toEqual(run);
    for (const bad of [null, {}, { ...run, version: 5 }, { ...run, gold: -1 }, { ...run, map: [] }, { ...run, ink: 7 }, { ...run, sheets: {} }, { ...run, notebook: 'novo' }]) expect(RunStateSchema.safeParse(bad).success).toBe(false);
  });
  it('lugar que não existe no mapa é percebido', () => {
    const run = placed(engine.start(1), { stage: 1, step: 2 });
    expect(isConsistent(run)).toBe(true);
    const at = (place: object) => ({ ...run, place: { ...run.place, ...place } });
    for (const bad of [at({ trail: [0, 1] }), at({ trail: [0, 0, 0, 0, 0, 0, 0] }), at({ stage: 0, island: 1 }), at({ branch: null }), at({ island: null }), { ...run, stage: 'shop' as const }]) expect(isConsistent(bad)).toBe(false);
  });

  const five = (fight: number, stage = 'fight'): RunFive => {
    const { map: _map, place: _place, life: _life, healed: _healed, sheets: _sheets, stalls: _stalls, ...rest } = shopAt({ gold: 33, supplies: ['cola'] });
    return { ...rest, version: 5, path: FIRST_ENEMIES, fight, stage };
  };
  it('a versão 5 segue na etapa equivalente, com ouro e itens', () => {
    const opened = (fight: number, stage?: string) => {
      const run = RunStateSchema.parse(convertRun(five(fight, stage)));
      expect(isConsistent(run)).toBe(true);
      expect(run).toMatchObject({ gold: 33, supplies: ['cola'], life: 4, stage: stage === 'turn' ? 'turn' : 'map' });
      return run;
    };
    expect([1, 2, 3, 4, 5].map((n) => opened(n).place.stage)).toEqual([0, 1, 1, 2, 2]);
    expect([1, 3, 4].map((n) => opened(n, 'shop').place.stage)).toEqual([1, 2, 2]);
    expect([opened(8), opened(5, 'shop')].map(pageOf)).toEqual([3, 1]);
    expect(engine.enemy(opened(5, 'turn'))).toBe<EnemyId>('espelho');
    expect(engine.view(opened(2)).choices).toHaveLength(2);
  });
});
