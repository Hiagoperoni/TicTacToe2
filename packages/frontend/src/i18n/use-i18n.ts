/** Textos nos componentes: quem usa é redesenhado quando a língua muda. */

import { useSyncExternalStore } from 'react';
import { i18n, subscribe } from './store';
import type { I18n, Translate } from './types';

export const useI18n = (): I18n => useSyncExternalStore(subscribe, i18n, i18n);
export const useT = (): Translate => useI18n().t;
