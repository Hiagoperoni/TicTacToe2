/** Bancada das prévias (SPEC-040): `/?lab=previa&card={"kind":"relic","id":"regua"}` abre a janela da loja. */

import type { ShopCard } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { Preview } from '../run/preview/Preview';

const nothing = () => undefined;
const card = JSON.parse(new URLSearchParams(location.search).get('card') ?? '{"kind":"relic","id":"regua"}') as ShopCard;

export const PreviewLab = () => <Preview offer={{ card, price: 4, sold: false, stall: 'novelty' }} run={{ ...runEngine.start(1), gold: 9 }} check="ok" onBuy={nothing} onClose={nothing} />;
