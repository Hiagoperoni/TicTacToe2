import { describe, expect, it } from 'vitest';
import { TranspositionTable, bytesFor } from '../../src/ai/transposition';

describe('tabela de transposição (SPEC-011 I2)', () => {
  it('guarda e devolve pela chave completa; outra chave no mesmo slot não é confundida', () => {
    const t = new TranspositionTable(4);
    t.set({ hi: 7, lo: 0x13 }, 2, 5);
    expect(t.get({ hi: 7, lo: 0x13 })).toEqual({ a: 2, b: 5 });
    expect(t.get({ hi: 8, lo: 0x13 })).toBeNull(); // mesmo slot, hi diferente
    expect(t.get({ hi: 7, lo: 0x23 })).toBeNull(); // mesmo slot (bits baixos), lo diferente
    t.set({ hi: 9, lo: 0x03 }, 1, 1); // sobrescreve o slot 3
    expect(t.get({ hi: 7, lo: 0x13 })).toBeNull();
    expect(t.hits).toBe(1);
    t.clear();
    expect(t.get({ hi: 9, lo: 0x03 })).toBeNull();
  });

  it('tamanho limitado e memória previsível', () => {
    expect(() => new TranspositionTable(3)).toThrow(RangeError);
    expect(() => new TranspositionTable(25)).toThrow(RangeError);
    expect(new TranspositionTable(10).size).toBe(1024);
    expect(bytesFor(16)).toBeLessThan(1_000_000);
  });
});
