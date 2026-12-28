/** Endereço que outra pessoa consegue abrir (SPEC-037 S6): dentro do aplicativo, a página é `https://localhost`. */

import { isNativeApp } from './native-store';

export const SITE_URL = 'https://ultimate-ttt-2st.pages.dev/';

export const pageHref = (): string => (typeof window === 'undefined' ? '' : isNativeApp() ? SITE_URL : window.location.href);
