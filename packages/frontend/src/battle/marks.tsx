/** O que a luta desenha por cima do tabuleiro (SPEC-019 · SPEC-030): alvo do golpe, trancas e peças escondidas. */

import type { BattleState, StrikePlan } from '@ttt/shared/contracts';
import { PixelSprite } from '../characters/PixelSprite';
import { ENVELOPE } from '../items/envelope';
import { ITEM_ART } from '../items/ItemIcon';
import type { Hazard, Threat } from '../ui/quadrant';
import { PIECES_2 } from './fx/set-pieces-2';

const ICONS = { redirect: ENVELOPE, erase: ITEM_ART.borracha, bomb: ITEM_ART.bomb, lock: ITEM_ART.lock, blank: PIECES_2.sheet } as const;

/** Traça, Gato, Chiclete e Sombra marcam a casa; os outros, o quadrante com o desenho do que vão fazer. */
export function threatOf(plan: StrikePlan | null): Threat | null {
  if (plan === null) return null;
  if (plan.id === 'nibble' || plan.id === 'paw' || plan.id === 'stick' || plan.id === 'haunt') return { board: plan.board, cell: plan.cell };
  if (plan.id !== 'redirect' && plan.id !== 'erase' && plan.id !== 'bomb' && plan.id !== 'lock' && plan.id !== 'blank') return null;
  return { board: plan.board, icon: <PixelSprite sprite={ICONS[plan.id]} pose="item" /> };
}

/** `coming`: quadrante que a cena ainda vai trancar ou esconder; até lá, continua como estava. */
export function hazardsOf({ seals, blank }: Pick<BattleState, 'seals' | 'blank'>, coming: number | null = null): readonly Hazard[] {
  return [
    ...seals.map(({ board, turns }): Hazard => ({ board, turns, kind: 'seal', icon: <PixelSprite sprite={PIECES_2.padlock} pose="item" /> })),
    ...(blank === null ? [] : [{ ...blank, kind: 'blank', icon: <PixelSprite sprite={PIECES_2.sheet} pose="item" /> } as const]),
  ].filter((h) => h.board !== coming);
}
