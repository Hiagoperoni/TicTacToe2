/** Uma carta da loja (SPEC-015 I11): o que é, o que faz, quanto custa e por que não dá. */

import type { BuyCheck, ShopOffer } from '@ttt/shared/contracts';
import { Tip } from '../battle/Tip';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { cardText } from './card-text';
import { Numbers } from './Numbers';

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
  const kind = t(card.kind === 'sharpen' ? 'technique.sharp' : `shop.kind.${card.kind}`);
  return (
    <div className={`shop-card shop-card--${card.kind}${check !== 'ok' ? ' shop-card--off' : ''}${offer.sold ? ' shop-card--sold' : ''}`}>
      {/* Separada da compra: no toque, a explicação do tipo nunca gasta ouro. */}
      <Tip title={kind} lines={[t(`shop.about.${card.kind}`)]} className="shop-card__type">
        <button type="button" className="shop-card__kind" data-testid={`kind-${index}`}>
          {kind}<i aria-hidden="true" />
        </button>
      </Tip>
      <button type="button" className="shop-card__buy" data-testid={`offer-${index}`} data-check={check} disabled={check !== 'ok'} onClick={onBuy}>
        <span className="shop-card__head">
          <span className="shop-card__art"><ItemIcon id={card.kind === 'heal' ? 'heal' : card.id} /></span>
          <strong>{name}</strong>
        </span>
        {before !== undefined ? <s>{before}</s> : null}
        <span className="shop-card__text"><Numbers text={text} /></span>
        <span className="shop-card__foot">
          <span className="gold" role="img" aria-label={t('shop.buy', { price })}><b>{price}</b></span>
          {check !== 'ok' ? <em>{t(`shop.why.${check === 'slots' && card.kind === 'technique' ? 'limit' : check}`, { n: price - gold })}</em> : null}
        </span>
      </button>
    </div>
  );
}
