import { describe, expect, it } from 'vitest';
import { boardName, parseBoardName, parseDan, toDan } from '@ttt/shared/notation';

describe('DAN completa (SPEC-009 I1)', () => {
  it('ida e volta nas 81 casas, sem colisão', () => {
    const seen = new Set<string>();
    for (let board = 0; board < 9; board++) {
      for (let cell = 0; cell < 9; cell++) {
        const dan = toDan({ board, cell });
        seen.add(dan);
        expect(parseDan(dan)).toEqual({ board, cell });
      }
    }
    expect(seen.size).toBe(81);
  });

  it('coordenadas de referência (ADR-011 §1)', () => {
    expect(toDan({ board: 4, cell: 4 })).toBe('B2.b2');
    expect(toDan({ board: 0, cell: 8 })).toBe('A1.c3');
    expect(toDan({ board: 6, cell: 7 })).toBe('A3.b3');
    expect(toDan({ board: 2, cell: 0 })).toBe('C1.a1');
    expect(boardName(8)).toBe('C3');
    expect(parseBoardName('B3')).toBe(7);
  });

  it.each(['', 'B2b2', 'D1.a1', 'A4.a1', 'a1.A1', 'A1.a1 ', 'A1.d1'])('texto inválido %j ⇒ null', (text) => {
    expect(parseDan(text)).toBeNull();
  });
});
