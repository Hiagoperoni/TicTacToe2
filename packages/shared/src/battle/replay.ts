/**
 * Luta salva (SPEC-030 §2.9): guarda só as ações. O motor é determinístico, então refazê-las dá a
 * mesma luta, e um salvamento alterado cai na regra: ação ilegal lança `RangeError`.
 */

import type { BattleAction, BattleState } from '../contracts/battle';
import { battleEngine } from './engine';

export const act = (b: BattleState, action: BattleAction): BattleState =>
  action.by === 'technique' ? battleEngine.useTechnique(b, action.use) : battleEngine[action.by === 'player' ? 'playMove' : 'bossMove'](b, { board: action.board, cell: action.cell });

export const replay = (start: BattleState, actions: readonly BattleAction[]): BattleState => actions.reduce(act, start);
