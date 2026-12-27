/** Loja (SPEC-015 I10–I11 · SPEC-030 §2.2): Seu Clipe em cima, bancas no meio, seus poderes embaixo. */

import { useState } from 'react';
import { TECHNIQUE_IDS, type RelicId, type RunState } from '@ttt/shared/contracts';
import { isLastShop, runEngine as engine } from '@ttt/shared/run';
import { relicName } from '../i18n/names';
import { Coach } from '../lessons/Coach';
import { shopLessons } from '../lessons/lessons';
import { SettingsButton } from '../app/SettingsButton';
import { useT } from '../i18n/use-i18n';
import { sfx } from '../audio/foley';
import { announce } from '../a11y/announcer';
import { useKeepFocus, useScreenFocus } from '../a11y/focus';
import { useFreshTap } from '../a11y/use-fresh-tap';
import { useEscape } from '../a11y/use-escape';
import { ItemIcon } from '../items/ItemIcon';
import { AtticScene } from '../pixel/AtticScene';
import { clipeLine } from '../story/lines';
import { Icon } from '../ui/icons';
import { Bag } from './Bag';
import { cardText } from './card-text';
import { Counter, type Remark } from './Counter';
import { Gold } from './Gold';
import { Life } from './Life';
import { Preview } from './preview/Preview';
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
  const { gold, offers, loadout, stalls } = run;
  const { canSell, playerLife } = engine.rules(run);
  const check = (i: number) => {
    const why = engine.canBuy(run, i);
    return why === 'slots' && !canSell ? 'full' : why;
  };
  const fresh = useFreshTap(run.rerolls);
  const sold = offers.filter((o) => o.sold).length;
  const rerollPrice = engine.rerollPrice(run);
  const [remark, setRemark] = useState<Remark>(() => ({ pose: 'idle', text: engine.combo(run).sharp ? t('shop.combo') : clipeLine(t, run.seed + run.place.stage * 5 + run.place.trail.length, isLastShop(run)) }));
  const [seen, setSeen] = useState<number | null>(null);
  const screen = useScreenFocus<HTMLElement>();
  useEscape(screen, onBack);
  useKeepFocus(screen, run);
  /** `say` recebe a run já mudada: o aviso sai com o saldo novo. */
  const act = (event: ShopFeedback, action: (r: RunState) => RunState, say?: (after: RunState) => string) => {
    onFeedback?.(event);
    onAct(action);
    if (say !== undefined) announce(say(action(run)));
  };
  const purchase = (i: number) => {
    setRemark({ pose: 'glad', text: t(`clipe.buy.${((sold % 3) + 1) as 1 | 2 | 3}`) });
    sfx('coins', { gain: 0.8 });
    sfx('stamp', { waitMs: 190 });
    act('buy', (r) => engine.buy(r, i), (r) => t('say.bought', { card: cardText(t, offers[i]!.card).name, gold: r.gold }));
  };
  const swap = () => {
    setRemark({ pose: 'sly', text: engine.combo(run).sharp ? t('shop.combo') : t(`clipe.swap.${((run.rerolls % 2) + 1) as 1 | 2}`) });
    sfx('flutter');
    sfx('paper', { waitMs: 120 });
    act('change', engine.reroll, (r) => t('say.rerolled', { gold: r.gold }));
  };
  const sell = (id: RelicId) => {
    setRemark({ pose: 'sly', text: t('clipe.sell') });
    sfx('coins', { pitch: 0.85 });
    act('change', (r) => engine.sell(r, id), (r) => t('say.sold', { relic: relicName(t, loadout.relics.find((relic) => relic.id === id)!), gold: r.gold }));
  };
  const move = (from: number, to: number) =>
    act('change', (r) => engine.reorder(r, from, to), (r) => t('say.reordered', { relics: r.loadout.relics.map((relic) => relicName(t, relic)).join(', ') }));

  return (
    <section ref={screen} tabIndex={-1} data-screen className="run-page run-page--shop px-ui" data-testid="shop" aria-label={t('shop.title')}>
      <AtticScene scene="stall" />
      <header className="run-top run-top--shop">
        <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="shop-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{t('shop.title')}</h2>
        {/* Seus poderes vão junto na rolagem: é com eles que a carta nova tem de combinar. */}
        <ul className="run-top__bag" aria-hidden="true">
          {loadout.relics.map((relic) => <li key={relic.id}><ItemIcon id={relic.id} finish={relic.finish} /></li>)}
          {TECHNIQUE_IDS.filter((id) => loadout.techniques[id].uses > 0).map((id) => <li key={id}><ItemIcon id={id} /></li>)}
        </ul>
        <Life now={run.life} max={playerLife} />
        <Gold value={gold} />
        <SettingsButton />
      </header>

      <Counter run={run} remark={remark} />

      <div className="run-line">
        <h3 className="plaque">{t('shop.offers')}</h3>
        <button type="button" className="secondary-btn" data-testid="reroll" disabled={gold < rerollPrice} onClick={(e) => (fresh(e) ? undefined : swap())}>
          {rerollPrice === 0 ? t('shop.rerollFree') : t('shop.reroll', { price: rerollPrice })}
          {gold < rerollPrice ? <small>{t('shop.why.gold', { n: rerollPrice - gold })}</small> : null}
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
                  onBuy={() => purchase(i)}
                  onPreview={() => setSeen(i)}
                />
              ),
            )}
          </Stall>
        ))}
      </div>

      <Bag run={run} onMove={move} onSell={sell} />

      {/* Uma compra abre um momento novo: a lição seguinte espera por ela. */}
      <Coach moment={`${run.place.stage}-${run.place.trail.length}-${sold}`} limit={sold === 0 ? 2 : 1} lessons={shopLessons(run, sold)} />

      {seen === null || offers[seen] === undefined ? null : (
        <Preview
          offer={offers[seen]}
          run={run}
          check={check(seen)}
          onClose={() => setSeen(null)}
          onBuy={() => {
            purchase(seen);
            setSeen(null);
          }}
        />
      )}

      <footer className="shop-next">
        <button type="button" className="primary-btn" data-testid="leave-shop" onClick={() => act('change', engine.leaveShop)}>{t('shop.go')}</button>
      </footer>
    </section>
  );
}
