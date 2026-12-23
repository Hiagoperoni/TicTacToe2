/** Texto final (SPEC-016 §2.3): escolhe a forma do plural por `n` e preenche as variáveis. */

import type { LanguageCode } from '@ttt/shared/contracts';
import type { Message, Messages, MessageValues, Translate } from './types';

const VARIABLE = /\{(\w+)\}/g;
/** Conta ou número com sinal: `30×2`, `+4`, `−1`, `90°`. */
const SUM = /[+−×]?\d+(?:[×/+.]\d+)*[°%]?/g;
const RTL: ReadonlySet<LanguageCode> = new Set(['ar', 'fa', 'he']);
/** Sem isto, a escrita da direita para a esquerda mostraria `2×30` e `4+` (§2.4). */
const isolate = (text: string): string => text.replace(SUM, '\u2066$&\u2069');

export const variablesOf = (text: string): string[] => Array.from(text.matchAll(VARIABLE), (m) => m[1]!);

function pick(message: Message, values: MessageValues, rules: Intl.PluralRules): string {
  if (typeof message === 'string') return message;
  const n = Number(values['n']);
  // `zero` vale para o 0 exato, mesmo em línguas cuja regra o trata como singular.
  if (n === 0 && message.zero !== undefined) return message.zero;
  return message[rules.select(n)] ?? message.other;
}

export function createTranslate(messages: Messages, language: LanguageCode, strict = !import.meta.env.PROD): Translate {
  const rules = new Intl.PluralRules(language);
  const finish = RTL.has(language) ? isolate : (text: string) => text;
  return (key, values = {}) =>
    finish(pick(messages[key], values, rules).replace(VARIABLE, (whole, name: string) => {
      const value = values[name];
      if (value !== undefined) return String(value);
      if (strict) throw new Error(`texto ${key} (${language}) sem a variável ${name}`);
      return whole;
    }));
}
