/** Língua a usar (SPEC-016 §2.2): a escolhida ou a primeira do aparelho que existir. */

import { LANGUAGE_CODES, type LanguageChoice, type LanguageCode } from '@ttt/shared/contracts';

/** Base da etiqueta do aparelho → código do catálogo. `iw` e `in` são códigos antigos. */
const BASES: ReadonlyMap<string, LanguageCode> = new Map([
  ...LANGUAGE_CODES.map((code) => [code.split('-')[0]!, code] as const),
  ['iw', 'he'],
  ['in', 'id'],
]);

export const FALLBACK_LANGUAGE: LanguageCode = 'en';

export function resolveLanguage(choice: LanguageChoice, device: readonly string[]): LanguageCode {
  if (choice !== 'auto') return choice;
  for (const tag of device) {
    const found = BASES.get(tag.toLowerCase().split(/[-_]/)[0]!);
    if (found !== undefined) return found;
  }
  return FALLBACK_LANGUAGE;
}

export function deviceLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages ?? [navigator.language];
}
