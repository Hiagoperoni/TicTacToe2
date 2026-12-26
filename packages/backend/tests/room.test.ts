import { describe, expect, it } from 'vitest';
import type { ServerEvent } from '@ttt/shared/contracts';
import { decodeGameState } from '@ttt/shared/contracts';
import { legalMoves } from '@ttt/shared/domain';
import { createMemoryRoom } from '../src/adapters/memory';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const SECRET = 'segredo-de-teste';

function setup(opts: { random?: number } = {}) {
  const clock = { t: 1_000 };
  let ids = 0;
  const room = createMemoryRoom({
    roomId: ROOM,
    secret: SECRET,
    timeControl: 'bullet',
    now: () => clock.t,
    random: () => opts.random ?? 0.9,
    newId: () => `p-${(ids += 1)}`,
  });
  const send = (conn: string, event: unknown) => room.engine.message(conn, JSON.stringify(event));
  const inbox = (conn: string): readonly ServerEvent[] => room.transport.inbox(conn);
  const last = (conn: string, type: ServerEvent['type']) => [...inbox(conn)].reverse().find((e) => e.type === type);
  return { room, clock, send, inbox, last };
}

type Ctx = ReturnType<typeof setup>;

async function startMatch(ctx: Ctx) {
  await ctx.send('c1', { type: 'JOIN_ROOM', roomId: ROOM, token: '' });
  await ctx.send('c2', { type: 'JOIN_ROOM', roomId: ROOM, token: '' });
  await ctx.send('c1', { type: 'READY' });
  await ctx.send('c2', { type: 'READY' });
}

/** Joga a 1ª jogada legal pelo jogador da vez; devolve false se a partida acabou. */
async function playOne(ctx: Ctx, seq: number): Promise<boolean> {
  const snap = ctx.room.engine.snapshot();
  if (snap === null || snap.status !== 'IN_PROGRESS') return false;
  const state = decodeGameState(snap.game);
  const move = legalMoves(state)[0];
  if (move === undefined) return false;
  const conn = state.player === 1 ? 'c1' : 'c2';
  ctx.clock.t += 250;
  await ctx.send(conn, {
    type: 'SUBMIT_MOVE',
    sequence: seq,
    clientTime: ctx.clock.t,
    payload: { cellIndex: move.board * 9 + move.cell, macroIndex: move.board, microIndex: move.cell, dan: 'A.a', pieSwap: false },
  });
  return true;
}

