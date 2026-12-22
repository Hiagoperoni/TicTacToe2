import { describe, expect, it } from 'vitest';
import { BATTLE_CONFIG, battleEngine, simpleLoadout } from '@ttt/shared/battle';
import { openingState } from '@ttt/shared/battle/opening';
import { bitCount } from '@ttt/shared/domain';

describe('SPEC-014 I16: abertura em disputa', () => {
  it('uma peça de cada lado por quadrante, sem dono, com jogada livre para X', () => {
    for (let seed = 0; seed < 200; seed++) {
      const g = openingState(seed, 1, 1);
      expect([...g.x].map(bitCount)).toEqual(Array(9).fill(1));
      expect([...g.o].map(bitCount)).toEqual(Array(9).fill(1));
      expect([g.macroX, g.macroO, g.macroTied, g.activeBoard, g.player, g.status]).toEqual([0, 0, 0, null, 1, 'in_progress']);
    }
  });
  it('a semente define a abertura, e cada tabuleiro da luta tem a sua', () => {
    expect(openingState(5, 1, 1)).toEqual(openingState(5, 1, 1));
    expect(openingState(5, 2, 1)).not.toEqual(openingState(5, 1, 1));
    expect(openingState(6, 1, 1)).not.toEqual(openingState(5, 1, 1));
    expect(battleEngine.start(simpleLoadout(['brasa', 'esquadro', 'cicatriz']), 5).game).toEqual(openingState(5, 1, BATTLE_CONFIG.openingPieces));
  });
  it('0 peças é o tabuleiro vazio; fora de 0 a 2 é recusado', () => {
    expect(openingState(1, 1, 0).moveCount).toBe(0);
    expect(() => openingState(1, 1, 3)).toThrow(RangeError);
  });
});
