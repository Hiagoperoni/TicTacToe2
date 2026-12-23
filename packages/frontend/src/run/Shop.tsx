/** Loja (SPEC-015 I10–I11): saldo e juros em cima, cartas no meio, seus poderes embaixo. */

import { useEffect, useMemo } from 'react';
import { SHEET_IDS, TECHNIQUE_IDS, type RunState } from '@ttt/shared/contracts';
import { slotsUsed } from '@ttt/shared/battle';
import { runEngine as engine } from '@ttt/shared/run';
import { relicLines, relicName, sheetName, sheetText, supplyText } from '../i18n/names';
import { Coach } from '../lessons/Coach';
import { shopLessons } from '../lessons/lessons';
import { SettingsButton } from '../app/SettingsButton';
import { useT } from '../i18n/use-i18n';
import { announce } from '../a11y/announcer';
import { useKeepFocus, useScreenFocus } from '../a11y/focus';
import { cardText, techniqueName } from './card-text';
import { ItemIcon } from '../items/ItemIcon';
import { AtticScene } from '../pixel/AtticScene';
import { Icon } from '../ui/icons';
import { Gold } from './Gold';
import { Life } from './Life';
import { Numbers } from './Numbers';
import { ShopCardView } from './ShopCard';
import { Stall } from './Stall';

export type ShopFeedback = 'buy' | 'change';

export interface ShopProps {
  readonly run: RunState;
  readonly onAct: (action: (run: RunState) => RunState) => void;
  readonly onBack: () => void;
  readonly onFeedback?: (event: ShopFeedback) => void;
}