describe('sala autoritativa — integração via adaptador em memória (SPEC-004 B6)', () => {
  it('2 clientes completam uma partida ponta a ponta; sala é purgada no fim', async () => {
    const ctx = setup();
    await startMatch(ctx);
    expect(ctx.last('c1', 'SESSION_ISSUED')).toMatchObject({ player: 1 });
    expect(ctx.last('c2', 'SESSION_ISSUED')).toMatchObject({ player: 2 });
    expect(ctx.last('c1', 'ROOM_STATE_SNAPSHOT')).toMatchObject({ status: 'IN_PROGRESS' });
    let seq = 1;
    while (await playOne(ctx, seq)) seq += 1;
    expect(ctx.last('c1', 'GAME_OVER')).toBeDefined();
    expect(ctx.last('c2', 'GAME_OVER')).toEqual(ctx.last('c1', 'GAME_OVER'));
    expect(ctx.room.engine.snapshot()).toBeNull();
    expect(ctx.room.scheduler.alarmAt).toBeNull();
  });

  it('sorteio do lado inicial troca os assentos quando random < 0.5', async () => {
    const ctx = setup({ random: 0.1 });
    await startMatch(ctx);
    expect(ctx.last('c1', 'SESSION_ISSUED')).toMatchObject({ player: 2 });
  });

  it('jogada ilegal, fora da vez ou fora de ordem não altera o estado', async () => {
    const ctx = setup();
    await startMatch(ctx);
    const before = ctx.room.engine.snapshot();
    const bad = { cellIndex: 5, macroIndex: 0, microIndex: 4, dan: 'A.a', pieSwap: false };
    await ctx.send('c1', { type: 'SUBMIT_MOVE', sequence: 1, clientTime: 0, payload: bad });
    expect(ctx.last('c1', 'MOVE_REJECTED')).toMatchObject({ reason: 'MALFORMED_MOVE' });
    const move = { cellIndex: 40, macroIndex: 4, microIndex: 4, dan: 'A.a', pieSwap: false };
    await ctx.send('c2', { type: 'SUBMIT_MOVE', sequence: 1, clientTime: 0, payload: move });
    expect(ctx.last('c2', 'MOVE_REJECTED')).toMatchObject({ reason: 'NOT_YOUR_TURN' });
    await ctx.send('c1', { type: 'SUBMIT_MOVE', sequence: 7, clientTime: 0, payload: move });
    expect(ctx.last('c1', 'ERROR')).toMatchObject({ code: 'OUT_OF_ORDER' });
    expect(ctx.room.engine.snapshot()).toEqual(before);
    await ctx.send('c1', { type: 'SUBMIT_MOVE', sequence: 1, clientTime: 0, payload: move });
    await ctx.send('c2', { type: 'SUBMIT_MOVE', sequence: 2, clientTime: 0, payload: move });
    expect(ctx.last('c2', 'MOVE_REJECTED')).toMatchObject({ reason: 'ILLEGAL_MOVE' });
  });

  it('queda ⇒ graça de 30 s ⇒ retomada com token em nova conexão', async () => {
    const ctx = setup();
    await startMatch(ctx);
    await playOne(ctx, 1);
    const token = (ctx.last('c2', 'SESSION_ISSUED') as Extract<ServerEvent, { type: 'SESSION_ISSUED' }>).resumeToken;
    await ctx.room.engine.close('c2');
    expect(ctx.last('c1', 'OPPONENT_STATUS')).toEqual({ type: 'OPPONENT_STATUS', status: 'DISCONNECTED', graceMs: 30_000 });
    expect(ctx.room.scheduler.alarmAt).toBe(ctx.clock.t + 30_000);
    ctx.clock.t += 5_000;
    await ctx.send('c3', { type: 'JOIN_ROOM', roomId: ROOM, token });
    expect(ctx.last('c3', 'SESSION_ISSUED')).toMatchObject({ player: 2 });
    expect(ctx.last('c3', 'ROOM_STATE_SNAPSHOT')).toMatchObject({ status: 'IN_PROGRESS', sequence: 1 });
    expect(ctx.last('c1', 'OPPONENT_STATUS')).toMatchObject({ status: 'RECONNECTED' });
  });

  it('graça expirada ⇒ W.O. para quem ficou', async () => {
    const ctx = setup();
    await startMatch(ctx);
    await ctx.room.engine.close('c2');
    ctx.clock.t += 30_001;
    await ctx.room.engine.alarm();
    expect(ctx.last('c1', 'GAME_OVER')).toEqual({ type: 'GAME_OVER', winner: 1, reason: 'WO' });
  });

  it('bandeira cai pelo alarme ⇒ TIMEOUT', async () => {
    const ctx = setup();
    await startMatch(ctx);
    ctx.clock.t += 60_001;
    await ctx.room.engine.alarm();
    expect(ctx.last('c2', 'GAME_OVER')).toEqual({ type: 'GAME_OVER', winner: 2, reason: 'TIMEOUT' });
  });

  it('desistência encerra com RESIGNATION', async () => {
    const ctx = setup();
    await startMatch(ctx);
    await ctx.send('c1', { type: 'SURRENDER' });
    expect(ctx.last('c2', 'GAME_OVER')).toEqual({ type: 'GAME_OVER', winner: 2, reason: 'RESIGNATION' });
  });

  it('reidrata após "hibernação": nova instância com o mesmo storage continua a partida', async () => {
    const ctx = setup();
    await startMatch(ctx);
    await playOne(ctx, 1);
    ctx.room.rehydrate();
    expect(ctx.room.engine.snapshot()).toBeNull(); // memória perdida até o próximo evento
    await ctx.send('c2', { type: 'PING_SYNC', clientTime: 0 });
    expect(ctx.room.engine.snapshot()).toMatchObject({ seq: 1, status: 'IN_PROGRESS' });
    expect(await playOne(ctx, 2)).toBe(true);
    expect(ctx.last('c1', 'MOVE_ACCEPTED')).toMatchObject({ sequence: 2 });
  });

  it('protocolo: JSON inválido, frame grande, flood e sala cheia', async () => {
    const ctx = setup();
    await ctx.room.engine.message('c0', '{oops');
    expect(ctx.last('c0', 'ERROR')).toMatchObject({ code: 'BAD_MESSAGE' });
    await ctx.room.engine.message('c0', 'x'.repeat(17 * 1024));
    expect(ctx.room.transport.closedWith('c0')).toBe(1009);
    await startMatch(ctx);
    await ctx.send('c9', { type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    expect(ctx.last('c9', 'ERROR')).toMatchObject({ code: 'ROOM_FULL' });
    expect(ctx.room.transport.closedWith('c9')).toBe(1008);
    for (let i = 0; i < 11; i += 1) await ctx.send('c2', { type: 'PING_SYNC', clientTime: i });
    expect(ctx.room.transport.closedWith('c2')).toBe(1008);
  });
});
