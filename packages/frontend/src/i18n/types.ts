/** Contratos dos textos (SPEC-016 §3.2). A fonte das chaves é `locales/pt-BR.json`. */

import type { LanguageChoice, LanguageCode } from '@ttt/shared/contracts';
import type source from '../locales/pt-BR.json';

export type MessageKey = keyof typeof source;
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { readonly other: string };
export type Message = string | PluralForms;
export type Messages = Readonly<Record<MessageKey, Message>>;
export type MessageValues = Readonly<Record<string, string | number>>;

export interface LanguageInfo {
  readonly code: LanguageCode;
  /** Nome na própria língua. */
  readonly nativeName: string;
  readonly dir: 'ltr' | 'rtl';
  /** Revisado por falante nativo? */
  readonly review: 'native' | 'pending';
  readonly load: () => Promise<{ readonly default: Messages }>;
}

/** Variável faltando lança erro no desenvolvimento e nos testes. */
export type Translate = (key: MessageKey, values?: MessageValues) => string;

export interface I18n {
  readonly language: LanguageCode;
  readonly dir: 'ltr' | 'rtl';
  readonly t: Translate;
  readonly setLanguage: (choice: LanguageChoice) => Promise<'ok' | 'failed'>;
}
