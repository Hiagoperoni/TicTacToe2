/** Textos da run e da loja (SPEC-015). */

import { RELIC_LEVELS, SHARP_MULT } from '@ttt/shared/battle';
import { RUN_CONFIG } from '@ttt/shared/run';
import type { BuyCheck, ShopCard } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from './battle';

const C = RUN_CONFIG;
const step = `+1 a cada ${C.interestStep} de ouro guardado, até +${C.interestMax}`;

export const RUN_COPY = {
  card: {
    title: 'Campanha',
    tag: 'protótipo',
    text: '5 lutas, combos e uma loja entre elas',
    start: 'Lutar',
    saved: (fight: number, total: number, gold: number) => `Luta ${fight} de ${total} · ${gold} de ouro`,
    inShop: (next: number, gold: number) => `Na loja, antes da luta ${next} · ${gold} de ouro`,
    resume: 'Continuar',
  },
  path: {
    title: 'Campanha',
    rules: [
      'Vença 5 lutas seguidas. Perder uma encerra a run.',
      'Você começa sem poderes. Cada vitória dá ouro e abre a loja.',
      `Ouro guardado rende juros: ${step}.`,
      'Sua vida volta ao máximo em cada luta.',
    ],
    life: (n: number) => `${n} de vida`,
    done: 'Vencida',
    now: 'Agora',
    start: 'Começar',
    fight: 'Lutar',
    shop: 'Voltar à loja',
    abandon: 'Abandonar run',
    abandonSure: 'Toque de novo para perder esta run',
    restart: 'Sair no meio da luta faz ela recomeçar do início.',
  },
  reward: {
    title: 'Ouro ganho',
    interest: (kept: number) => `Juros (${kept} guardados)`,
    prize: 'Prêmio da vitória',
    flawless: 'Sem perder vida',
    total: 'Você tem agora',
    go: 'Ir para a loja',
  },
  won: { text: 'Você venceu a campanha!', again: 'Nova run' },
  lost: { text: (fight: number, total: number) => `A run acabou na luta ${fight} de ${total}.`, again: 'Nova run' },
  home: 'Início',
  shop: {
    title: 'Loja',
    next: (name: string) => `Próxima luta: ${name}`,
    interestNow: (n: number) => (n > 0 ? `Guardando isto, você ganha +${n} de juros na próxima vitória.` : 'Guardando isto, você ainda não ganha juros.'),
    interestNext: (missing: number | null) => (missing === null ? 'Juros no máximo.' : `Faltam ${missing} para o próximo +1.`),
    /** Depois da última loja não há mais prêmio nem juros. */
    interestLast: 'Última loja: o ouro que sobrar não vale mais nada.',
    offers: 'À venda',
    reroll: (price: number) => `Trocar cartas · ${price}`,
    kinds: { relic: 'Relíquia', technique: 'Técnica', upgrade: 'Melhoria', sharpen: 'Técnica afiada' } satisfies Record<ShopCard['kind'], string>,
    buy: (price: number) => `Comprar por ${price} de ouro`,
    why: (check: BuyCheck, missing: number) =>
      ({ ok: '', gold: `Falta ${missing} de ouro`, slots: 'Espaços cheios: venda uma', sold: 'Comprada', gone: 'Sem efeito agora' })[check],
    mine: 'Seus poderes',
    slots: (n: number, total: number) => `Relíquias ${n} de ${total} · a conta segue esta ordem`,
    empty: 'vazio',
    earlier: (name: string) => `Mover ${name} para antes`,
    later: (name: string) => `Mover ${name} para depois`,
    sell: (price: number) => `Vender · ${price}`,
    noTechniques: 'Nenhuma técnica ainda',
    uses: (n: number) => (n === 1 ? '1 uso por luta' : `${n} usos por luta`),
    sharp: 'afiada',
    go: 'Próxima luta',
  },
} as const;

export interface CardCopy {
  readonly name: string;
  readonly text: string;
  /** Na melhoria, o efeito que o jogador tem hoje. */
  readonly before?: string;
}

export function cardCopy(card: ShopCard, uses = 0): CardCopy {
  switch (card.kind) {
    case 'relic':
      return { name: B.relics[card.id].name, text: B.relics[card.id].text(RELIC_LEVELS[card.id][1]) };
    case 'upgrade': {
      const { name, text } = B.relics[card.id];
      const from = card.to === 2 ? 1 : 2;
      return { name: name + B.level(card.to), before: text(RELIC_LEVELS[card.id][from]), text: text(RELIC_LEVELS[card.id][card.to]) };
    }
    case 'technique':
      return { name: B.techniques[card.id].name, text: `${B.techniques[card.id].text} ${uses > 0 ? 'Mais 1 uso por luta.' : '1 uso por luta.'}` };
    case 'sharpen':
      return { name: `${B.techniques[card.id].name} afiada`, text: `Fechou um quadrante no turno em que usou ${B.techniques[card.id].name}: +${SHARP_MULT} Mult` };
  }
}
