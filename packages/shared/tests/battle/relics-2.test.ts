import { describe, expect, it } from 'vitest';
import type { BattleState, FinishId, OwnedRelic, RelicId, RelicLevel } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine as engine } from '@ttt/shared/battle';
import { scoreHit, type HitContext } from '@ttt/shared/battle/score';
import { TOP, fightAt, mask } from './helpers';

const CTX: HitContext = { kind: 'straight', board: 1, hasDiagonal: false, ambush: false, links: 0, velha: 0, lifeLost: 0, lifeLeft: 4, neighbors: 0, purse: 0, sharp: false, repeated: false, first: false, empties: 0, closed: 1, spent: 0 };
const own = (id: RelicId, level: RelicLevel = 1, finish?: FinishId): OwnedRelic => (finish === undefined ? { id, level } : { id, level, finish });
const hit = (patch: Partial<HitContext>, ...relics: OwnedRelic[]) => scoreHit({ ...CTX, ...patch }, relics, BATTLE_CONFIG);
const levels = (id: RelicId, patch: Partial<HitContext>) => ([1, 2, 3] as const).map((n) => { const { steps } = hit(patch, own(id, n)); const last = steps[steps.length - 1]!; return [last.force, last.mult]; });
const lose = (b: BattleState, relics: readonly OwnedRelic[], shield: number) => engine.bossMove({ ...b, relics, shield, game: { ...b.game } }, { board: 2, cell: 2 });

describe('SPEC-020 I1: relíquias novas', () => {
  it.each<[RelicId, Partial<HitContext>, number[][], Partial<HitContext>]>([
    ['regua', {}, [[50, 1], [65, 1], [85, 1]], { kind: 'diagonal' }],
    ['lupa', { empties: 4 }, [[50, 1], [66, 1], [86, 1]], {}],
    ['elastico', { spent: 2 }, [[30, 5], [30, 7], [30, 11]], {}],
    ['carimbo', { repeated: true }, [[30, 3], [30, 4], [30, 6]], {}],
    ['grampeador', { closed: 2 }, [[30, 3], [30, 5], [30, 8]], { closed: 3, board: null, kind: 'execution' }],
  ])('%s age nos 3 níveis e só na sua condição', (id, when, expected, never) => {
    expect(levels(id, when)).toEqual(expected);
    expect(hit(never, own(id)).steps).toHaveLength(1);
  });

  it('Grampeador e Carimbo, na luta: o segundo quadrante, fechado do mesmo jeito', () => {
    const first = engine.playMove(fightAt({ x: { 4: mask(0, 1), 5: mask(0, 1) }, active: 4 }, { bossLife: 5_000 }, ['carimbo', 'grampeador']), { board: 4, cell: 2 });
    const second = engine.playMove({ ...first, relics: first.relics, game: { ...first.game, player: 1, activeBoard: 5 } }, { board: 5, cell: 2 });
    const sources = (b: BattleState) => b.events.flatMap((e) => (e.type === 'bossHit' ? e.hit.steps.map((s) => s.source) : []));
    expect(sources(first)).toEqual(['base']);
    expect(sources(second)).toEqual(expect.arrayContaining(['carimbo', 'grampeador']));
  });

  it('a luta conta casas vazias e técnicas usadas', () => {
    const start = fightAt({ x: { 4: mask(0, 1), 7: mask(0) }, o: { 4: mask(5) }, active: 4 }, {}, ['lupa', 'elastico']);
    const b = engine.playMove(engine.useTechnique(start, { id: 'rotate', board: 7 }), { board: 4, cell: 2 });
    const event = b.events.find((e) => e.type === 'bossHit');
    // 5 casas vazias × 5 de Força; 1 técnica × 2 de Mult.
    expect(event?.type === 'bossHit' && event.hit.steps.map((s) => [s.source, s.force, s.mult])).toEqual([['base', 30, 1], ['lupa', 55, 1], ['elastico', 55, 3]]);
  });
});

describe('SPEC-020 I2: Fita Adesiva', () => {
  const boss = fightAt({ o: { 2: mask(0, 1) }, active: 2, player: 2 });
  it('a luta começa com o que o nível segura', () => {
    const at = (level: RelicLevel) => engine.start({ relics: [own('fita', level)], techniques: boss.techniques }, 1).shield;
    expect([at(1), at(2), at(3), boss.shield]).toEqual([3, 4, 5, 0]);
  });
  it('segura ponto a ponto e avisa; sem sobra, a vida cai', () => {
    const held = lose(boss, [own('fita')], 1);
    expect([held.playerLife, held.shield, held.events.map((e) => e.type)]).toEqual([4, 0, ['blocked']]);
    expect(lose(boss, [own('fita')], 0).playerLife).toBe(3);
    const line = lose(fightAt({ o: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2, player: 2 }), [own('fita')], 2);
    // Quadrante (1) e linha (3): segura 2 dos 4.
    expect([line.playerLife, line.shield, line.boardNumber]).toEqual([2, 0, 2]);
  });
});

describe('SPEC-020 I3: acabamentos na conta', () => {
  it('Verniz e Purpurina agem logo depois da sua relíquia, em todo golpe', () => {
    const { steps, damage } = hit({ board: 0 }, own('esquadro', 1, 'verniz'), own('cantoneira', 1, 'purpurina'));
    expect(steps.map((s) => [s.source, s.force, s.mult])).toEqual([['base', 30, 1], ['verniz', 40, 1], ['cantoneira', 40, 2], ['purpurina', 40, 3]]);
    expect(damage).toBe(120);
  });
  it('Papel Vegetal não ocupa espaço; os outros, sim', () => {
    const four = (finish: FinishId) => () => engine.start({ relics: [own('esquadro'), own('brasa'), own('lupa'), own('regua', 1, finish)], techniques: fightAt({}).techniques }, 1);
    expect(four('vegetal')).not.toThrow();
    expect(four('verniz')).toThrow(RangeError);
  });
});
