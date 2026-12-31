import { describe, expect, it } from 'vitest';
import { ENEMY_IDS, type Branch, type EnemyId, type MapStage, type RunState } from '@ttt/shared/contracts';
import { foeOf } from '@ttt/shared/run/foes';
import { ENEMIES, FIRST_ENEMIES, FOES, RISK, STAGE_BOSSES, isConsistent, nodeOf, pageOf, pagesWon, runEngine as engine } from '@ttt/shared/run';
import { BOSS_STEP, atBoss, ended, placed } from './helpers';

const seeds = Array.from({ length: 300 }, (_, i) => i);
const mapOf = (seed: number, pool: readonly EnemyId[] = ENEMY_IDS, fresh: readonly EnemyId[] = []) => engine.start(seed, { enemyPool: pool, fresh }).map;
const bosses = (stage: MapStage) => stage.islands.map((i) => i.boss);

describe('SPEC-023 I1: o mapa', () => {
  it('três etapas de luta, loja, chefe e loja, sem desvio; a última acaba no chefe (SPEC-038)', () => {
    for (const seed of seeds) {
      const map = mapOf(seed);
      const way = map.map(({ islands }) => islands.map(({ steps }) => steps.map((s) => s.map((n) => (n.kind === 'shop' ? 'shop' : n.rank)).join('/')).join(' ')));
      const [first, second, last] = way;
      expect([new Set(first), new Set(second), new Set(last)]).toEqual([new Set(['minion shop boss shop']), new Set(['minion shop boss shop']), new Set(['elite shop boss'])]);
      map.forEach((stage, n) => bosses(stage).forEach((id) => expect(STAGE_BOSSES[n]).toContain(id)));
    }
  });
  it('mesma semente, mesmo mapa; as duas ilhas são diferentes, uma calma e uma perigosa, dos dois lados', () => {
    const firsts = new Set<string>();
    for (const seed of seeds) {
      const map = mapOf(seed);
      expect(mapOf(seed)).toEqual(map);
      for (const { islands, locked } of map.slice(1)) {
        expect([new Set(islands.map((i) => i.boss)).size, islands.map((i) => i.risk).sort(), locked]).toEqual([2, ['calm', 'dangerous'], null]);
        firsts.add(islands[0].risk);
      }
    }
    expect(firsts.size).toBe(2);
    expect(new Set(seeds.flatMap((s) => bosses(mapOf(s)[1]!)))).toEqual(new Set(STAGE_BOSSES[1]));
  });
  it('só entra chefe aberto; o fechado aparece coberto, e sempre há uma ilha livre', () => {
    for (const seed of seeds) {
      const [, second, last] = mapOf(seed, FIRST_ENEMIES);
      bosses(second!).forEach((id) => expect(FIRST_ENEMIES).toContain(id));
      expect([bosses(last!), last!.locked, last!.islands[0].risk]).toEqual([['espelho'], 'autor', 'calm']);
      expect(['gato', 'meia']).toContain(mapOf(seed, FIRST_ENEMIES)[0]!.locked);
    }
  });
  it('o recém-aberto vem com certeza', () => {
    for (const seed of seeds) {
      const map = mapOf(seed, ENEMY_IDS, ['traca', 'professora']);
      expect(new Set(bosses(map[1]!))).toEqual(new Set(['traca', 'professora']));
    }
  });
});

/** Joga a campanha inteira vencendo tudo, com a mesma opção em todo desvio. */
function walk(seed: number, branch: Branch, seen: (run: RunState) => void = () => undefined): RunState {
  let run = engine.start(seed, { enemyPool: ENEMY_IDS });
  while (run.stage !== 'turn') {
    seen(run);
    if (run.stage === 'map') run = engine.choose(run, engine.view(run).choices.length === 2 ? branch : 0);
    else if (run.stage === 'shop') run = engine.leaveShop(run);
    else run = engine.settle(run, ended(run));
  }
  return run;
}

