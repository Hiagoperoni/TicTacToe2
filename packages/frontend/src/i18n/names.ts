/** Nomes formados a partir de índices e ids do motor. */

import type { FinishId, Ink, OwnedRelic, SupplyId, Unlock } from '@ttt/shared/contracts';
import { FINISHES, RELIC_LEVELS } from '@ttt/shared/battle';
import { SUPPLIES } from '@ttt/shared/run';
import type { MessageKey, Translate } from './types';

/** Nome espacial do quadrante, índice = `board` (0..8, linha a linha). */
export function quadrantName(t: Translate, board: number): string {
  if (!Number.isInteger(board) || board < 0 || board > 8) throw new RangeError(`quadrante inválido: ${board}`);
  return t(`quadrant.${board}` as MessageKey);
}

export const inkName = (t: Translate, ink: Ink): string => t(`ink.${ink}.name`);

export const unlockName = (t: Translate, unlock: Unlock): string => {
  if (unlock.kind === 'enemy') return t(`enemy.${unlock.id}.name`);
  return unlock.kind === 'relic' ? t(`relic.${unlock.id}.name`) : t(`notebook.${unlock.id}.name`);
};

/** "Esquadro II": o nível 1 não aparece. */
export const relicName = (t: Translate, { id, level }: OwnedRelic): string => t(`relic.${id}.name`) + (level > 1 ? ` ${'I'.repeat(level)}` : '');

export const relicText = (t: Translate, { id, level }: OwnedRelic): string => t(`relic.${id}.text`, { n: RELIC_LEVELS[id][level] });

export const finishText = (t: Translate, id: FinishId): string => t(`finish.${id}.text`, { n: FINISHES[id] });

/** O efeito da relíquia e, se houver, o do acabamento. */
export const relicLines = (t: Translate, relic: OwnedRelic): string[] => [
  relicText(t, relic),
  ...(relic.finish === undefined ? [] : [`${t(`finish.${relic.finish}.name`)}: ${finishText(t, relic.finish)}`]),
];

const SUPPLY_AMOUNT: Readonly<Record<SupplyId, number>> = { cafe: SUPPLIES.life, cola: SUPPLIES.velha, apontador: SUPPLIES.firstHit, mataborrao: SUPPLIES.strikeDelay, rascunho: SUPPLIES.draft };

/** O efeito, sem dizer quando: na loja, `supply.when` vem antes. */
export const supplyText = (t: Translate, id: SupplyId): string => t(`supply.${id}.text`, { n: SUPPLY_AMOUNT[id] });
