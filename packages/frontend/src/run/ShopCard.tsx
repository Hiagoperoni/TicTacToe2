/** Uma carta da loja (SPEC-015 I11): o que é, o que faz, quanto custa e por que não dá. */

import type { BuyCheck, ShopOffer } from '@ttt/shared/contracts';
import { RUN_COPY as R, cardCopy } from '../copy/run';

export interface ShopCardProps {
  readonly offer: ShopOffer;
  readonly check: BuyCheck;
  readonly gold: number;
  /** Usos que o jogador já tem, se for uma técnica. */
  readonly uses: number;
  readonly index: number;
  readonly onBuy: () => void;
}

export function ShopCardView({ offer, check, gold, uses, index, onBuy }: ShopCardProps) {
  const { card, price } = offer;
  const { name, text, before } = cardCopy(card, uses);
  return (
    <button
      type="button"
      className={`shop-card shop-card--${card.kind}${offer.sold ? ' shop-card--sold' : ''}`}
      data-testid={`offer-${index}`}
      data-check={check}
      disabled={check !== 'ok'}
      onClick={onBuy}
    >
      <small className="shop-card__kind">{R.shop.kinds[card.kind]}</small>
      <strong>{name}</strong>
      {before !== undefined ? <s>{before}</s> : null}
      <span className="shop-card__text">{text}</span>
      <span className="shop-card__foot">
        <span className="gold" role="img" aria-label={R.shop.buy(price)}><b>{price}</b></span>
        {check !== 'ok' ? <em>{R.shop.why(check, price - gold)}</em> : null}
      </span>
    </button>
  );
}
