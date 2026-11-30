/**
 * Rota HTTP do Worker (SPEC-004 §4.1 item 8). Puro: URL ⇒ decisão.
 * `roomId` canônico em minúsculas (o mesmo nome sempre leva ao mesmo DO).
 */

import { TIME_CONTROLS, type TimeControlId } from '../clock/fischer';

export const ROOM_PATH = /^\/room\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
export const TIME_CONTROL_PARAM = 'tc';
export const FALLBACK_TIME_CONTROL: TimeControlId = 'blitz';

export type Route =
  | { readonly kind: 'health' }
  | { readonly kind: 'room'; readonly roomId: string; readonly timeControl: TimeControlId | null }
  | { readonly kind: 'error'; readonly status: 400 | 404; readonly code: string };

export function isTimeControl(value: string | null | undefined): value is TimeControlId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(TIME_CONTROLS, value);
}

export function parseRoute(url: URL): Route {
  if (url.pathname === '/health') return { kind: 'health' };
  const match = ROOM_PATH.exec(url.pathname);
  if (match === null || match[1] === undefined) return { kind: 'error', status: 404, code: 'NOT_FOUND' };
  const tc = url.searchParams.get(TIME_CONTROL_PARAM);
  if (tc !== null && !isTimeControl(tc)) return { kind: 'error', status: 400, code: 'BAD_TIME_CONTROL' };
  return { kind: 'room', roomId: match[1], timeControl: tc };
}

/** Controle de tempo efetivo: `?tc=` > `DEFAULT_TIME_CONTROL` válido > padrão. */
export function resolveTimeControl(requested: TimeControlId | null, configured: string | undefined): TimeControlId {
  if (requested !== null) return requested;
  return isTimeControl(configured) ? configured : FALLBACK_TIME_CONTROL;
}
