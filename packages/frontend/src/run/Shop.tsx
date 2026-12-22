/** Loja (SPEC-015 I10–I11): saldo e juros em cima, cartas no meio, seus poderes embaixo. */

import { ENEMY_IDS, TECHNIQUE_IDS, type RunState } from '@ttt/shared/contracts';
import { BATTLE_CONFIG } from '@ttt/shared/battle';
import { RUN_CONFIG, runEngine as engine } from '@ttt/shared/run';
import { BATTLE_COPY as B, ENEMY_COPY, relicText } from '../copy/battle';
import { RUN_COPY as R } from '../copy/run';
import { Icon } from '../ui/icons';
import { Gold } from './Gold';
import { ShopCardView } from './ShopCard';

export type ShopFeedback = 'buy' | 'change';

export interface ShopProps {
  readonly run: RunState;
  readonly onAct: (action: (run: RunState) => RunState) => void;
  readonly onBack: () => void;
  readonly onFeedback?: (event: ShopFeedback) => void;
}

const SLOTS = BATTLE_CONFIG.relicSlots;

export function Shop({ run, onAct, onBack, onFeedback }: ShopProps) {
  const { gold, offers, loadout } = run;
  const next = ENEMY_COPY[ENEMY_IDS[run.fight]!];
  const interest = engine.interest(gold);
  const last = run.fight === RUN_CONFIG.prizes.length;
  const techniques = TECHNIQUE_IDS.filter((id) => loadout.techniques[id].uses > 0);
  const act = (event: ShopFeedback, action: (r: RunState) => RunState) => {
    onFeedback?.(event);
    onAct(action);
  };

  return (
    <section className="run-page" data-testid="shop" aria-label={R.shop.title}>
      <header className="run-top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={B.back} data-testid="shop-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{R.shop.title}</h2>
        <Gold value={gold} />
      </header>

      <div className="interest" data-testid="interest" role="status">
        {last ? (
          <p>{R.shop.interestLast}</p>
        ) : (
          <>
            <span className="interest__pips" aria-hidden="true">
              {Array.from({ length: RUN_CONFIG.interestMax }, (_, i) => (
                <i key={i} className={i < interest.now ? 'on' : undefined} />
              ))}
            </span>
            <p>{R.shop.interestNow(interest.now)} {R.shop.interestNext(interest.toNext)}</p>
          </>
        )}
      </div>

      <div className="run-line">
        <h3>{R.shop.offers}</h3>
        <button type="button" className="secondary-btn" data-testid="reroll" disabled={gold < engine.rerollPrice(run)} onClick={() => act('change', engine.reroll)}>
          {R.shop.reroll(engine.rerollPrice(run))}
        </button>
      </div>
      <div className="shop-cards">
        {offers.map((offer, i) => (
          <ShopCardView
            key={`${run.rerolls}-${offer.card.kind}-${offer.card.id}`}
            offer={offer}
            index={i}
            gold={gold}
            uses={offer.card.kind === 'technique' ? loadout.techniques[offer.card.id].uses - (offer.sold ? 1 : 0) : 0}
            check={engine.canBuy(run, i)}
            onBuy={() => act('buy', (r) => engine.buy(r, i))}
          />
        ))}
      </div>

      <h3>{R.shop.mine}</h3>
      <p className="run-note">{R.shop.slots(loadout.relics.length, SLOTS)}</p>
      <ol className="shop-relics" data-testid="shop-relics">
        {Array.from({ length: SLOTS }, (_, i) => {
          const relic = loadout.relics[i];
          if (relic === undefined) return <li key={`vazio-${i}`} className="shop-relic shop-relic--empty">{R.shop.empty}</li>;
          const { name } = B.relics[relic.id];
          return (
            <li key={relic.id} className="shop-relic">
              <strong>{name}{B.level(relic.level)}</strong>
              <span>{relicText(relic)}</span>
              <span className="shop-relic__actions">
                <button type="button" aria-label={R.shop.earlier(name)} disabled={i === 0} onClick={() => act('change', (r) => engine.reorder(r, i, i - 1))}>◀</button>
                <button type="button" data-testid={`sell-${relic.id}`} onClick={() => act('change', (r) => engine.sell(r, relic.id))}>
                  {R.shop.sell(engine.sellPrice(run, relic.id))}
                </button>
                <button type="button" aria-label={R.shop.later(name)} disabled={i === loadout.relics.length - 1} onClick={() => act('change', (r) => engine.reorder(r, i, i + 1))}>▶</button>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="run-note" data-testid="shop-techniques">
        {techniques.length === 0
          ? R.shop.noTechniques
          : techniques.map((id) => `${B.techniques[id].name}${loadout.techniques[id].sharp ? ` ${R.shop.sharp}` : ''}: ${R.shop.uses(loadout.techniques[id].uses)}`).join(' · ')}
      </p>

      <footer className="shop-next">
        <p><strong>{R.shop.next(next.name)}.</strong> {next.text}</p>
        <button type="button" className="primary-btn" data-testid="leave-shop" onClick={() => act('change', engine.leaveShop)}>{R.shop.go}</button>
      </footer>
    </section>
  );
}
