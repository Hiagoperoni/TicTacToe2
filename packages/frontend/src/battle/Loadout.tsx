/** Preparação da luta (SPEC-014 A2): regras em três frases, escolha e ordem das relíquias. */

import { useState } from 'react';
import { BATTLE_CONFIG } from '@ttt/shared/battle';
import { RELIC_IDS, type RelicId } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from '../copy/battle';
import { Icon } from '../ui/icons';

const SLOTS = BATTLE_CONFIG.relicSlots;

export interface LoadoutProps {
  readonly initial?: readonly RelicId[];
  readonly onBack: () => void;
  readonly onStart: (relics: readonly RelicId[]) => void;
}

export function Loadout({ initial = [], onBack, onStart }: LoadoutProps) {
  const [chosen, setChosen] = useState<readonly RelicId[]>(initial);
  const missing = SLOTS - chosen.length;

  const toggle = (id: RelicId) => setChosen((c) => (c.includes(id) ? c.filter((r) => r !== id) : c.length < SLOTS ? [...c, id] : c));
  const shift = (from: number, to: number) =>
    setChosen((c) => {
      const next = [...c];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  return (
    <section className="loadout" data-testid="loadout" aria-label={B.loadout.title}>
      <header className="battle__top">
        <button type="button" className="icon-btn icon-btn--square" aria-label={B.back} data-testid="loadout-back" onClick={onBack}>
          <Icon id="menu" />
        </button>
        <h2>{B.loadout.title}</h2>
      </header>

      <ul className="loadout__rules">
        {B.loadout.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>

      <h3>{B.loadout.choose}</h3>
      <div className="loadout__relics">
        {RELIC_IDS.map((id) => {
          const on = chosen.includes(id);
          return (
            <button
              key={id}
              type="button"
              className="relic-card"
              data-testid={`relic-${id}`}
              aria-pressed={on}
              disabled={!on && missing === 0}
              onClick={() => toggle(id)}
            >
              <strong>{B.relics[id].name}</strong>
              <span>{B.relics[id].text}</span>
            </button>
          );
        })}
      </div>

      <h3>{B.loadout.order}</h3>
      <ol className="loadout__slots" data-testid="loadout-order">
        {Array.from({ length: SLOTS }, (_, i) => {
          const id = chosen[i];
          if (id === undefined) return <li key={`vazio-${i}`} className="loadout__slot loadout__slot--empty">{B.loadout.empty}</li>;
          const { name } = B.relics[id];
          return (
            <li key={id} className="loadout__slot">
              <strong>{name}</strong>
              <span>
                <button type="button" aria-label={B.loadout.earlier(name)} disabled={i === 0} onClick={() => shift(i, i - 1)}>
                  ◀
                </button>
                <button type="button" aria-label={B.loadout.later(name)} disabled={i === chosen.length - 1} onClick={() => shift(i, i + 1)}>
                  ▶
                </button>
              </span>
            </li>
          );
        })}
      </ol>

      <button type="button" className="primary-btn" data-testid="battle-start" disabled={missing > 0} onClick={() => onStart(chosen)}>
        {missing > 0 ? B.loadout.missing(missing) : B.loadout.start}
      </button>
    </section>
  );
}
