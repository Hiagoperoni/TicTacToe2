import { describe, expect, it } from 'vitest';
import { MockLobby, type MockLobbyOutcome } from '../../src/mocks/mock-lobby';
import { MockRoom } from '../../src/mocks/mock-room';
import { createLobbyClient, type LobbyFailure } from '../../src/net/lobby-client';
import type { Timers } from '../../src/net/room-client';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const flush = () => new Promise((r) => setTimeout(r, 0));

function setup(outcome: MockLobbyOutcome) {
  const pending: Array<{ fn: () => void; ms: number }> = [];
  const timers: Timers = { setTimeout: (fn, ms) => pending.push({ fn, ms }), clearTimeout: () => void pending.splice(0) };
  const lobby = new MockLobby({ outcome, timers, newRoomId: () => ROOM });
  const client = createLobbyClient({ serverUrl: 'ws://mock', timeControl: 'bullet', socketFactory: lobby.factory });
  const events: unknown[] = [];
  const failures: LobbyFailure[] = [];
  client.onEvent((e) => events.push(e));
  client.onFailure((f) => failures.push(f));
  return { lobby, client, events, failures, pending };
}

describe('MockLobby (SPEC-008 A2)', () => {
  it('fila ⇒ MATCH_FOUND bot após o atraso, dentro do contrato', async () => {
    const ctx = setup({ kind: 'match', opponent: 'bot', afterMs: 15_000 });
    ctx.client.start();
    await flush();
    expect(ctx.events).toEqual([{ type: 'QUEUE_STATUS', timeControl: 'bullet', fallbackInMs: 15_000 }]);
    expect(ctx.pending.map((p) => p.ms)).toEqual([15_000]);
    ctx.pending[0]?.fn();
    await flush();
    expect(ctx.events.at(-1)).toEqual({ type: 'MATCH_FOUND', roomId: ROOM, timeControl: 'bullet', opponent: 'bot' });
    expect(ctx.lobby.matches).toEqual([ROOM]);
  });

  it('cancelar antes do match limpa o timer', async () => {
    const ctx = setup({ kind: 'match', opponent: 'human', afterMs: 2_000 });
    ctx.client.start();
    await flush();
    ctx.client.cancel();
    expect(ctx.pending).toEqual([]);
    expect(ctx.failures).toEqual([]);
  });

  it('erro e queda viram falhas do cliente', async () => {
    const full = setup({ kind: 'error', code: 'QUEUE_FULL' });
    full.client.start();
    const down = setup({ kind: 'drop' });
    down.client.start();
    await flush();
    await flush();
    expect(full.failures).toEqual(['QUEUE_FULL']);
    expect(down.failures).toEqual(['UNREACHABLE']);
  });
});

describe('MockRoom — convite (SPEC-008)', () => {
  it('com waitForOpponent a sala fica em WAITING_PLAYERS até o amigo chegar', async () => {
    const room = new MockRoom({ roomId: ROOM, waitForOpponent: true });
    const statuses: string[] = [];
    const handle = room.factory('ws://mock', {
      onOpen: () => handle.send(JSON.stringify({ type: 'JOIN_ROOM', roomId: ROOM, token: '' })),
      onMessage: (raw) => {
        const e = JSON.parse(raw) as { type: string; status?: string };
        if (e.type === 'ROOM_STATE_SNAPSHOT') statuses.push(e.status ?? '');
      },
      onClose: () => undefined,
    });
    await flush();
    await flush();
    expect(statuses).toEqual(['WAITING_PLAYERS']);
    room.opponentArrives();
    await flush();
    expect(statuses).toEqual(['WAITING_PLAYERS', 'READY_CHECK']);
  });
});
