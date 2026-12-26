import { describe, expect, it } from 'vitest';
import { LANGUAGE_CODES } from '@ttt/shared/contracts';
import { variablesOf } from '../../src/i18n/format';
import { LANGUAGES } from '../../src/i18n/languages';
import type { Message, MessageKey } from '../../src/i18n/types';
import source from '../../src/locales/pt-BR.json';
import { visibleTexts } from '../../../../scripts/check-texts.mjs';

/** Frases que são mesmo iguais ao português. */
const SAME_IN: Partial<Record<string, readonly MessageKey[]>> = { es: ['replay.manual'] };
const KEYS = Object.keys(source) as MessageKey[];
const forms = (message: Message): string[] => (typeof message === 'string' ? [message] : Object.values(message).filter((v): v is string => v !== undefined));
const vars = (text: string) => [...new Set(variablesOf(text))].sort();

it('o catálogo tem as 20 línguas, uma vez cada', () => {
  expect(LANGUAGES.map((l) => l.code)).toEqual([...LANGUAGE_CODES]);
});

describe.each(LANGUAGES)('SPEC-016 I1–I4: $code', ({ code, load }) => {
  it('mesmas chaves, mesmas variáveis, nada vazio e plural completo', async () => {
    const { default: messages } = await load();
    expect(Object.keys(messages).sort()).toEqual([...KEYS].sort());
    const rules = new Intl.PluralRules(code);
    const needed = [...new Set(Array.from({ length: 1_001 }, (_, n) => rules.select(n)))];
    for (const key of KEYS) {
      const original: Message = source[key];
      const translated = messages[key];
      expect(typeof translated, key).toBe(typeof original);
      const expected = vars(typeof original === 'string' ? original : original.other);
      for (const form of forms(translated)) {
        expect(form.trim(), key).not.toBe('');
        expect(vars(form), key).toEqual(expected);
        expect(form, `${key}: algarismos 0–9`).not.toMatch(/(?![0-9])\p{Nd}/u);
      }
      if (typeof translated !== 'string') expect(Object.keys(translated), key).toEqual(expect.arrayContaining(needed));
    }
  });

  it('não sobrou frase em português', async () => {
    if (code === 'pt-BR') return;
    const { default: messages } = await load();
    // Duas palavras longas ou mais: "Menu" e "Blitz" podem ser iguais; uma frase, não.
    const phrase = (text: string) => (text.replace(/\{\w+\}/g, '').match(/\p{L}{3,}/gu) ?? []).length >= 3;
    const same = KEYS.filter((key) => forms(messages[key]).some((form) => phrase(form) && forms(source[key]).includes(form)));
    expect(same.filter((key) => !SAME_IN[code]?.includes(key))).toEqual([]);
  });
});

it('SPEC-016 I4: a verificação acha texto direto no código', () => {
  const code = `const A = () => <p title="Abrir loja">Olá mundo {'fim'} <b>{x}</b> × X</p>; const b = 'opção'; throw new Error('não vale');`;
  expect(visibleTexts('a.tsx', code).map((f: { text: string }) => f.text)).toEqual(['Abrir loja', 'Olá mundo', 'fim', 'opção']);
});
