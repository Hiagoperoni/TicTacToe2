/** "Deu Velha" (SPEC-017 §2.1): negar a trinca ao inimigo rende Mult para o próximo golpe. */

import type { BattleEvent, BattleState } from '../contracts/battle';
import { hasLine, microStatus, type GameState, type Move } from '../domain';

/** O lance ocupou a casa que completaria uma trinca do chefe. */
const blocks = (before: GameState, move: Move): boolean => before.player === 1 && hasLine(before.o[move.board]! | (1 << move.cell));

/** O Mata-moscas conta cada bloqueio, e a conta fica para o resto da campanha. */
const swat = (b: BattleState): BattleState => ({ ...b, relics: b.relics.map((r) => (r.id === 'matamoscas' ? { ...r, stack: (r.stack ?? 0) + 1 } : r)) });

/** Bloquear dá uma; empatar o quadrante, por lance de qualquer um, enche. */
export function gainVelha(from: BattleState, before: GameState, move: Move): BattleState {
  const { max } = from.config.velha;
  const blocked = blocks(before, move);
  const b = blocked && from.relics.some((r) => r.id === 'matamoscas') ? swat(from) : from;
  const cause = microStatus(b.game, move.board) === 'tied' ? 'tie' : blocked ? 'block' : null;
  if (cause === null) return b;
  const velha = cause === 'tie' ? max : Math.min(max, b.velha + 1);
  if (velha === b.velha) return b;
  const event: BattleEvent = { type: 'velha', gained: velha - b.velha, cause };
  return { ...b, velha, events: [...b.events, event] };
}
