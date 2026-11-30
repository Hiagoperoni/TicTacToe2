import { describe, expect, it } from 'vitest';
import { applyMove, createInitialState, legalMoves, stateKey, type Move } from '@ttt/shared/domain';
import { MockRoom } from '../../src/mocks/mock-room';
import { createRoomClient, memoryTokenStore, type Timers } from '../../src/net/room-client';
import { createOnlineSession } from '../../src/session/online-session';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const flush = () => new Promise((r) => setTimeout(r, 0));

function setup(humanSide: 1 | 2 = 1) {
  const room = new MockRoom({ roomId: ROOM, humanSide });
  const timers: Timers = { setTimeout: (fn) => (queueMicrotask(fn), 0), clearTimeout: () => undefined };
  const client = createRoomClient({ serverUrl: 'ws://mock', roomId: ROOM, socketFactory: room.factory, tokens: memoryTokenStore(), timers, now: () => 0 });
  const session = createOnlineSession({ client, now: () => 0 });
  let notified = 0;
  session.subscribe(() => (notified += 1));
  return { room, client, session, snap: () => session.getSnapshot(), notified: () => notified };
}

async function startGame(ctx: ReturnType<typeof setup>) {
  ctx.client.connect();
  await flush();
  expect(ctx.snap().status).toBe('READY_CHECK');
  ctx.session.ready();
  await flush();
}

const firstLegal = (ctx: ReturnType<typeof setup>): Move => {
  const move = legalMoves(ctx.snap().state)[0];
  if (move === undefined) throw new Error('sem jogada');
  return move;
};

describe('OnlineSession sobre RoomClient + MockRoom (SPEC-004 A3)', () => {
  it('conecta, confirma presença e recebe o lado e o estado inicial', async () => {
    const ctx = setup();
    await startGame(ctx);
    expect(ctx.snap()).toMatchObject({ status: 'IN_PROGRESS', myPlayer: 1, connection: 'open', opponentConnected: true, sequence: 0 });
    expect(ctx.notified()).toBeGreaterThan(0);
  });

  it('jogada otimista aparece na hora e é confirmada pelo servidor (+ resposta do oponente)', async () => {
    const ctx = setup();
    await startGame(ctx);
    const move = firstLegal(ctx);
    ctx.session.submit(move);
    expect(ctx.snap().pending).toBe('awaiting-server');
    expect(stateKey(ctx.snap().state)).toBe(stateKey(applyMove(createInitialState(), move)));
    await flush();
    expect(ctx.snap()).toMatchObject({ pending: 'idle', sequence: 2, turn: 1 });
    expect(stateKey(ctx.snap().state)).toBe(stateKey(ctx.room.state));
  });

  it('lastMove: otimista na hora, confirmada e depois a do oponente; rollback restaura (SPEC-008 §2.3)', async () => {
    const ctx = setup();
    await startGame(ctx);
    expect(ctx.snap().lastMove).toBeNull();
    const move = firstLegal(ctx);
    ctx.session.submit(move);
    expect(ctx.snap().lastMove).toEqual(move);
    await flush();
    const reply = ctx.snap().lastMove;
    expect(reply).not.toEqual(move); // oponente automático respondeu
    expect(reply).not.toBeNull();
    ctx.room.rejectNext('ILLEGAL_MOVE');
    ctx.session.submit(firstLegal(ctx));
    await flush();
    expect(ctx.snap().lastMove).toEqual(reply);
  });

  it('MOVE_REJECTED desfaz a jogada otimista e expõe o motivo', async () => {
    const ctx = setup();
    await startGame(ctx);
    const before = stateKey(ctx.snap().state);
    ctx.room.rejectNext('ILLEGAL_MOVE');
    ctx.session.submit(firstLegal(ctx));
    expect(stateKey(ctx.snap().state)).not.toBe(before);
    await flush();
    expect(stateKey(ctx.snap().state)).toBe(before);
    expect(ctx.snap()).toMatchObject({ pending: 'idle', lastError: 'ILLEGAL_MOVE', sequence: 0 });
  });

  it('não envia fora da vez, com jogada pendente, ilegal ou antes do jogo', async () => {
    const ctx = setup(2);
    ctx.session.submit({ board: 4, cell: 4 }); // antes de conectar
    await startGame(ctx); // humano é O: oponente (X) já jogou
    expect(ctx.snap()).toMatchObject({ myPlayer: 2, sequence: 1, turn: 2 });
    const sent = () => ctx.room.received.filter((e) => e.type === 'SUBMIT_MOVE').length;
    ctx.session.submit({ board: 99, cell: 0 });
    const move = firstLegal(ctx);
    ctx.session.submit(move);
    ctx.session.submit(move); // pendente: ignorada
    await flush();
    expect(sent()).toBe(1);
  });

  it('queda: rollback imediato da pendente, reconexão com token e retomada', async () => {
    const ctx = setup();
    await startGame(ctx);
    const before = stateKey(ctx.snap().state);
    ctx.session.submit(firstLegal(ctx));
    ctx.room.drop(1006);
    await flush();
    expect(stateKey(ctx.snap().state)).toBe(before);
    expect(ctx.snap().pending).toBe('idle');
    await flush();
    const joins = ctx.room.received.filter((e) => e.type === 'JOIN_ROOM');
    expect(joins.at(-1)).toMatchObject({ token: 'mock-token-1' });
    expect(ctx.snap()).toMatchObject({ connection: 'open', status: 'IN_PROGRESS' });
  });

  it('status do oponente e desistência ⇒ GAME_OVER com resultado', async () => {
    const ctx = setup();
    await startGame(ctx);
    ctx.room.emit({ type: 'OPPONENT_STATUS', status: 'DISCONNECTED', graceMs: 30_000 });
    await flush();
    expect(ctx.snap()).toMatchObject({ opponentConnected: false, status: 'DISCONNECTED_GRACE_PERIOD' });
    ctx.session.surrender();
    await flush();
    expect(ctx.snap()).toMatchObject({ status: 'FINISHED', result: { winner: 2, reason: 'RESIGNATION' } });
  });

  it('partida completa contra o oponente automático termina com GAME_OVER WIN ou empate', async () => {
    const ctx = setup();
    await startGame(ctx);
    for (let i = 0; i < 81 && ctx.snap().status === 'IN_PROGRESS'; i += 1) {
      ctx.session.submit(firstLegal(ctx));
      await flush();
    }
    expect(ctx.snap().status).toBe('FINISHED');
    expect(ctx.snap().result?.reason).toBe('WIN');
    expect(ctx.client.connection()).toBe('open');
  });

  it('dispose fecha o cliente e para de notificar', async () => {
    const ctx = setup();
    await startGame(ctx);
    const n = ctx.notified();
    ctx.session.dispose();
    expect(ctx.client.connection()).toBe('closed');
    ctx.room.emit({ type: 'CLOCK_UPDATE', p1: 1, p2: 1, active: 1 });
    await flush();
    expect(ctx.notified()).toBe(n);
  });
});

