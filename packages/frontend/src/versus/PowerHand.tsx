/** As mãos (SPEC-032 T2): a sua é botão; a da IA é só para ver. */

import type { HeldPower, TechniqueId, VersusState } from '@ttt/shared/contracts';
import type { Player } from '@ttt/shared/domain';
import { VERSUS_CONFIG, turnOf } from '@ttt/shared/versus';
import { Tip } from '../battle/Tip';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { powerName, powerText } from './texts';

export interface PowerHandProps {
  readonly state: VersusState;
  readonly me: Player;
  /** É a sua vez e não há oferta aberta. */
  readonly enabled: boolean;
  readonly onUse: (id: TechniqueId) => void;
}

const keyed = (hand: readonly HeldPower[]) => hand.map((p) => ({ ...p, key: `${p.id}-${p.readyAt}` }));

export function PowerHand({ state, me, enabled, onUse }: PowerHandProps) {
  const t = useT();
  const hand = keyed(state.hands[me]);
  const turn = turnOf(state, me);
  const next = VERSUS_CONFIG.offerTurns.find((n) => n > turn || (n === turn && state.offer === null && !enabled && state.game.player !== me));
  if (hand.length === 0) return next === undefined || state.game.status !== 'in_progress' ? null : <p className="power-hand__next" data-testid="power-next">{t('versus.next', { n: next })}</p>;
  return (
    <div className="techniques power-hand tip-row" role="group" aria-label={t('versus.hand')} data-testid="power-hand">
      {hand.map(({ id, readyAt, key }) => {
        const ready = readyAt <= turn;
        // Atalho em jogada livre: não há destino para trocar.
        const idle = id === 'detour' && state.game.activeBoard === null;
        const why = !ready ? t('versus.nextTurn') : state.usedThisTurn && state.game.player === me ? t('versus.oncePerTurn') : idle ? t('technique.detour.free') : t('technique.when');
        const blocked = !enabled || !ready || state.usedThisTurn || idle;
        return (
          <Tip key={key} title={powerName(t, id)} lines={[powerText(t, id), why]}>
            <button type="button" className="secondary-btn" data-testid={`power-${id}`} aria-disabled={blocked} onClick={() => (blocked ? undefined : onUse(id))}>
              <ItemIcon id={id} />
              {powerName(t, id)}
              <small>{ready && !(state.usedThisTurn && state.game.player === me) ? t('versus.ready') : t('versus.nextTurn')}</small>
            </button>
          </Tip>
        );
      })}
    </div>
  );
}

/** As suas cartas em miniatura: continuam à vista enquanto a oferta ocupa o painel. */
export function HeldCards({ hand }: { readonly hand: readonly HeldPower[] }) {
  const t = useT();
  if (hand.length === 0) return null;
  return (
    <div className="held-cards" role="group" aria-label={t('versus.hand')} data-testid="held-cards">
      {keyed(hand).map(({ id, key }) => (
        <Tip key={key} title={powerName(t, id)} lines={[powerText(t, id)]}>
          <button type="button" className="foe-hand__card" aria-label={powerName(t, id)}><ItemIcon id={id} /></button>
        </Tip>
      ))}
    </div>
  );
}

export function FoeHand({ hand, name }: { readonly hand: readonly HeldPower[]; readonly name: string }) {
  const t = useT();
  return (
    <div className="foe-hand plank tip-row" role="group" aria-label={`${name} · ${t('versus.foeHand')}`} data-testid="foe-hand">
      <span className="foe-hand__label">{name} · {t('versus.foeHand')}</span>
      {hand.length === 0 ? <span className="foe-hand__none">{t('versus.none')}</span> : keyed(hand).map(({ id, key }) => (
        <Tip key={key} title={powerName(t, id)} lines={[powerText(t, id)]}>
          <button type="button" className="foe-hand__card" aria-label={powerName(t, id)}><ItemIcon id={id} /></button>
        </Tip>
      ))}
    </div>
  );
}
