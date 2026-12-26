import { describe, expect, it } from 'vitest';
import { BATTLE_CONFIG, foeMove, thinkingOf } from '@ttt/shared/battle';
import { fightAt, mask, type Position } from './helpers';

const grip = (chance: number, p: Position) => fightAt({ player: 2, ...p }, { config: { ...BATTLE_CONFIG, grip: chance } });
const LAZY = { board: 0, cell: 8 };

describe('SPEC-031 §2.2: o inimigo fecha o que está pronto', () => {
  const ready = { o: { 0: mask(0, 1) }, x: { 0: mask(3) }, active: 0 };
  it('com chance 1 fecha, com chance 0 segue a IA, e a mesma semente dá o mesmo lance', () => {
    expect(foeMove(grip(1, ready), LAZY, 5)).toEqual({ board: 0, cell: 2 });
    expect(foeMove(grip(0, ready), LAZY, 5)).toEqual(LAZY);
    expect(foeMove(grip(0.5, ready), LAZY, 5)).toEqual(foeMove(grip(0.5, ready), LAZY, 5));
  });
  it('sem quadrante pronto, ou se a IA já fecha, não mexe no lance', () => {
    expect(foeMove(grip(1, { active: 0 }), LAZY, 5)).toEqual(LAZY);
    const two = { o: { 0: mask(0, 1, 4) }, active: 0 };
    expect(foeMove(grip(1, two), { board: 0, cell: 7 }, 5)).toEqual({ board: 0, cell: 7 });
  });
  it('entre dois fechamentos, prefere o que não entrega um quadrante ao jogador', () => {
    // Fecha na 5 ou na 7; no quadrante 5 o jogador tem duas em linha.
    const fork = { o: { 0: mask(3, 4, 1) }, x: { 5: mask(0, 1) }, active: 0 };
    expect(foeMove(grip(1, fork), LAZY, 5)).toEqual({ board: 0, cell: 7 });
  });
});

describe('SPEC-031 §2.2: a segunda página pensa melhor', () => {
  it('vale o nível do tabuleiro seguinte, até o último', () => {
    const at = (boardNumber: number, turned: boolean) => thinkingOf(fightAt({}, { boardNumber, turned }));
    expect([at(1, false), at(1, true), at(3, true)]).toEqual(['casual', 'competitivo', 'competitivo']);
  });
});
