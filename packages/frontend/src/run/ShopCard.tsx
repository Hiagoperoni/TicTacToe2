/** Uma carta da loja (SPEC-015 I11): o que é, o que faz, quanto custa e por que não dá. */

import type { BuyCheck, ShopOffer } from '@ttt/shared/contracts';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { cardText } from './card-text';

export interface ShopCardProps {
  readonly offer: ShopOffer;
  /** `full`: sem espaço e sem poder vender. */
  readonly check: BuyCheck | 'full';
  readonly gold: number;
  /** Usos que o jogador já tem, se for uma técnica. */
  readonly uses: number;
  readonly index: number;
  readonly onBuy: () => void;
}

export function ShopCardView({ offer, check, gold, uses, index, onBuy }: ShopCardProps) {
  const t = useT();
  const { card, price } = offer;
  const { name, text, before } = cardText(t, card, uses);
  return (
    <button
      type="button"
      className={`shop-card shop-card--${card.kind}${offer.sold ? ' shop-card--sold' : ''}`}
      data-testid={`offer-${index}`}
      data-check={check}
      disabled={check !== 'ok'}
      onClick={onBuy}
    >
      <span className="shop-card__head">
        <ItemIcon id={card.id} />
        <span>
          <small className="shop-card__kind">{t(card.kind === 'sharpen' ? 'technique.sharp' : `shop.kind.${card.kind}`)}</small>
          <strong>{name}</strong>
        </span>
      </span>
      {before !== undefined ? <s>{before}</s> : null}
      <span className="shop-card__text">{text}</span>
      <span className="shop-card__foot">
        <span className="gold" role="img" aria-label={t('shop.buy', { price })}><b>{price}</b></span>
        {check !== 'ok' ? <em>{t(`shop.why.${check}`, { n: price - gold })}</em> : null}
      </span>
    </button>
  );
}
