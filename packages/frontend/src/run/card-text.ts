/** Nome e efeito de cada carta da loja (SPEC-015 I11). */

import { SHARP_MULT } from '@ttt/shared/battle';
import type { ShopCard, TechniqueId } from '@ttt/shared/contracts';
import { finishText, relicName, relicText, sheetName, sheetText, supplyText } from '../i18n/names';
import type { Translate } from '../i18n/types';

export interface CardText {
  readonly name: string;
  readonly text: string;
  /** Na melhoria, o efeito que o jogador tem hoje. */
  readonly before?: string;
}

export function techniqueName(t: Translate, id: TechniqueId, sharp: boolean): string {
  const technique = t(`technique.${id}.name`);
  return sharp ? t('technique.sharpName', { technique }) : technique;
}

export function cardText(t: Translate, card: ShopCard, uses = 0): CardText {
  switch (card.kind) {
    case 'relic': {
      const relic = { id: card.id, level: 1 } as const;
      return { name: relicName(t, relic), text: relicText(t, relic) };
    }
    case 'upgrade': {
      const next = { id: card.id, level: card.to };
      return { name: relicName(t, next), before: relicText(t, { id: card.id, level: card.to === 2 ? 1 : 2 }), text: relicText(t, next) };
    }
    case 'technique':
      return { name: techniqueName(t, card.id, false), text: `${t(`technique.${card.id}.text`)} ${uses > 0 ? t('shop.oneMore') : t('shop.oneUse')}` };
    case 'finish':
      return { name: t(`finish.${card.id}.name`), text: `${finishText(t, card.id)}. ${t('shop.finishOn', { relic: t(`relic.${card.relic}.name`) })}` };
    case 'supply':
      return { name: t(`supply.${card.id}.name`), text: `${t('supply.when')} ${supplyText(t, card.id)}` };
    case 'sheet':
      return { name: sheetName(t, card.id, card.to), text: sheetText(t, card.id, card.to), ...(card.to > 1 ? { before: sheetText(t, card.id, card.to - 1) } : {}) };
    case 'heal':
      return { name: t('heal.name'), text: t('heal.text') };
    case 'sharpen':
      return { name: techniqueName(t, card.id, true), text: t('technique.sharpCard', { technique: techniqueName(t, card.id, false), n: SHARP_MULT }) };
  }
}
