/** Nomes formados a partir de índices e ids do motor. */

import type { Ink, OwnedRelic, Unlock } from '@ttt/shared/contracts';
import { RELIC_LEVELS } from '@ttt/shared/battle';
import type { MessageKey, Translate } from './types';

/** Nome espacial do quadrante, índice = `board` (0..8, linha a linha). */
export function quadrantName(t: Translate, board: number): string {
  if (!Number.isInteger(board) || board < 0 || board > 8) throw new RangeError(`quadrante inválido: ${board}`);
  return t(`quadrant.${board}` as MessageKey);
}

export const inkName = (t: Translate, ink: Ink): string => t(`ink.${ink}.name`);

export const unlockName = (t: Translate, unlock: Unlock): string => (unlock.kind === 'relic' ? t(`relic.${unlock.id}.name`) : t(`notebook.${unlock.id}.name`));

/** "Esquadro II": o nível 1 não aparece. */
export const relicName = (t: Translate, { id, level }: OwnedRelic): string => t(`relic.${id}.name`) + (level > 1 ? ` ${'I'.repeat(level)}` : '');

export const relicText = (t: Translate, { id, level }: OwnedRelic): string => t(`relic.${id}.text`, { n: RELIC_LEVELS[id][level] });
