import { describe, expect, it } from 'vitest';
import source from '../../src/locales/pt-BR.json';
import { createTranslate } from '../../src/i18n/format';
import { quadrantName, relicName, relicText } from '../../src/i18n/names';
import type { Messages } from '../../src/i18n/types';

const t = createTranslate(source, 'pt-BR');

describe('SPEC-016 §2.3: formato dos textos', () => {
  it('preenche variáveis e escolhe o plural', () => {
    expect(t('hint.playIn', { quadrant: quadrantName(t, 4) })).toBe('Jogue no quadrante: central');
    expect([0, 1, 3].map((n) => t('home.stats', { n, streak: 2 }))).toEqual(['0 vitórias · sequência 2', '1 vitória · sequência 2', '3 vitórias · sequência 2']);
  });

  it('usa as formas da língua: russo e árabe', () => {
    const forms = { zero: '0', one: 'one', two: 'two', few: 'few', many: 'many', other: 'other' };
    const messages = { ...source, 'puzzles.moves': forms } as Messages;
    const all = (code: 'ru' | 'ar', ns: number[]) => ns.map((n) => createTranslate(messages, code)('puzzles.moves', { n }));
    expect(all('ru', [1, 2, 5, 21])).toEqual(['one', 'few', 'many', 'one']);
    expect(all('ar', [0, 1, 2, 3, 11, 100])).toEqual(['\u20660\u2069', 'one', 'two', 'few', 'many', 'other']);
  });

  it('variável faltando: erro no desenvolvimento, marcador visível em produção', () => {
    expect(() => t('hint.playIn')).toThrow(/quadrant/);
    expect(createTranslate(source, 'pt-BR', false)('hint.playIn')).toContain('{quadrant}');
  });

  it('nomes de quadrante e relíquia', () => {
    expect(new Set(Array.from({ length: 9 }, (_, b) => quadrantName(t, b))).size).toBe(9);
    expect(() => quadrantName(t, 9)).toThrow(RangeError);
    expect([relicName(t, { id: 'brasa', level: 1 }), relicName(t, { id: 'brasa', level: 3 })]).toEqual(['Brasa', 'Brasa III']);
    expect(relicText(t, { id: 'esquadro', level: 2 })).toBe('Fechou com diagonal: +6 Mult');
  });
});