describe('SPEC-023 I2 e I3: o que se vê e se escolhe', () => {
  it('nunca mais de duas opções, e só dentro do mapa', () => {
    for (const branch of [0, 1] as const)
      walk(5, branch, (run) => {
        const { choices, visited, stepsToBoss } = engine.view(run);
        expect(choices.length === 0).toBe(run.stage !== 'map');
        expect(choices.length).toBeLessThanOrEqual(2);
        expect(visited).toHaveLength(run.place.trail.length + (run.stage === 'map' ? 0 : 1));
        const { stage, trail } = run.place;
        const left = BOSS_STEP[stage]! - trail.length;
        expect(stepsToBoss).toBe(run.place.island === null || left < 0 ? null : left);
        expect(isConsistent(run)).toBe(true);
      });
  });
  it('são 6 lutas e 5 lojas', () => {
    const count = (branch: Branch) => {
      const kinds: string[] = [];
      walk(5, branch, (run) => run.stage !== 'map' && kinds.push(run.stage));
      return [kinds.filter((k) => k === 'fight').length, kinds.filter((k) => k === 'shop').length];
    };
    expect([count(0), count(1)]).toEqual([[6, 5], [6, 5]]);
  });
  it('a loja prometida no mapa é a que abre', () => {
    for (const seed of seeds) {
      const run = placed(engine.start(seed), { stage: 3, step: 1, branch: null });
      const [fight, shop] = engine.view(run).choices;
      expect([fight!.kind, shop!.kind]).toEqual(['fight', 'shop']);
      expect(engine.choose(run, 1).stalls).toEqual(shop!.kind === 'shop' && shop!.stalls);
    }
  });
  it('o lacaio do desvio entrega o ouro e o material que prometeu', () => {
    const run = placed(engine.start(3), { stage: 3, step: 1, branch: null });
    const promised = engine.view(run).choices[0]!;
    const fight = engine.choose(run, 0);
    const paid = engine.settle(fight, ended(fight));
    expect(promised).toMatchObject({ kind: 'fight', rank: 'minion', prize: 9, life: engine.battleConfig(fight).bossLife });
    expect(promised.kind === 'fight' && promised.loot).toBe(paid.supplies[0]);
    expect([paid.gold - fight.gold, paid.supplies.length, paid.lastIncome!.interest]).toEqual([9, 1, 0]);
    // Custa uma loja: em troca, devolve 1 de vida, sem passar do máximo.
    const life = (now: number) => { const f = { ...fight, life: now }; return engine.settle(f, { ...ended(f), playerLife: now }).life; };
    expect([life(2), life(engine.rules(run).playerLife)]).toEqual([3, engine.rules(run).playerLife]);
    expect(engine.view(engine.start(3)).choices[0]).toMatchObject({ loot: null });
  });
  it('opção ou ação fora de hora é ilegal', () => {
    const run = engine.start(1);
    expect(() => engine.choose(run, 1)).toThrow(RangeError);
    expect(() => engine.leaveShop(run)).toThrow(RangeError);
    expect(() => engine.choose(engine.choose(run, 0), 0)).toThrow(RangeError);
    expect(() => engine.battleConfig(run)).toThrow(RangeError);
  });
  it('cada ponto tem a sua semente de luta', () => {
    const all: number[] = [];
    walk(2, 0, (run) => run.stage === 'fight' && all.push(engine.battleSeed(run)));
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('SPEC-023 I4: lacaio e miniboss', () => {
  const start = engine.start(1, { enemyPool: ENEMY_IDS });
  /** A mesma etapa com a ilha do chefe pedido. */
  const facing = (boss: EnemyId, stage = 1): RunState => {
    const seed = seeds.find((s) => bosses(mapOf(s)[stage]!).includes(boss))!;
    const run = engine.start(seed, { enemyPool: ENEMY_IDS });
    return placed(run, { stage, step: 0, island: bosses(run.map[stage]!).indexOf(boss) as Branch });
  };
  it('lacaio não tem golpe e abre com vantagem do jogador', () => {
    for (const boss of STAGE_BOSSES[1]!) {
      const c = engine.battleConfig(facing(boss));
      expect([c.phases[0]!.strike, c.greed, c.repeatDivisor, c.headStart, c.bossLife]).toEqual(['none', null, 1, FOES.minion.headStart[1], FOES.minion.life[1]]);
    }
  });
  it('miniboss tem o golpe do chefe, 2 turnos mais lento, ou metade da regra dele', () => {
    for (const boss of STAGE_BOSSES[2]!) {
      const c = engine.battleConfig(facing(boss, 2));
      const real = ENEMIES[boss].phases[0]!;
      expect([c.phases[0]!.strike, c.phases[0]!.strikeEvery]).toEqual([real.strike, real.strike === 'none' ? 0 : real.strikeEvery + 2]);
    }
    // Campanha salva antes da SPEC-038 ainda tem miniboss na etapa 2.
    const old = (boss: EnemyId) => foeOf(facing(boss), { kind: 'fight', rank: 'elite', enemy: boss });
    expect(old('agiota').greed).toEqual({ steal: 1, brokeDamage: 0 });
    expect(old('professora').repeatDivisor).toBe(1.25);
  });
  it('ilha perigosa: chefe com 20% mais vida e 6 de ouro a mais no miniboss (2 na calma), ou no chefe onde não há um', () => {
    const [calm, hot] = (['calm', 'dangerous'] as const).map((risk) => start.map[1]!.islands.findIndex((i) => i.risk === risk) as Branch);
    const life = (island: Branch) => engine.battleConfig(atBoss(start, 1, island)).bossLife / ENEMIES[start.map[1]!.islands[island]!.boss].life;
    expect([life(calm!), life(hot!)]).toEqual([1, RISK.dangerous.life]);
    const prize = (stage: number, risk: 'calm' | 'dangerous', step: number) => {
      const run = placed(start, { stage, step, island: start.map[stage]!.islands.findIndex((i) => i.risk === risk) as Branch });
      return engine.settle(run, ended(run)).lastIncome!.prize;
    };
    const all = (stage: number) => [0, 2].flatMap((step) => [prize(stage, 'calm', step), prize(stage, 'dangerous', step)]);
    expect([all(1), all(2)]).toEqual([[5, 5, 10, 14], [10, 14, 8, 8]]);
    const first = Array.from({ length: 40 }, (_, i) => engine.start(i + 1, { enemyPool: ['aprendiz', 'gato', 'moinho', 'espelho'] })).find((r) => r.map[0]!.islands.length === 2)!;
    const hotFirst = first.map[0]!.islands.findIndex((i) => i.risk === 'dangerous') as Branch;
    const boss = placed(first, { stage: 0, step: 2, island: hotFirst });
    expect(engine.settle(boss, ended(boss)).lastIncome!.prize).toBe(14);
  });
});

describe('SPEC-023 I6: vida', () => {
  it('o dano fica dentro da ilha e some na seguinte', () => {
    let run = placed(engine.start(1), { stage: 1, step: 0 });
    run = engine.settle(run, ended(run, 'won', 2));
    expect([run.life, run.stage]).toEqual([2, 'map']);
    run = engine.choose(engine.leaveShop(engine.choose(run, 0)), 0);
    expect(engine.battleConfig(run)).toMatchObject({ startLife: 2, playerLife: 4 });
    const shop = placed(run, { stage: 1, step: 3 });
    expect(engine.leaveShop({ ...shop, healed: true })).toMatchObject({ life: 4, healed: false, place: { stage: 2, trail: [], branch: null } });
  });
  it('sem perder vida NESTA luta, o bônus vem mesmo para quem entrou ferido', () => {
    const run = { ...atBoss(engine.start(1), 0), life: 2 };
    expect(engine.settle(run, ended(run)).lastIncome!.flawless).toBe(2);
    expect(engine.settle(run, ended(run, 'won', 1)).lastIncome!.flawless).toBe(0);
  });
  it('o Café empresta vida só para a luta', () => {
    const run: RunState = { ...placed(engine.start(1), { stage: 1, step: 0 }), life: 2, supplies: ['cafe'] };
    expect(engine.battleConfig(run)).toMatchObject({ startLife: 3, playerLife: 5 });
    expect(engine.settle(run, ended(run, 'won', 3)).life).toBe(2);
  });
});

describe('SPEC-018 I5: páginas em branco', () => {
  const page = (n: number, seed = 1, pool: readonly EnemyId[] = FIRST_ENEMIES) => atBoss(engine.start(seed, { enemyPool: pool }), 2 + n);
  it('vencer o último chefe para na escolha: encerrar ou seguir para a loja da página', () => {
    const boss = { ...atBoss(engine.start(1), 2), gold: 10 };
    const run = engine.settle(boss, ended(boss));
    expect(run).toMatchObject({ stage: 'turn', offers: [], lastIncome: { interest: 2, prize: 8, flawless: 2 }, gold: 22 });
    expect([engine.finish(run).stage, engine.enemy(run), pagesWon(run)]).toEqual(['won', 'espelho', 4]);
    const next = engine.turnPage({ ...run, life: 1 });
    expect([next.stage, next.life, pageOf(next), engine.view(next).choices[0]!.kind]).toEqual(['map', 4, 1, 'shop']);
    for (const act of [engine.finish, engine.turnPage]) expect(() => act(next)).toThrow(RangeError);
  });
  it('vida cresce 40% por página; a tinta soma; golpe a cada 3 páginas mais cedo', () => {
    const lives = [1, 2, 3].map((n) => engine.battleConfig(page(n)).bossLife);
    expect(lives[1]! / lives[0]!).toBeCloseTo(1.4, 2);
    expect(lives[2]! / lives[1]!).toBeCloseTo(1.4, 2);
    const find = (n: number) => seeds.find((s) => engine.enemy(page(n, s)) === 'moinho')!;
    expect([2, 3, 6, 30].map((n) => engine.battleConfig(page(n, find(n))).phases[0]!.strikeEvery)).toEqual([4, 3, 2, 2]);
  });
  it('mesma sequência para a semente; nunca os da primeira etapa nem o mesmo duas vezes seguidas', () => {
    const all = new Set<EnemyId>();
    for (const seed of seeds.slice(0, 50)) {
      const seq = Array.from({ length: 10 }, (_, i) => engine.enemy(page(i + 1, seed, ENEMY_IDS)));
      seq.forEach((id, i) => expect(id).not.toBe(seq[i - 1]));
      seq.forEach((id) => all.add(id));
    }
    expect(all).toEqual(new Set(ENEMY_IDS.filter((id) => !STAGE_BOSSES[0]!.includes(id))));
  });
  it('nenhuma luta tem nó inexistente', () => expect(nodeOf(page(7))).toMatchObject({ rank: 'boss' }));
});
