/** O que você já tem, embaixo das bancas (SPEC-015 I11): relíquias na ordem da conta, técnicas, folhas e materiais. */

import { useEffect, useState, type MouseEvent } from 'react';
import { SHEET_IDS, TECHNIQUE_IDS, type RelicId, type RunState } from '@ttt/shared/contracts';
import { slotsUsed } from '@ttt/shared/battle';
import { runEngine as engine } from '@ttt/shared/run';
import { relicLines, relicName, sheetName, sheetText, supplyText } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { useFreshTap } from '../a11y/use-fresh-tap';
import { ItemIcon } from '../items/ItemIcon';
import { techniqueName } from './card-text';
import { Numbers } from './Numbers';

const ASK_MS = 4_000;

export interface BagProps {
  readonly run: RunState;
  readonly onMove: (from: number, to: number) => void;
  readonly onSell: (id: RelicId) => void;
}

export function Bag({ run, onMove, onSell }: BagProps) {
  const t = useT();
  const { loadout, sheets, supplies } = run;
  const { canSell, relicSlots } = engine.rules(run);
  /** Relíquia com a venda pedida: só o segundo toque vende. */
  const [asked, setAsked] = useState<RelicId | null>(null);
  // A pergunta não fica armada para sempre.
  useEffect(() => {
    if (asked === null) return;
    const timer = setTimeout(() => setAsked(null), ASK_MS);
    return () => clearTimeout(timer);
  }, [asked]);
  const fresh = useFreshTap(asked ?? 'none');
  const techniques = TECHNIQUE_IDS.filter((id) => loadout.techniques[id].uses > 0);
  const learned = SHEET_IDS.filter((id) => sheets[id] > 0);
  const sell = (event: MouseEvent, id: RelicId) => {
    if (asked !== id) return setAsked(id);
    if (fresh(event)) return;
    setAsked(null);
    onSell(id);
  };
  return (
    <section className="shop-bag" aria-labelledby="shop-mine">
      <h3 id="shop-mine">{t('shop.mine')}</h3>
      <p className="shop-bag__slots"><Numbers text={t('shop.slots', { n: slotsUsed(loadout.relics), total: relicSlots })} />{canSell ? '' : ` · ${t('shop.noSell')}`}</p>
      <ol className="shop-relics" data-testid="shop-relics" data-slots={relicSlots}>
        {Array.from({ length: loadout.relics.length + relicSlots - slotsUsed(loadout.relics) }, (_, i) => {
          const relic = loadout.relics[i];
          if (relic === undefined) return <li key={`vazio-${i}`} className="shop-relic shop-relic--empty">{t('shop.empty')}</li>;
          const name = t(`relic.${relic.id}.name`);
          return (
            <li key={relic.id} className="shop-relic">
              <ItemIcon id={relic.id} finish={relic.finish} />
              <strong>{relicName(t, relic)}</strong>
              {relicLines(t, relic).map((line) => <span key={line} className="shop-relic__text"><Numbers text={line} /></span>)}
              <span className="shop-relic__actions">
                <button type="button" aria-label={t('shop.earlier', { relic: name })} disabled={i === 0} onClick={() => onMove(i, i - 1)}><span className="back-arrow" aria-hidden="true">◀</span></button>
                <button type="button" aria-label={t('shop.later', { relic: name })} disabled={i === loadout.relics.length - 1} onClick={() => onMove(i, i + 1)}><span className="back-arrow" aria-hidden="true">▶</span></button>
                {canSell ? (
                  <button type="button" data-testid={`sell-${relic.id}`} aria-label={`${name}: ${t(asked === relic.id ? 'shop.sellSure' : 'shop.sell', { price: engine.sellPrice(run, relic.id) })}`} data-asked={asked === relic.id ? 'true' : undefined} onBlur={() => setAsked(null)} onClick={(e) => sell(e, relic.id)}>
                    {t(asked === relic.id ? 'shop.sellSure' : 'shop.sell', { price: engine.sellPrice(run, relic.id) })}
                  </button>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      {techniques.length === 0 ? null : (
        <p className="shop-techniques" data-testid="shop-techniques">
          {techniques.map((id) => (
            <span key={id} className="shop-techniques__item">
              <ItemIcon id={id} />
              <span><strong>{techniqueName(t, id, loadout.techniques[id].sharp)}:</strong> <Numbers text={t('shop.uses', { n: loadout.techniques[id].uses })} /></span>
            </span>
          ))}
        </p>
      )}
      {learned.length === 0 ? null : (
        <section className="shop-supplies" data-testid="shop-sheets">
          <h3>{t('shop.sheets')}</h3>
          <ul>{learned.map((id) => <li key={id}><ItemIcon id={id} /><span><strong>{sheetName(t, id, sheets[id])}:</strong> {sheetText(t, id, sheets[id])}</span></li>)}</ul>
        </section>
      )}
      {supplies.length === 0 ? null : (
        <section className="shop-supplies" data-testid="shop-supplies">
          <h3>{t('shop.supplies')}</h3>
          <ul>{supplies.map((id) => <li key={id}><ItemIcon id={id} /><span><strong>{t(`supply.${id}.name`)}:</strong> {supplyText(t, id)}</span></li>)}</ul>
        </section>
      )}
    </section>
  );
}
