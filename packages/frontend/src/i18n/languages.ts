/**
 * Catálogo de línguas (SPEC-016 §2.1). Língua nova = um JSON em `locales/`, o código em
 * `LANGUAGE_CODES` e uma linha aqui. `review` só vira `native` depois de revisão humana.
 */

import type { LanguageCode } from '@ttt/shared/contracts';
import type { LanguageInfo } from './types';

export const LANGUAGES: readonly LanguageInfo[] = [
  { code: 'pt-BR', nativeName: 'Português (Brasil)', dir: 'ltr', review: 'native', load: () => import('../locales/pt-BR.json') },
  { code: 'en', nativeName: 'English', dir: 'ltr', review: 'pending', load: () => import('../locales/en.json') },
  { code: 'fr', nativeName: 'Français', dir: 'ltr', review: 'pending', load: () => import('../locales/fr.json') },
  { code: 'es', nativeName: 'Español', dir: 'ltr', review: 'pending', load: () => import('../locales/es.json') },
  { code: 'zh-Hans', nativeName: '简体中文', dir: 'ltr', review: 'pending', load: () => import('../locales/zh-Hans.json') },
  { code: 'ko', nativeName: '한국어', dir: 'ltr', review: 'pending', load: () => import('../locales/ko.json') },
  { code: 'ja', nativeName: '日本語', dir: 'ltr', review: 'pending', load: () => import('../locales/ja.json') },
  { code: 'ru', nativeName: 'Русский', dir: 'ltr', review: 'pending', load: () => import('../locales/ru.json') },
  { code: 'sw', nativeName: 'Kiswahili', dir: 'ltr', review: 'pending', load: () => import('../locales/sw.json') },
  { code: 'ha', nativeName: 'Hausa', dir: 'ltr', review: 'pending', load: () => import('../locales/ha.json') },
  { code: 'am', nativeName: 'አማርኛ', dir: 'ltr', review: 'pending', load: () => import('../locales/am.json') },
  { code: 'ar', nativeName: 'العربية', dir: 'rtl', review: 'pending', load: () => import('../locales/ar.json') },
  { code: 'fa', nativeName: 'فارسی', dir: 'rtl', review: 'pending', load: () => import('../locales/fa.json') },
  { code: 'tr', nativeName: 'Türkçe', dir: 'ltr', review: 'pending', load: () => import('../locales/tr.json') },
  { code: 'he', nativeName: 'עברית', dir: 'rtl', review: 'pending', load: () => import('../locales/he.json') },
  { code: 'de', nativeName: 'Deutsch', dir: 'ltr', review: 'pending', load: () => import('../locales/de.json') },
  { code: 'it', nativeName: 'Italiano', dir: 'ltr', review: 'pending', load: () => import('../locales/it.json') },
  { code: 'hi', nativeName: 'हिन्दी', dir: 'ltr', review: 'pending', load: () => import('../locales/hi.json') },
  { code: 'id', nativeName: 'Bahasa Indonesia', dir: 'ltr', review: 'pending', load: () => import('../locales/id.json') },
  { code: 'vi', nativeName: 'Tiếng Việt', dir: 'ltr', review: 'pending', load: () => import('../locales/vi.json') },
];

export const languageInfo = (code: LanguageCode): LanguageInfo => LANGUAGES.find((l) => l.code === code)!;
