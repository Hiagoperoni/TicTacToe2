import { describe, expect, it } from 'vitest';
import { LobbyServerEventSchema, type LobbyServerEvent } from '@ttt/shared/contracts';
import { RoomDO } from '../src/adapters/durable-object';
import { LOBBY_STORAGE_KEYS, LobbyDO, type LobbyRuntime } from '../src/adapters/lobby-durable-object';
import { GHOST_PATH } from '../src/http/route';
import { LOBBY_CONFIG } from '../src/lobby/pairing';
import type { RoomSnapshot } from '../src/room/snapshot';
import type { RoomEnv } from '../src/runtime/cf';
import { FakeSocket, FakeState, UPGRADED, fakeRuntime } from './support/fake-durable-object';

const uuid = (n: number) => `c0b00000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
const lobbyEvents = (ws: FakeSocket): LobbyServerEvent[] => ws.sent.map((raw) => LobbyServerEventSchema.parse(JSON.parse(raw)));

/** Lobby + namespace de salas reais (RoomDO sobre FakeState) para o fallback. */
function setup(opts: { roomStatus?: number } = {}) {
  const clock = { t: 1_000 };
  const rooms = new Map<string, { state: FakeState; room: RoomDO }>();
  const ghostCalls: string[] = [];
  let roomIds = 0;
  const env: RoomEnv = {
    RESUME_SECRET: 'segredo',
    DEFAULT_TIME_CONTROL: 'blitz',
    ROOM: {
      idFromName: (name) => name,
      get: (id) => ({
        fetch: async (request) => {
          ghostCalls.push(`${request.method} ${new URL(request.url).pathname}`);
          if (opts.roomStatus !== undefined) return new Response(null, { status: opts.roomStatus });
          const name = String(id);
          const entry = rooms.get(name) ?? { state: new FakeState(), room: undefined as unknown as RoomDO };
          if (!rooms.has(name)) {
            entry.room = new RoomDO(entry.state, env, fakeRuntime(clock));
            rooms.set(name, entry);
          }
          return entry.room.fetch(request);
        },
      }),
    },
  };
  const state = new FakeState();
  const base = fakeRuntime(clock, 0.5);
  const runtime: LobbyRuntime = { ...base, newRoomId: () => uuid((roomIds += 1)) };
  const lobby = new LobbyDO(state, env, runtime);
  const join = async (query = '?tc=bullet'): Promise<FakeSocket> => {
    const res = await lobby.fetch(new Request(`https://edge.test/lobby${query}`, { headers: { upgrade: 'websocket' } }));
    expect(res.status).toBe(UPGRADED);
    const ws = base.pairs.at(-1);
    if (ws === undefined) throw new Error('sem socket');
    return ws;
  };
  return { clock, state, lobby, join, rooms, ghostCalls };
}

describe('LobbyDO — adaptador do lobby (SPEC-008 B4)', () => {
  it('rota errada ⇒ 400; primeiro ticket recebe QUEUE_STATUS e o alarme do fallback', async () => {
    const ctx = setup();
    expect((await ctx.lobby.fetch(new Request(`https://edge.test/room/${uuid(9)}`))).status).toBe(400);
    const a = await ctx.join();
    expect(lobbyEvents(a)).toEqual([{ type: 'QUEUE_STATUS', timeControl: 'bullet', fallbackInMs: LOBBY_CONFIG.fallbackAfterMs }]);
    expect(ctx.state.storage.alarm).toBe(1_000 + LOBBY_CONFIG.fallbackAfterMs);
    expect(ctx.state.storage.data.get(LOBBY_STORAGE_KEYS.meta)).toBe('bullet');
  });

  it('dois jogadores recebem o mesmo roomId (humano), são fechados com 1000 e o alarme some', async () => {
    const ctx = setup();
    const a = await ctx.join();
    ctx.clock.t += 2_000;
    const b = await ctx.join();
    const found = (ws: FakeSocket) => lobbyEvents(ws).find((e) => e.type === 'MATCH_FOUND');
    expect(found(a)).toEqual({ type: 'MATCH_FOUND', roomId: uuid(1), timeControl: 'bullet', opponent: 'human' });
    expect(found(b)).toEqual(found(a));
    expect([a.closedWith, b.closedWith]).toEqual([1000, 1000]);
    expect(ctx.state.storage.alarm).toBeNull();
    const c = await ctx.join(); // terceiro começa fila nova
    expect(lobbyEvents(c)[0]?.type).toBe('QUEUE_STATUS');
  });

  it('fallback: sozinho por 15 s ⇒ sala criada com o bot pelo caminho interno e MATCH_FOUND bot', async () => {
    const ctx = setup();
    const a = await ctx.join();
    ctx.clock.t += LOBBY_CONFIG.fallbackAfterMs;
    await ctx.lobby.alarm();
    expect(ctx.ghostCalls).toEqual([`POST ${GHOST_PATH}`]);
    expect(lobbyEvents(a).at(-1)).toEqual({ type: 'MATCH_FOUND', roomId: uuid(1), timeControl: 'bullet', opponent: 'bot' });
    expect(a.closedWith).toBe(1000);
    const room = ctx.rooms.get(uuid(1));
    const snap = room?.state.storage.data.get('snapshot') as RoomSnapshot | undefined;
    expect(snap?.seats[1]).toMatchObject({ kind: 'bot', ready: true });
    expect(snap?.timeControl).toBe('bullet');
    expect(ctx.state.storage.alarm).toBeNull();
  });

  it('falha ao criar a sala do bot ⇒ BOT_UNAVAILABLE + 1011', async () => {
    const ctx = setup({ roomStatus: 409 });
    const a = await ctx.join();
    ctx.clock.t += LOBBY_CONFIG.fallbackAfterMs;
    await ctx.lobby.alarm();
    expect(lobbyEvents(a).at(-1)).toEqual({ type: 'ERROR', code: 'BOT_UNAVAILABLE' });
    expect(a.closedWith).toBe(1011);
  });

  it('quem cancela (fecha) não é pareado; frame do cliente ⇒ BAD_MESSAGE + 1008', async () => {
    const ctx = setup();
    const a = await ctx.join();
    a.close(1000);
    await ctx.lobby.webSocketClose(a);
    expect(ctx.state.storage.alarm).toBeNull();
    const b = await ctx.join();
    expect(lobbyEvents(b)[0]?.type).toBe('QUEUE_STATUS');
    await ctx.lobby.webSocketMessage(b);
    expect(lobbyEvents(b).at(-1)).toEqual({ type: 'ERROR', code: 'BAD_MESSAGE' });
    expect(b.closedWith).toBe(1008);
  });

  it('ticket já pareado não volta à fila após "hibernação"', async () => {
    const ctx = setup();
    const a = await ctx.join();
    ctx.clock.t += LOBBY_CONFIG.fallbackAfterMs;
    await ctx.lobby.alarm();
    a.closedWith = null; // simula socket ainda listado pelo runtime antes do close completar
    const again = new LobbyDO(ctx.state, { ROOM: { idFromName: () => '', get: () => ({ fetch: async () => new Response(null, { status: 500 }) }) } }, {
      ...fakeRuntime(ctx.clock),
      newRoomId: () => uuid(99),
    });
    await again.alarm();
    expect(ctx.ghostCalls).toHaveLength(1);
  });
});
