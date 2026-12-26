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
  /** Abre a prévia do item em jogo (SPEC-030). */
  readonly onPreview: () => void;
}

export function ShopCardView({ offer, check, gold, uses, index, onBuy, onPreview }: ShopCardProps) {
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
      {/* Tocar na carta mostra; só o botão do preço gasta. */}
      <button type="button" className="shop-card__look" data-testid={`preview-${index}`} disabled={offer.sold} onClick={onPreview}>
        <span className="shop-card__head">
          <span className="shop-card__art"><ItemIcon id={card.kind === 'heal' ? 'heal' : card.id} /></span>
          <strong>{name}</strong>
        </span>
        {before !== undefined ? <s>{before}</s> : null}
        <span className="shop-card__text"><Numbers text={text} /></span>
        {offer.sold ? null : <span className="shop-card__preview"><i aria-hidden="true" />{t('preview.open')}</span>}
      </button>
      <button type="button" className="shop-card__buy" data-testid={`offer-${index}`} data-check={check} disabled={check !== 'ok'} aria-label={`${t('shop.buy', { price })}: ${name}`} onClick={onBuy}>
        <span className="gold" aria-hidden="true"><b>{price}</b></span>
        <em>{check === 'ok' ? t('shop.take') : t(`shop.why.${check === 'slots' && card.kind === 'technique' ? 'limit' : check}`, { n: price - gold })}</em>
      </button>
    </div>
  );
}
