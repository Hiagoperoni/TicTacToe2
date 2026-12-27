/**
 * Convite por link (SPEC-008 R8.8 · ADR-010 §5): `#room=<uuid-v4>&tc=<modo>`.
 * O UUID v4 é a capacidade de entrar na sala; nada mais vai na URL (Zero-PII).
 */

import { DEFAULT_TIME_CONTROL, isTimeControl, type TimeControlId } from '@ttt/shared/contracts';

export interface Invite {
  readonly roomId: string;
  readonly timeControl: TimeControlId;
}

/** Mesmo formato aceito pela rota do servidor (UUID v4 em minúsculas). */
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const INVITE_KEYS = { room: 'room', timeControl: 'tc' } as const;

/** Link absoluto para compartilhar: a página atual sem query/hash + o convite no hash. */
export function buildInviteLink(pageHref: string, invite: Invite): string {
  const url = new URL(pageHref);
  url.search = '';
  const params = new URLSearchParams({ [INVITE_KEYS.room]: invite.roomId, [INVITE_KEYS.timeControl]: invite.timeControl });
  url.hash = params.toString();
  return url.toString();
}

/** Lê o convite do `location.hash`; inválido ou ausente ⇒ `null`. */
export function parseInvite(hash: string): Invite | null {
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
  const roomId = params.get(INVITE_KEYS.room)?.toLowerCase() ?? '';
  if (!UUID_V4.test(roomId)) return null;
  const tc = params.get(INVITE_KEYS.timeControl);
  if (tc !== null && !isTimeControl(tc)) return null;
  return { roomId, timeControl: tc ?? DEFAULT_TIME_CONTROL };
}

/** O endereço trouxe um convite, válido ou não. */
export const hasInvite = (hash: string): boolean => new URLSearchParams(hash.replace(/^#/, '')).has(INVITE_KEYS.room);

/** Sala nova para convite (UUID v4 do navegador). */
export function newInviteRoomId(random: () => string = () => crypto.randomUUID()): string {
  return random().toLowerCase();
}
