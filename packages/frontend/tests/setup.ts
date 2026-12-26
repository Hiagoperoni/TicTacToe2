/** Todo teste de tela roda em português; os de idioma trocam por conta própria. */

import messages from '../src/locales/pt-BR.json';
import { applyMessages } from '../src/i18n/store';

applyMessages('pt-BR', messages);

// jsdom não desenha: sem isto, cada tela com cenário enche a saída de avisos.
if (typeof HTMLCanvasElement !== 'undefined') HTMLCanvasElement.prototype.getContext = () => null;