describe('histórico online (SPEC-009 I12, cliente)', () => {
  it('moves acompanha as jogadas confirmadas; a otimista não entra antes do servidor', async () => {
    const ctx = setup();
    await startGame(ctx);
    expect(ctx.snap().moves).toEqual([]);
    const move = firstLegal(ctx);
    ctx.session.submit(move);
    expect(ctx.snap().moves).toEqual([]);
    await flush();
    expect(ctx.snap().moves[0]).toEqual(move);
    expect(ctx.snap().moves).toHaveLength(ctx.snap().state.moveCount);
  });

  it('reconexão: o ROOM_STATE_SNAPSHOT com history reconstrói os lances e o último lance', async () => {
    const ctx = setup();
    await startGame(ctx);
    for (let i = 0; i < 3; i += 1) {
      ctx.session.submit(firstLegal(ctx));
      await flush();
    }
    const before = ctx.snap().moves;
    ctx.room.drop(1006);
    await flush();
    await flush();
    expect(ctx.snap().connection).toBe('open');
    expect(ctx.snap().moves).toEqual(before);
    expect(ctx.snap().lastMove).toEqual(before.at(-1));
  });

  it('servidor antigo sem history: mantém o que já tinha; jogada fora de ordem não corrompe', async () => {
    const ctx = setup();
    await startGame(ctx);
    ctx.session.submit(firstLegal(ctx));
    await flush();
    const before = ctx.snap().moves;
    const s = ctx.snap();
    ctx.room.emit({ type: 'ROOM_STATE_SNAPSHOT', roomId: ROOM, state: { x: [...s.state.x], o: [...s.state.o], activeBoard: s.state.activeBoard, player: s.state.player, moveCount: s.state.moveCount }, turn: s.turn, clocks: s.clocks, sequence: s.sequence, status: 'IN_PROGRESS' });
    await flush();
    expect(ctx.snap().moves).toEqual(before);
    ctx.room.emit({ type: 'MOVE_ACCEPTED', move: { cellIndex: 0, macroIndex: 0, microIndex: 0, dan: 'A.a', pieSwap: false }, state: { x: [...s.state.x], o: [...s.state.o], activeBoard: null, player: s.state.player, moveCount: s.state.moveCount }, turn: s.turn, clocks: s.clocks, sequence: s.sequence + 5 });
    await flush();
    expect(ctx.snap().moves).toEqual(before);
  });
});
