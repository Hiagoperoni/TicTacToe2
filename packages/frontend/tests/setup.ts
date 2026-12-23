/** Todo teste de tela roda em português; os de idioma trocam por conta própria. */

import messages from '../src/locales/pt-BR.json';
import { applyMessages } from '../src/i18n/store';

applyMessages('pt-BR', messages);
