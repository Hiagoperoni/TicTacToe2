/**
 * Força do combo (SPEC-024 §2.1): quantas vezes o golpe médio cresceu desde o começo. Usa a conta
 * de dano da luta sobre golpes de referência; nada é salvo, e a mesma campanha dá sempre o mesmo valor.
 */

import { STAGE_COUNT, type ComboInfo, type RunState, type ShopCard } from '../contracts';
import { BATTLE_CONFIG } from '../battle/config';
import { NO_SHEETS } from '../battle';
import { scoreHit, type HitContext } from '../battle/score';
import { COMBO } from './config';
import { rulesOf } from './notebooks';
import { takeCard } from './take-card';

/** Ouro guardado que as relíquias de ouro contam, no máximo: juntar moeda não é combo. */
const PURSE_MAX = 25;

interface Reference {
  /** Quantas vezes golpes assim aparecem numa luta comum. */
  readonly weight: number;
  readonly hit: HitContext;
}
/** Canto, lado e centro; reta e diagonal; com e sem Corrente. */
const REFERENCES: readonly Reference[] = [0, 1, 4].flatMap((board) =>
  (['straight', 'diagonal'] as const).flatMap((kind) =>
    [0, 1].map((links) => ({
      weight: (board === 4 ? 1 : 4) * (kind === 'straight' ? 6 : 4),
      hit: { kind, board, hasDiagonal: kind === 'diagonal', ambush: links === 1, links, velha: 1, lifeLost: 1, lifeLeft: 3, neighbors: 1, purse: 0, sharp: false, repeated: links === 1, first: false, empties: 3, closed: links + 1, low: links === 1, spent: 1 },
    })),
  ),
);

export function comboPower(run: RunState): number {
  const base = { ...BATTLE_CONFIG, chainMult: rulesOf(run).chainMult };
  const purse = Math.min(run.gold, PURSE_MAX);
  const total = (relics: RunState['loadout']['relics'], sheets: RunState['sheets']): number =>
    REFERENCES.reduce((sum, { weight, hit }) => sum + weight * scoreHit({ ...hit, purse }, relics, { ...base, sheets }).damage, 0);
  return total(run.loadout.relics, run.sheets) / total([], NO_SHEETS);
}

/** Nas páginas em branco a loja não reage: lá a vida dos chefes já cresce sozinha. */
export function combo(run: RunState): ComboInfo {
  // Caderno e tinta que engordam o chefe pedem mais força: ela não conta como excesso (SPEC-030).
  const power = comboPower(run) / Math.max(1, rulesOf(run).bossLifeFactor);
  const { stage } = run.place;
  return { power, sharp: stage < STAGE_COUNT && power >= COMBO.sharpAt[stage]! };
}

/**
 * Com o combo afiado, só as cartas que quase não o aumentam. Banca com poucas dessas se completa
 * com as menos fortes: loja vazia pareceria castigo.
 */
export function mildCards(run: RunState, cards: readonly ShopCard[]): readonly ShopCard[] {
  if (!combo(run).sharp) return cards;
  const power = comboPower(run);
  const after = new Map(cards.map((card) => [card, comboPower(takeCard(run, card))]));
  const mildest = [...after.values()].sort((a, b) => a - b);
  const limit = Math.max(power * (1 + COMBO.maxGain), mildest[Math.min(COMBO.stallMin, cards.length) - 1] ?? 0);
  // O que melhora uma relíquia que já é sua nunca some: crescer com o que se tem é o jogo.
  return cards.filter((card) => card.kind === 'upgrade' || card.kind === 'finish' || after.get(card)! <= limit);
}
