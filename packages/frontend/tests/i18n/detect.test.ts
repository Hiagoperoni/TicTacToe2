import { describe, expect, it } from 'vitest';
import { resolveLanguage } from '../../src/i18n/detect';

describe('SPEC-016 I5: língua do aparelho', () => {
  it.each([
    [['pt-PT'], 'pt-BR'], [['es-MX', 'en'], 'es'], [['zh-TW'], 'zh-Hans'], [['zh_CN'], 'zh-Hans'], [['iw-IL'], 'he'], [['in'], 'id'],
    [['nl', 'fr-CA'], 'fr'], [['nl'], 'en'], [[], 'en'],
  ] as const)('%j → %s', (device, expected) => {
    expect(resolveLanguage('auto', device)).toBe(expected);
  });

  it('a escolha da pessoa vence o aparelho', () => {
    expect(resolveLanguage('ja', ['pt-BR'])).toBe('ja');
  });
});
