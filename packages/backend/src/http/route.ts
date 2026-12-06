/**
 * Rota HTTP do Worker (SPEC-004 §4.1 item 8 · SPEC-008 §4.1: `/lobby`). Puro: URL ⇒ decisão.
 * `roomId` canônico em minúsculas (o mesmo nome sempre leva ao mesmo DO).
 */

import { DEFAULT_TIME_CONTROL, isTimeControl, type TimeControlId } from '@ttt/shared/contracts';

export { isTimeControl };

export const ROOM_PATH = /^\/room\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
export const LOBBY_PATH = '/lobby';
/** SPEC-008: criação interna da sala do Ghost Bot (só o lobby chama, via stub; o Worker nunca encaminha). */
export const GHOST_PATH = '/__internal/ghost-room';
export const TIME_CONTROL_PARAM = 'tc';
export const FALLBACK_TIME_CONTROL: TimeControlId = DEFAULT_TIME_CONTROL;

export type Route =
  | { readonly kind: 'health' }
  | { readonly kind: 'room'; readonly roomId: string; readonly timeControl: TimeControlId | null }
  | { readonly kind: 'lobby'; readonly timeControl: TimeControlId | null }
  | { readonly kind: 'error'; readonly status: 400 | 404; readonly code: string };

export function parseRoute(url: URL): Route {
  if (url.pathname === '/health') return { kind: 'health' };
  const match = ROOM_PATH.exec(url.pathname);
  const isLobby = url.pathname === LOBBY_PATH;
  if (!isLobby && (match === null || match[1] === undefined)) return { kind: 'error', status: 404, code: 'NOT_FOUND' };
  const tc = url.searchParams.get(TIME_CONTROL_PARAM);
  if (tc !== null && !isTimeControl(tc)) return { kind: 'error', status: 400, code: 'BAD_TIME_CONTROL' };
  if (isLobby || match === null || match[1] === undefined) return { kind: 'lobby', timeControl: tc };
  return { kind: 'room', roomId: match[1], timeControl: tc };
}

/** Controle de tempo efetivo: `?tc=` > `DEFAULT_TIME_CONTROL` válido > padrão. */
export function resolveTimeControl(requested: TimeControlId | null, configured: string | undefined): TimeControlId {
  if (requested !== null) return requested;
  return isTimeControl(configured) ? configured : FALLBACK_TIME_CONTROL;
}

/** Nome do DO do lobby de um modo (um lobby por modo de tempo — ADR-010 §1). */
export const lobbyName = (timeControl: TimeControlId): string => `lobby:${timeControl}`;
