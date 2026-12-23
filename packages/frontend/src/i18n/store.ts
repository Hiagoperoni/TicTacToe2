/**
 * Língua em uso (SPEC-016 §2.2), fora do React: `translate` serve a quem não é
 * componente e `useT` (ver `use-i18n.ts`) redesenha a tela na troca.
 */

import type { LanguageChoice, LanguageCode } from '@ttt/shared/contracts';
import { FALLBACK_LANGUAGE, deviceLanguages, resolveLanguage } from './detect';
import { createTranslate } from './format';
import { languageInfo } from './languages';
import type { I18n, Messages, Translate } from './types';

let current: I18n | null = null;
/** Numera os pedidos: só o último a ser feito pode valer. */
let latest = 0;
const listeners = new Set<() => void>();

export function applyMessages(language: LanguageCode, messages: Messages): void {
  const { dir } = languageInfo(language);
  current = { language, dir, t: createTranslate(messages, language), setLanguage };
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    document.title = current.t('app.name');
  }
  listeners.forEach((notify) => notify());
}

export async function setLanguage(choice: LanguageChoice): Promise<'ok' | 'failed'> {
  const language = resolveLanguage(choice, deviceLanguages());
  const request = ++latest;
  if (current?.language === language) return 'ok';
  try {
    const { default: messages } = await languageInfo(language).load();
    if (request === latest) applyMessages(language, messages);
    return 'ok';
  } catch {
    return 'failed';
  }
}

/** Antes do primeiro desenho. Sem rede e sem cópia da língua, tenta as reservas. */
export async function startI18n(choice: LanguageChoice): Promise<void> {
  for (const attempt of [choice, FALLBACK_LANGUAGE, 'pt-BR'] as const) {
    if ((await setLanguage(attempt)) === 'ok') return;
  }
  throw new Error('i18n: nenhuma língua pôde ser carregada');
}

export function i18n(): I18n {
  if (current === null) throw new Error('i18n: textos ainda não carregados');
  return current;
}

export const translate: Translate = (key, values) => i18n().t(key, values);

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
