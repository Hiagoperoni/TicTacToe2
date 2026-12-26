import { describe, expect, it } from 'vitest';
import type { BattleConfig } from '@ttt/shared/contracts';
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

describe('SPEC-023 §2.3: abertura com vantagem', () => {
  it('uma peça a mais do jogador só nos quadrantes pedidos, sem trinca pronta', () => {
    for (let seed = 0; seed < 100; seed++) {
      const g = openingState(seed, 1, 1, 4);
      expect([...g.x].map(bitCount).sort()).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2]);
      expect([[...g.o].map(bitCount), g.macroX]).toEqual([Array(9).fill(1), 0]);
    }
  });
});

describe('SPEC-023 §2.4 e §2.6: como a luta começa', () => {
  const start = (patch: Partial<BattleConfig>) => battleEngine.start(simpleLoadout([]), 5, { ...BATTLE_CONFIG, ...patch });
  it('entra com a vida que restou; o dano levado antes conta para a Cicatriz', () => {
    expect(start({ startLife: 2 })).toMatchObject({ playerLife: 2, config: { playerLife: 4 } });
  });
  it('Corrente firme: o elo espera o primeiro quadrante; depois, a corrente zera como sempre', () => {
    const b = start({ startChain: 1 });
    const open = { board: 4, cell: [0, 1, 2, 3, 4, 5, 6, 7, 8].find((c) => ((b.game.x[4]! | b.game.o[4]!) >> c) % 2 === 0)! };
    expect([b.chain, battleEngine.playMove(b, open).chain, battleEngine.playMove({ ...b, lastKind: 'straight' }, open).chain]).toEqual([1, 1, 0]);
  });
});
