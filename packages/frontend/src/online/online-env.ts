/**
 * Monta as portas do modo online (SPEC-008 §4.3): servidor real (`ws`) ou mocks em
 * memória (`mock`, para dev/auditoria visual sem backend). Escolha por
 * `VITE_ONLINE_TRANSPORT`; URL por `VITE_ROOM_SERVER_URL`. Nada fixo no código.
 */

import { MockLobby } from '../mocks/mock-lobby';
import { MockRoom } from '../mocks/mock-room';
import type { OnlineTransport } from '../net/config';
import { browserSocketFactory, browserTimers, memoryTokenStore, storageTokenStore } from '../net/room-client';
import { pageHref } from '../platform/page-url';
import { safeStorage } from '../platform/safe-storage';
import { newInviteRoomId } from '../net/room-link';
import type { OnlineEnv } from '../session/online-flow';

/** Ritmo do modo mock: rápido o bastante para auditoria visual, honesto no texto. */
export const MOCK_ONLINE_CONFIG = {
  /** Tempo até o "match" no mock (e prazo do Bot mostrado na fila). */
  matchAfterMs: 4_000,
  opponent: 'bot',
  /** Convite no mock: o "amigo" abre o link depois disto. */
  friendArrivesMs: 3_000,
  /** Reflexão do oponente fake (deixa "Bot pensando…" visível). */
  opponentDelayMs: 1_500,
} as const;

/** Bloqueado ou cheio, a sala segue: só não volta depois de recarregar. */
const sessionTokens = () => storageTokenStore(safeStorage('sessionStorage'));

export function createOnlineEnv(transport: OnlineTransport, serverUrl: string): OnlineEnv {
  const base = {
    serverUrl,
    timers: browserTimers,
    now: () => Date.now(),
    newRoomId: () => newInviteRoomId(),
    pageHref,
  };
  if (transport === 'ws') {
    return { ...base, roomSocketFactory: () => browserSocketFactory, lobbySocketFactory: browserSocketFactory, tokens: sessionTokens() };
  }
  const rooms = new Map<string, MockRoom>();
  const invites = new Set<string>();
  const roomOf = (id: string) => {
    const room =
      rooms.get(id) ??
      new MockRoom({
        roomId: id,
        waitForOpponent: invites.has(id),
        clockFromUrl: true,
        now: base.now,
        timers: browserTimers,
        opponentDelayMs: MOCK_ONLINE_CONFIG.opponentDelayMs,
      });
    rooms.set(id, room);
    return room;
  };
  const lobby = new MockLobby({
    outcome: { kind: 'match', opponent: MOCK_ONLINE_CONFIG.opponent, afterMs: MOCK_ONLINE_CONFIG.matchAfterMs },
    fallbackMs: MOCK_ONLINE_CONFIG.matchAfterMs,
    timers: browserTimers,
    newRoomId: base.newRoomId,
  });
  return {
    ...base,
    newRoomId: () => {
      const id = base.newRoomId();
      invites.add(id); // só o convite pede sala nova ao env; a fila usa o id do lobby
      return id;
    },
    roomSocketFactory: (id) => roomOf(id).factory,
    lobbySocketFactory: lobby.factory,
    tokens: memoryTokenStore(),
    onInviteOpened: (id) => void browserTimers.setTimeout(() => roomOf(id).opponentArrives(), MOCK_ONLINE_CONFIG.friendArrivesMs),
  };
}
