/** Por que uma partida sem três em linha teve vencedor (SPEC-036 §9): empate em tudo é do O. */

import { bitCount, type GameState } from '@ttt/shared/domain';
import type { MessageKey } from '../i18n/types';

const sum = (masks: ArrayLike<number>): number => Array.from(masks, bitCount).reduce((n, m) => n + m, 0);

export const tiebreakKey = (s: Pick<GameState, 'x' | 'o' | 'macroX' | 'macroO'>): MessageKey =>
  bitCount(s.macroX) === bitCount(s.macroO) && sum(s.x) === sum(s.o) ? 'result.tieAll' : 'result.tiebreak';
