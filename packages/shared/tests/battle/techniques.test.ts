import { describe, expect, it } from 'vitest';
import type { TechniqueUse } from '@ttt/shared/contracts';
import { applyTechnique } from '@ttt/shared/battle/techniques';
import { emptyCells, type GameState } from '@ttt/shared/domain';
import { TIED, TOP, mask, position } from './helpers';

const base = position({ x: { 0: TOP, 3: mask(0, 1) }, o: { 3: mask(5), 4: mask(2) }, active: 3, player: 1 });
const pieces = (g: GameState | null) => g && { x: [...g.x], o: [...g.o], macroX: g.macroX, macroO: g.macroO };
const repeat = (use: TechniqueUse, times: number): GameState | null => {
  let g: GameState | null = base;
  for (let i = 0; i < times && g !== null; i++) g = applyTechnique(g, use);
  return g;
};

describe('SPEC-014 I4: técnicas puras', () => {
  it('Inversão troca os donos e Giro anda uma casa no sentido horário', () => {
    const inverted = applyTechnique(base, { id: 'invert', board: 3 })!;
    expect([inverted.x[3], inverted.o[3]]).toEqual([mask(5), mask(0, 1)]);
    const rotated = applyTechnique(base, { id: 'rotate', board: 3 })!;
    expect([rotated.x[3], rotated.o[3]]).toEqual([mask(1, 2), mask(8)]);
  });

  it('Permuta leva peças e dono', () => {
    const g = applyTechnique(base, { id: 'swap', a: 0, b: 4 })!;
    expect([g.x[4], g.o[0], g.macroX]).toEqual([TOP, mask(2), 1 << 4]);
  });

  it.each<[TechniqueUse, number]>([
    [{ id: 'invert', board: 3 }, 2],
    [{ id: 'rotate', board: 3 }, 8],
    [{ id: 'carousel' }, 8],
    [{ id: 'swap', a: 0, b: 4 }, 2],
  ])('%o repetida %i vezes devolve as peças', (use, times) => {
    expect(pieces(repeat(use, times))).toEqual(pieces(base));
  });

  it('preserva vez, contagem, casas e o estado recebido', () => {
    const before = pieces(base);
    for (const use of [{ id: 'invert', board: 3 }, { id: 'rotate', board: 3 }, { id: 'swap', a: 0, b: 3 }] as const) {
      const g = applyTechnique(base, use)!;
      expect([g.player, g.moveCount, emptyCells(g)]).toEqual([base.player, base.moveCount, emptyCells(base)]);
    }
    expect(pieces(base)).toEqual(before);
  });
});

describe('SPEC-014 I5: alvos', () => {
  it.each<TechniqueUse>([
    { id: 'invert', board: 0 },
    { id: 'rotate', board: 0 },
    { id: 'invert', board: 8 },
    { id: 'rotate', board: 8 },
    { id: 'swap', a: 3, b: 3 },
    { id: 'swap', a: 7, b: 8 },
    { id: 'invert', board: 9 },
    { id: 'swap', a: 0, b: -1 },
    { id: 'rotate', board: 1.5 },
  ])('recusa %o', (use) => expect(applyTechnique(base, use)).toBeNull());

  it('recusa Giro que não muda nada', () => {
    const g = position({ x: { 2: mask(4) } });
    expect(applyTechnique(g, { id: 'rotate', board: 2 })).toBeNull();
  });

  it('destino resolvido libera a jogada; destino aberto fica; jogada livre continua livre', () => {
    expect(applyTechnique(base, { id: 'swap', a: 0, b: 3 })!.activeBoard).toBeNull();
    expect(applyTechnique(base, { id: 'swap', a: 0, b: 4 })!.activeBoard).toBe(3);
    const free = position({ x: { 0: TOP, 3: 1 } });
    expect(applyTechnique(free, { id: 'swap', a: 0, b: 3 })!.activeBoard).toBeNull();
    const tied = position({ x: { 1: TIED.x, 3: 1 }, o: { 1: TIED.o }, active: 3 });
    expect(applyTechnique(tied, { id: 'swap', a: 1, b: 3 })!.activeBoard).toBeNull();
  });
});
