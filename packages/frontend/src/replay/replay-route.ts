/**
 * Entrada por link (SPEC-009 I10): `#replay=…` vira um registro validado, um aviso
 * de link inválido, ou nada (outro hash, ex.: convite `#room=`).
 */

import type { MatchRecord } from '@ttt/shared/contracts';
import { parseReplayHash } from '@ttt/shared/notation';

export type ReplayLink = { readonly kind: 'none' } | { readonly kind: 'ok'; readonly record: MatchRecord } | { readonly kind: 'invalid' };

export function readReplayLink(hash: string): ReplayLink {
  const parsed = parseReplayHash(hash);
  if (parsed === null) return { kind: 'none' };
  return parsed.ok ? { kind: 'ok', record: parsed.value } : { kind: 'invalid' };
}

/** Remove o hash sem recarregar: o F5 não reabre o replay. */
export function clearHash(win: Pick<Window, 'history' | 'location'>): void {
  win.history.replaceState(null, '', win.location.pathname + win.location.search);
}
