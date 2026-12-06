import { describe, expect, it } from 'vitest';
import { decodeGameState } from '@ttt/shared/contracts';
import { legalMoves } from '@ttt/shared/domain';
import { RoomDO, STORAGE_KEYS, type RoomMeta } from '../src/adapters/durable-object';
import { GHOST_PATH } from '../src/http/route';
import type { RoomSnapshot } from '../src/room/snapshot';
import type { RoomEnv } from '../src/runtime/cf';
import { FakeSocket, FakeState, UPGRADED, fakeRuntime } from './support/fake-durable-object';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const URL_BASE = `https://edge.test/room/${ROOM}`;
const env = (over: Partial<RoomEnv> = {}): RoomEnv => ({
  ROOM: { idFromName: () => null, get: () => ({ fetch: async () => new Response(null) }) },
  RESUME_SECRET: 'segredo-de-teste',
  ...over,
});

function setup(envOver: Partial<RoomEnv> = {}) {
  const clock = { t: 1_000 };
  const state = new FakeState();
  const runtime = fakeRuntime(clock);
  const holder = { room: new RoomDO(state, env(envOver), runtime) };
  const connect = async (query = ''): Promise<FakeSocket> => {
    const res = await holder.room.fetch(new Request(`${URL_BASE}${query}`));
    expect(res.status).toBe(UPGRADED);
    const ws = runtime.pairs.at(-1);
    if (ws === undefined) throw new Error('sem socket');
    return ws;
  };
  const send = (ws: FakeSocket, event: unknown) => holder.room.webSocketMessage(ws, JSON.stringify(event));
  /** Simula hibernação: instância nova sobre o mesmo state (storage + sockets). */
  const hibernate = () => {
    holder.room = new RoomDO(state, env(envOver), runtime);
  };
  const snapshot = () => state.storage.data.get(STORAGE_KEYS.snapshot) as RoomSnapshot | undefined;
  return { clock, state, holder, connect, send, hibernate, snapshot };
}

type Ctx = ReturnType<typeof setup>;

async function seatBoth(ctx: Ctx) {
  const a = await ctx.connect();
  const b = await ctx.connect();
  await ctx.send(a, { type: 'JOIN_ROOM', roomId: ROOM, token: '' });
  await ctx.send(b, { type: 'JOIN_ROOM', roomId: ROOM, token: '' });
  return { a, b };
}

async function start(ctx: Ctx) {
  const seats = await seatBoth(ctx);
  await ctx.send(seats.a, { type: 'READY' });
  await ctx.send(seats.b, { type: 'READY' });
  return seats;
}

async function playFirstLegal(ctx: Ctx, a: FakeSocket, b: FakeSocket) {
  const snap = ctx.snapshot();
  if (snap === undefined) throw new Error('sem snapshot');
  const game = decodeGameState(snap.game);
  const move = legalMoves(game)[0];
  if (move === undefined) throw new Error('sem jogada');
  ctx.clock.t += 300;
  await ctx.send(game.player === 1 ? a : b, {
    type: 'SUBMIT_MOVE',
    sequence: snap.seq + 1,
    clientTime: ctx.clock.t,
    payload: { cellIndex: move.board * 9 + move.cell, macroIndex: move.board, microIndex: move.cell, dan: 'A.a', pieSwap: false },
  });
}

