/** Efeito de uma carta da loja, sem mexer no ouro nem nas ofertas. */

import type { RunState, ShopCard } from '../contracts';

export function takeCard(run: RunState, card: ShopCard): RunState {
  const { relics, techniques } = run.loadout;
  const withRelics = (next: typeof relics): RunState => ({ ...run, loadout: { techniques, relics: next } });
  switch (card.kind) {
    case 'heal': return { ...run, life: run.life + 1, healed: true };
    case 'sheet': return { ...run, sheets: { ...run.sheets, [card.id]: card.to } };
    case 'supply': return { ...run, supplies: [...run.supplies, card.id] };
    case 'relic': return withRelics([...relics, { id: card.id, level: 1 }]);
    case 'upgrade': return withRelics(relics.map((r) => (r.id === card.id ? { ...r, level: card.to } : r)));
    case 'finish': return withRelics(relics.map((r) => (r.id === card.relic ? { ...r, finish: card.id } : r)));
    default: {
      const old = techniques[card.id];
      const changed = card.kind === 'technique' ? { ...old, uses: old.uses + 1 } : { ...old, sharp: true };
      return { ...run, loadout: { relics, techniques: { ...techniques, [card.id]: changed } } };
    }
  }
}
