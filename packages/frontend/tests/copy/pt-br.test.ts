import { describe, expect, it } from 'vitest';
import { COPY, QUADRANT_NAMES, pluralize, quadrantName } from '../../src/copy/pt-br';

describe('catálogo pt-BR (SPEC-007 A1)', () => {
  it('tem 9 nomes espaciais únicos, um por quadrante', () => {
    expect(QUADRANT_NAMES).toHaveLength(9);
    expect(new Set(QUADRANT_NAMES).size).toBe(9);
    expect(quadrantName(4)).toBe('central');
    expect(quadrantName(0)).toBe('canto superior esquerdo');
  });

  it('rejeita índice fora de 0..8', () => {
    expect(() => quadrantName(9)).toThrow(RangeError);
    expect(() => quadrantName(-1)).toThrow(RangeError);
    expect(() => quadrantName(1.5)).toThrow(RangeError);
  });

  it('pluraliza pela contagem', () => {
    expect(pluralize(1, 'vitória', 'vitórias')).toBe('1 vitória');
    expect(pluralize(0, 'vitória', 'vitórias')).toBe('0 vitórias');
    expect(pluralize(3, 'vitória', 'vitórias')).toBe('3 vitórias');
  });

  it('gera textos de dica espaciais e estatística legível', () => {
    expect(COPY.hint.playIn(4)).toBe('Jogue no quadrante central');
    expect(COPY.hint.sendsTo(2)).toContain('canto superior direito');
    expect(COPY.home.stats(1, 2)).toBe('1 vitória · sequência 2');
  });
});