describe('RoomDO — adaptador Durable Object (SPEC-004 B7 · teste 9)', () => {
  it('fetch: rota inválida ⇒ 400; sem segredo ⇒ 500; válido ⇒ aceita socket com attachment opaco e grava a meta', async () => {
    const bad = setup();
    expect((await bad.holder.room.fetch(new Request('https://edge.test/x'))).status).toBe(400);
    const noSecret = setup({ RESUME_SECRET: '' });
    expect((await noSecret.holder.room.fetch(new Request(URL_BASE))).status).toBe(500);

    const ctx = setup({ DEFAULT_TIME_CONTROL: 'rapid' });
    const ws = await ctx.connect();
    expect(ctx.state.sockets).toEqual([ws]);
    expect(ws.deserializeAttachment()).toEqual({ conn: 'id-1' });
    expect(ctx.state.storage.data.get(STORAGE_KEYS.meta)).toEqual<RoomMeta>({ roomId: ROOM, timeControl: 'rapid' });
  });

  it('`?tc=` vale na criação da sala e é ignorado depois (meta imutável)', async () => {
    const ctx = setup();
    await ctx.connect('?tc=bullet');
    await ctx.connect('?tc=competitive');
    expect((ctx.state.storage.data.get(STORAGE_KEYS.meta) as RoomMeta).timeControl).toBe('bullet');
  });

  it('salva o snapshot a cada transição e mantém um único alarme no prazo mais próximo', async () => {
    const ctx = setup();
    const { a } = await seatBoth(ctx);
    expect(ctx.snapshot()?.status).toBe('READY_CHECK');
    expect(ctx.state.storage.alarm).toBe(ctx.snapshot()?.readyDeadline);
    expect(a.last('ROOM_STATE_SNAPSHOT')).toMatchObject({ status: 'READY_CHECK' });
  });

  it('partida em andamento sobrevive à hibernação: instância nova continua do storage', async () => {
    const ctx = setup();
    const { a, b } = await start(ctx);
    expect(a.last('SESSION_ISSUED')).toMatchObject({ player: 1 });
    expect(b.last('SESSION_ISSUED')).toMatchObject({ player: 2 });
    await playFirstLegal(ctx, a, b);
    ctx.hibernate();
    await playFirstLegal(ctx, a, b);
    expect(ctx.snapshot()?.seq).toBe(2);
    expect(b.last('MOVE_ACCEPTED')).toMatchObject({ sequence: 2 });
  });

  it('desistência ⇒ GAME_OVER para os dois e purge total (storage e alarme vazios)', async () => {
    const ctx = setup();
    const { a, b } = await start(ctx);
    await ctx.send(a, { type: 'SURRENDER' });
    expect(b.last('GAME_OVER')).toEqual({ type: 'GAME_OVER', winner: 2, reason: 'RESIGNATION' });
    expect(ctx.state.storage.data.size).toBe(0);
    expect(ctx.state.storage.alarm).toBeNull();
  });

  it('alarm() após hibernação encerra o ready-check expirado e fecha os sockets', async () => {
    const ctx = setup();
    const { a, b } = await seatBoth(ctx);
    ctx.hibernate();
    ctx.clock.t = (ctx.state.storage.alarm ?? 0) + 1;
    await ctx.holder.room.alarm();
    expect(a.last('ERROR')).toEqual({ type: 'ERROR', code: 'READY_TIMEOUT' });
    expect([a.closedWith, b.closedWith]).toEqual([1000, 1000]);
    expect(ctx.state.storage.data.size).toBe(0);
  });

  it('queda em jogo ⇒ graça; reconexão com resume_token por socket novo retoma a partida', async () => {
    const ctx = setup();
    const { a, b } = await start(ctx);
    const token = a.last('SESSION_ISSUED');
    if (token?.type !== 'SESSION_ISSUED') throw new Error('sem token');
    a.close(1006);
    await ctx.holder.room.webSocketClose(a);
    expect(b.last('OPPONENT_STATUS')).toMatchObject({ status: 'DISCONNECTED' });
    ctx.hibernate();
    const again = await ctx.connect();
    await ctx.send(again, { type: 'JOIN_ROOM', roomId: ROOM, token: token.resumeToken });
    expect(again.last('ROOM_STATE_SNAPSHOT')).toMatchObject({ status: 'IN_PROGRESS' });
    expect(b.last('OPPONENT_STATUS')).toMatchObject({ status: 'RECONNECTED' });
  });

  it('frame binário segue o mesmo caminho; frame > 16 KB fecha com 1009', async () => {
    const ctx = setup();
    const ws = await ctx.connect();
    const bytes = new TextEncoder().encode(JSON.stringify({ type: 'JOIN_ROOM', roomId: ROOM, token: '' }));
    await ctx.holder.room.webSocketMessage(ws, bytes.buffer as ArrayBuffer);
    expect(ws.last('ROOM_STATE_SNAPSHOT')).toMatchObject({ status: 'WAITING_PLAYERS' });
    await ctx.holder.room.webSocketMessage(ws, 'x'.repeat(16 * 1024 + 1));
    expect(ws.closedWith).toBe(1009);
  });

  it('fila serial: mensagens concorrentes são aplicadas na ordem de chegada', async () => {
    const ctx = setup();
    const a = await ctx.connect();
    const b = await ctx.connect();
    await Promise.all([
      ctx.send(a, { type: 'JOIN_ROOM', roomId: ROOM, token: '' }),
      ctx.send(b, { type: 'JOIN_ROOM', roomId: ROOM, token: '' }),
      ctx.send(a, { type: 'READY' }),
      ctx.send(b, { type: 'READY' }),
    ]);
    expect(ctx.snapshot()?.status).toBe('IN_PROGRESS');
  });

  it('socket sem attachment válido é ignorado sem derrubar a sala', async () => {
    const ctx = setup();
    await seatBoth(ctx);
    const stray = new FakeSocket();
    await expect(ctx.holder.room.webSocketMessage(stray, '{"type":"READY"}')).resolves.toBeUndefined();
    expect(stray.sent).toEqual([]);
    expect(ctx.snapshot()?.status).toBe('READY_CHECK');
  });

  it('SPEC-008: caminho interno cria a sala do bot uma vez (201, depois 409); corpo ruim ⇒ 400; GET ⇒ 405', async () => {
    const ctx = setup();
    const ghost = (body: unknown, method = 'POST') =>
      ctx.holder.room.fetch(new Request(`https://room.internal${GHOST_PATH}`, method === 'POST' ? { method, body: JSON.stringify(body) } : { method }));
    expect((await ghost(null, 'GET')).status).toBe(405);
    expect((await ghost({ roomId: ROOM, timeControl: 'bullet' })).status).toBe(400);
    expect((await ghost({ roomId: ROOM, timeControl: 'bullet', seed: 7, extra: 1 })).status).toBe(400);
    expect((await ghost({ roomId: ROOM, timeControl: 'bullet', seed: 7 })).status).toBe(201);
    expect((await ghost({ roomId: ROOM, timeControl: 'bullet', seed: 8 })).status).toBe(409);
    expect(ctx.snapshot()).toMatchObject({ botSeed: 7, timeControl: 'bullet', status: 'WAITING_PLAYERS' });
    expect(ctx.state.storage.alarm).not.toBeNull();

    const human = await ctx.connect();
    await ctx.send(human, { type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    await ctx.send(human, { type: 'READY' });
    expect(ctx.snapshot()?.status).toBe('IN_PROGRESS');
  });
});
