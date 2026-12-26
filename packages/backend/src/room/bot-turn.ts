/**
 * Vez do Ghost Bot na sala (SPEC-008 §4.2). Puro: decide quando o bot joga
 * (`botMoveAt`, entregue pelo alarme único) e aplica a jogada pelo mesmo caminho
 * autoritativo da jogada humana (invariante 3).
 */

import { decodeGameState, toMovePayload } from '@ttt/shared/contracts';
import { isLegalMove, type Move } from '@ttt/shared/domain';
import { remainingNow } from '../clock/fischer';
import { moveSeed, thinkMs } from '../bot/think';
import { keep, playMove, type StepContext, type StepResult } from './play';
import { isBotSeat, playerOfSeat, seatIndexBy, type RoomSnapshot } from './snapshot';

/** Índice do assento do bot, ou -1. */
export const botIndex = (s: RoomSnapshot): 0 | 1 | -1 => seatIndexBy(s, (seat) => isBotSeat(seat));

/** É a vez do bot, com o relógio correndo? */
function botToMove(s: RoomSnapshot): boolean {
  const idx = botIndex(s);
  return idx !== -1 && s.status === 'IN_PROGRESS' && s.clock !== null && s.clock.turnStartedAt !== null && playerOfSeat(idx) === s.game.player;
}

/**
 * Normaliza `botMoveAt` depois de cada passo: agenda a reflexão quando a vez passa
 * ao bot; limpa fora da vez, na graça ou no fim (invariante 5).
 */
export function scheduleBot(s: RoomSnapshot | null, ctx: StepContext): RoomSnapshot | null {
  if (s === null || s.botSeed === undefined || s.botSeed === null) return s;
  if (!botToMove(s) || s.clock === null) return s.botMoveAt == null ? s : { ...s, botMoveAt: null };
  if (s.botMoveAt != null) return s;
  const clocks = remainingNow(s.clock, ctx.now);
  const remaining = s.game.player === 1 ? clocks.p1 : clocks.p2;
  const delay = thinkMs(decodeGameState(s.game), remaining, moveSeed(s.botSeed, s.seq));
  return { ...s, botMoveAt: ctx.now + delay };
}

/** O alarme chegou ao prazo do bot? */
export const botDue = (s: RoomSnapshot, now: number): boolean => botToMove(s) && s.botMoveAt != null && s.botMoveAt <= now;

/** Semente da busca desta jogada (determinismo: sala + sequência). */
export const botSearchSeed = (s: RoomSnapshot): number => moveSeed(s.botSeed ?? 0, s.seq);

/** Aplica a jogada escolhida pelo cérebro; fora da vez ou ilegal ⇒ descarta (reagenda). */
export function onBotMove(s: RoomSnapshot, move: Move, ctx: StepContext): StepResult {
  const idx = botIndex(s);
  if (idx === -1 || !botToMove(s) || !isLegalMove(decodeGameState(s.game), move)) return keep({ ...s, botMoveAt: null });
  return playMove(s, idx, toMovePayload(move), ctx);
}
