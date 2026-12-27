/** A oferta (SPEC-032 T1): quatro cartas abaixo do tabuleiro. Tocar lê; "Escolher" confirma. */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Offer } from '@ttt/shared/contracts';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { isOffered, powerName, powerShort, powerText } from './texts';

export type Option = 0 | 1 | 2 | 3;

export function PowerOffer({ cards, onChoose, onSelect, undo, held }: { readonly cards: Offer; readonly held?: ReactNode; readonly onChoose: (option: Option) => void; readonly onSelect?: () => void; readonly undo?: ReactNode }) {
  const t = useT();
  const [picked, setPicked] = useState<Option | null>(null);
  /** O segundo toque do mesmo instante chega antes de a oferta sumir. */
  const chosen = useRef(false);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);
  const id = picked === null ? null : cards[picked];
  return (
    <section className="power-offer plank" data-testid="power-offer" aria-labelledby="power-offer-title">
      <div className="power-offer__head">
        <h2 id="power-offer-title" className="power-offer__title">{t('versus.offer')}</h2>
        {held}
        {undo}
      </div>
      <div className="power-offer__cards" role="group" aria-labelledby="power-offer-title">
        {cards.map((card, i) => (
          <button
            key={card}
            ref={i === 0 ? first : undefined}
            type="button"
            className="secondary-btn power-card"
            data-testid={`offer-${i}`}
            aria-pressed={picked === i}
            onClick={() => (setPicked(i as Option), onSelect?.())}
          >
            <ItemIcon id={card} />
            <span className="power-card__text"><b>{powerName(t, card)}</b>{isOffered(card) ? <small>{powerShort(t, card)}</small> : null}</span>
          </button>
        ))}
      </div>
      <p className="power-offer__text" role="status" data-testid="offer-text">{id === null ? t('versus.offerHint') : <><strong>{powerName(t, id)}:</strong> {powerText(t, id)}</>}</p>
      <button type="button" className="primary-btn" data-testid="offer-confirm" disabled={picked === null} onClick={() => {
        if (picked === null || chosen.current) return;
        chosen.current = true;
        onChoose(picked);
      }}>{t('versus.choose')}</button>
    </section>
  );
}
