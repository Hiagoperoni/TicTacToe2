/** Terceira rodada de qualidade (SPEC-036 §6): duas em linha, embalo da Execução e o Papel-carbono inteiro. */
import { describe, expect, it } from 'vitest';
import { battleEngine as engine, relicPower, ROW_MULT, simpleLoadout } from '@ttt/shared/battle';
import type { BattleState } from '@ttt/shared/contracts';
import { TIED, TOP, fightAt, mask } from './helpers';

const hits = (b: BattleState) => b.events.flatMap((e) => (e.type === 'bossHit' ? [e.hit] : []));
const sources = (b: BattleState, i = 0) => hits(b)[i]!.steps.map((s) => s.source);

describe('duas em linha', () => {
  const close = (x: Record<number, number>, o: Record<number, number> = {}) => engine.playMove(fightAt({ x: { ...x, 4: mask(0, 1) }, o, active: 4 }, { bossLife: 900 }), { board: 4, cell: 2 });

  it('fechar ao lado de um seu, com o terceiro aberto, vale mais', () => {
    const b = close({ 0: TOP });
    expect(sources(b)).toEqual(['base', 'row']);
    expect(hits(b)[0]!.damage).toBe(30 * (1 + ROW_MULT));
  });
  it('sem outro seu na linha, não', () => expect(sources(close({}))).toEqual(['base']));
  it('com o terceiro já do chefe, a linha morreu', () => expect(sources(close({ 0: TOP }, { 8: TOP }))).toEqual(['base']));
});

describe('a Execução não perde o que o golpe juntou', () => {
  it('fica com o maior Mult dos dois', () => {
    const at = fightAt({ x: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2 }, { bossLife: 9_000, velha: 3 }, []);
    const b = engine.playMove(at, { board: 2, cell: 2 });
    const [quadrant, execution] = hits(b);
    expect(execution!.kind).toBe('execution');
    expect(execution!.steps.at(-1)!.mult).toBeGreaterThanOrEqual(quadrant!.steps.at(-1)!.mult);
  });
});

describe('Papel-carbono copia também o que não é da conta', () => {
  it('Fita, Tesoura e as outras contam duas vezes, só à direita dele', () => {
    const [carbono, fita] = simpleLoadout(['carbono', 'fita']).relics;
    expect(relicPower([carbono!, fita!], 'fita')).toBe(2 * relicPower([fita!], 'fita'));
    expect(relicPower([fita!, carbono!], 'fita')).toBe(relicPower([fita!], 'fita'));
  });
  it('a Borracha copiada fere em dobro no empate', () => {
    const tie = (relics: ('carbono' | 'borracha')[]) =>
      engine.playMove(fightAt({ x: { 4: TIED.x & ~1 }, o: { 4: TIED.o }, active: 4 }, { bossLife: 900 }, relics), { board: 4, cell: 0 }).bossLife;
    expect(900 - tie(['carbono', 'borracha'])).toBe(2 * (900 - tie(['borracha'])));
  });
});
