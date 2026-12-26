/**
 * Partida online ativa da aba (SPEC-008 · achado da auditoria A5): recarregar a página
 * no meio da partida não pode perdê-la. Guardamos só `roomId`, modo e tipo de oponente
 * em `sessionStorage` (some ao fechar a aba; Zero-PII). A retomada só acontece se
 * ainda houver `resume_token` para a sala — o cliente o apaga no `GAME_OVER`.
 */

import { OpponentKindSchema, TimeControlIdSchema, type OpponentKind, type TimeControlId } from '@ttt/shared/contracts';
import { z } from 'zod';
import type { TokenStore } from '../net/room-client';

export const ACTIVE_ROOM_KEY = 'ttt.online.active';

export interface ActiveRoom {
  readonly roomId: string;
  readonly timeControl: TimeControlId;
  readonly opponent: OpponentKind;
}

const ActiveRoomSchema = z.object({ roomId: z.string().uuid(), timeControl: TimeControlIdSchema, opponent: OpponentKindSchema }).strict();

type KeyValue = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function saveActiveRoom(storage: KeyValue, room: ActiveRoom): void {
  storage.setItem(ACTIVE_ROOM_KEY, JSON.stringify(room));
}

export function clearActiveRoom(storage: KeyValue): void {
  storage.removeItem(ACTIVE_ROOM_KEY);
}

/** Partida a retomar: registro válido e com token vivo; senão limpa e devolve `null`. */
export function resumableRoom(storage: KeyValue, tokens: TokenStore): ActiveRoom | null {
  const raw = storage.getItem(ACTIVE_ROOM_KEY);
  if (raw === null) return null;
  let parsed: ActiveRoom | null = null;
  try {
    const result = ActiveRoomSchema.safeParse(JSON.parse(raw));
    parsed = result.success ? result.data : null;
  } catch {
    parsed = null;
  }
  if (parsed === null || tokens.get(parsed.roomId) === null) {
    clearActiveRoom(storage);
    return null;
  }
  return parsed;
}
