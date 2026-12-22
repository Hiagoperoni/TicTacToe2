import { describe, expect, it } from 'vitest';
import { mirrorTarget } from '@ttt/shared/battle/strike';
import { TOP, mask, position } from './helpers';

describe('SPEC-014 I8: alvo do Espelho', () => {
  it('escolhe o quadrante aberto com mais peças do jogador', () => {
    expect(mirrorTarget(position({ x: { 0: TOP, 2: mask(0), 5: mask(0, 4) }, o: { 7: mask(0, 1, 5) } }))).toBe(5);
  });
  it('no empate, o de menor índice', () => {
    expect(mirrorTarget(position({ x: { 6: mask(0, 4), 2: mask(1, 3) } }))).toBe(2);
  });
  it('sem alvo aberto com peça do jogador, devolve null', () => {
    expect(mirrorTarget(position({ x: { 0: TOP }, o: { 1: mask(0) } }))).toBeNull();
  });
});