export function Shop({ run, onAct, onBack, onFeedback }: ShopProps) {
  const t = useT();
  const { gold, offers, loadout, sheets, stalls, supplies } = run;
  const interest = engine.interest(run);
  const { canSell, interestMax, playerLife, relicSlots } = engine.rules(run);
  const check = (i: number) => {
    const why = engine.canBuy(run, i);
    return why === 'slots' && !canSell ? 'full' : why;
  };
  const techniques = TECHNIQUE_IDS.filter((id) => loadout.techniques[id].uses > 0);
  const sold = offers.filter((o) => o.sold).length;
  const learned = SHEET_IDS.filter((id) => sheets[id] > 0);
  // Vale o combo de quando as cartas foram sorteadas: comprar não muda o que já está à venda.
  const sharp = useMemo(() => engine.combo(run).sharp, [run.rerolls]);
  useEffect(() => {
    if (sharp) announce(t('shop.combo'));
  }, [sharp]);
  const screen = useScreenFocus<HTMLElement>();
  useKeepFocus(screen, run);
  /** `say` recebe a run já mudada: o aviso sai com o saldo novo. */
  const act = (event: ShopFeedback, action: (r: RunState) => RunState, say?: (after: RunState) => string) => {
    onFeedback?.(event);
    onAct(action);
    if (say !== undefined) announce(say(action(run)));
  };
  const move = (from: number, to: number) =>
    act('change', (r) => engine.reorder(r, from, to), (r) => t('say.reordered', { relics: r.loadout.relics.map((relic) => relicName(t, relic)).join(', ') }));

  return (
    <section ref={screen} tabIndex={-1} data-screen className="run-page run-page--shop px-ui" data-testid="shop" aria-label={t('shop.title')}>
      <AtticScene scene="stall" />
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="shop-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{t('shop.title')}</h2>
        <Life now={run.life} max={playerLife} />
        <Gold value={gold} />
        <SettingsButton />
      </header>

      <div className="interest" data-testid="interest">
        <span className="interest__pips" aria-hidden="true">
          {Array.from({ length: interestMax }, (_, i) => (
            <i key={i} className={i < interest.now ? 'on' : undefined} />
          ))}
        </span>
        <p>{interest.now > 0 ? t('shop.interestNow', { n: interest.now }) : t('shop.interestNone')} {interest.toNext === null ? t('shop.interestMax') : t('shop.interestNext', { n: interest.toNext })}</p>
      </div>

      {sharp ? (
        <div className="interest" data-testid="shop-combo">
          <ItemIcon id="apontador" />
          <p>{t('shop.combo')}</p>
        </div>
      ) : null}

      <div className="run-line">
        <h3 className="plaque">{t('shop.offers')}</h3>
        <button type="button" className="secondary-btn" data-testid="reroll" disabled={gold < engine.rerollPrice(run)} onClick={() => act('change', engine.reroll, (r) => t('say.rerolled', { gold: r.gold }))}>
          {engine.rerollPrice(run) === 0 ? t('shop.rerollFree') : t('shop.reroll', { price: engine.rerollPrice(run) })}
        </button>
      </div>
      {offers.length === 0 ? <p className="run-note plaque">{t('shop.none')}</p> : null}
      <div className="stalls">
        {stalls.map((stall) => (
          <Stall key={stall} id={stall}>
            {offers.map((offer, i) =>
              offer.stall !== stall ? null : (
                <ShopCardView
                  key={`${run.rerolls}-${i}`}
                  offer={offer}
                  index={i}
                  gold={gold}
                  uses={offer.card.kind === 'technique' ? loadout.techniques[offer.card.id].uses - (offer.sold ? 1 : 0) : 0}
                  check={check(i)}
                  onBuy={() => act('buy', (r) => engine.buy(r, i), (r) => t('say.bought', { card: cardText(t, offer.card).name, gold: r.gold }))}
                />
              ),
            )}
          </Stall>
        ))}
      </div>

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
                  <button type="button" aria-label={t('shop.earlier', { relic: name })} disabled={i === 0} onClick={() => move(i, i - 1)}><span className="back-arrow" aria-hidden="true">◀</span></button>
                  <button type="button" aria-label={t('shop.later', { relic: name })} disabled={i === loadout.relics.length - 1} onClick={() => move(i, i + 1)}><span className="back-arrow" aria-hidden="true">▶</span></button>
                  {canSell ? <button type="button" data-testid={`sell-${relic.id}`} onClick={() => act('change', (r) => engine.sell(r, relic.id), (r) => t('say.sold', { relic: relicName(t, relic), gold: r.gold }))}>
                    {t('shop.sell', { price: engine.sellPrice(run, relic.id) })}
                  </button> : null}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="shop-techniques" data-testid="shop-techniques">
          {techniques.length === 0
            ? t('shop.noTechniques')
            : techniques.map((id) => (
                <span key={id} className="shop-techniques__item">
                  <ItemIcon id={id} />
                  <span><strong>{techniqueName(t, id, loadout.techniques[id].sharp)}:</strong> <Numbers text={t('shop.uses', { n: loadout.techniques[id].uses })} /></span>
                </span>
              ))}
        </p>

        {learned.length === 0 ? null : (
          <section className="shop-supplies" data-testid="shop-sheets">
            <h3>{t('shop.sheets')}</h3>
            <ul>
              {learned.map((id) => (
                <li key={id}><ItemIcon id={id} /><span><strong>{sheetName(t, id, sheets[id])}:</strong> {sheetText(t, id, sheets[id])}</span></li>
              ))}
            </ul>
          </section>
        )}

        {supplies.length === 0 ? null : (
          <section className="shop-supplies" data-testid="shop-supplies">
            <h3>{t('shop.supplies')}</h3>
            <ul>
              {supplies.map((id) => (
                <li key={id}><ItemIcon id={id} /><span><strong>{t(`supply.${id}.name`)}:</strong> {supplyText(t, id)}</span></li>
              ))}
            </ul>
          </section>
        )}
      </section>

      {/* Uma compra abre um momento novo: a lição seguinte espera por ela. */}
      <Coach moment={`${run.place.stage}-${run.place.trail.length}-${sold}`} limit={sold === 0 ? 2 : 1} lessons={shopLessons(run)} />

      <footer className="shop-next">
        <button type="button" className="primary-btn" data-testid="leave-shop" onClick={() => act('change', engine.leaveShop)}>{t('shop.go')}</button>
      </footer>
    </section>
  );
}
