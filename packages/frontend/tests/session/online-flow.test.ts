import { describe, expect, it } from 'vitest';
import { legalMoves } from '@ttt/shared/domain';
import { MockLobby, type MockLobbyOutcome } from '../../src/mocks/mock-lobby';
import { MockRoom } from '../../src/mocks/mock-room';
import { memoryTokenStore, type Timers } from '../../src/net/room-client';
import { createOnlineFlow, type OnlineFlowState } from '../../src/session/online-flow';

const ROOMS = ['c0b00000-0000-4000-8000-000000000001', 'c0b00000-0000-4000-8000-000000000002', 'c0b00000-0000-4000-8000-000000000003'];
const flush = async () => {
  for (let i = 0; i < 4; i += 1) await new Promise((r) => setTimeout(r, 0));
};

function setup(outcome: MockLobbyOutcome = { kind: 'match', opponent: 'bot', afterMs: 15_000 }, roomOpts: { waitForOpponent?: boolean } = {}) {
  const clock = { t: 1_000 };
  const pending: Array<() => void> = [];
  const timers: Timers = {
    setTimeout: (fn) => pending.push(fn),
    clearTimeout: () => undefined,
  };
  const ids = [...ROOMS];
  const newRoomId = () => ids.shift() ?? 'sem-id';
  const lobby = new MockLobby({ outcome, timers, newRoomId });
  const rooms = new Map<string, MockRoom>();
  const roomOf = (id: string) => {
    const room = rooms.get(id) ?? new MockRoom({ roomId: id, ...roomOpts });
    rooms.set(id, room);
    return room;
  };
  const flow = createOnlineFlow({
    serverUrl: 'ws://mock',
    roomSocketFactory: (id) => roomOf(id).factory,
    lobbySocketFactory: lobby.factory,
    tokens: memoryTokenStore(),
    timers,
    now: () => clock.t,
    newRoomId,
    pageHref: () => 'https://jogo.example/',
  });
  const phases: string[] = [];
  flow.subscribe(() => {
    const p = flow.getState().phase;
    if (phases.at(-1) !== p) phases.push(p);
  });
  /** Dispara o próximo timer pendente (match do lobby). */
  const fire = () => pending.shift()?.();
  return { flow, clock, rooms, roomOf, fire, phases, state: (): OnlineFlowState => flow.getState() };
}

describe('fluxo online (SPEC-008 A3)', () => {
  it('rápida: procurando (com prazo do bot) ⇒ partida contra o bot, presença confirmada sozinha', async () => {
    const ctx = setup();
    ctx.flow.start({ kind: 'quick', timeControl: 'bullet' });
    expect(ctx.state()).toEqual({ phase: 'searching', timeControl: 'bullet', startedAt: 1_000, fallbackAt: null });
    await flush();
    expect(ctx.state()).toMatchObject({ phase: 'searching', fallbackAt: 16_000 });
    ctx.fire();
    await flush();
    expect(ctx.state()).toEqual({ phase: 'playing', roomId: ROOMS[0], timeControl: 'bullet', opponent: 'bot', hosting: false });
    expect(ctx.flow.session()?.getSnapshot()).toMatchObject({ status: 'IN_PROGRESS', myPlayer: 1 });
    expect(ctx.roomOf(ROOMS[0] as string).received.filter((e) => e.type === 'READY')).toHaveLength(1);
  });

  it('jogar de novo depois do fim repete a fila; cancelar volta ao idle e fecha tudo', async () => {
    const ctx = setup({ kind: 'match', opponent: 'human', afterMs: 500 });
    ctx.flow.start({ kind: 'quick', timeControl: 'rapid' });
    await flush();
    ctx.fire();
    await flush();
    const session = ctx.flow.session();
    session?.surrender();
    await flush();
    expect(session?.getSnapshot().result).toEqual({ winner: 2, reason: 'RESIGNATION' });
    expect(ctx.state().phase).toBe('playing'); // a tela mostra o resultado
    ctx.flow.again();
    expect(ctx.state()).toMatchObject({ phase: 'searching', timeControl: 'rapid' });
    expect(ctx.flow.session()).toBeNull();
    ctx.flow.cancel();
    expect(ctx.state()).toEqual({ phase: 'idle' });
  });

  it('anfitrião do convite: link com a sala, espera o amigo e vira partida contra humano', async () => {
    const ctx = setup(undefined, { waitForOpponent: true });
    ctx.flow.start({ kind: 'invite-host', timeControl: 'blitz' });
    expect(ctx.state()).toEqual({
      phase: 'inviting',
      roomId: ROOMS[0],
      timeControl: 'blitz',
      link: `https://jogo.example/#room=${ROOMS[0]}&tc=blitz`,
    });
    await flush();
    expect(ctx.flow.session()?.getSnapshot().status).toBe('WAITING_PLAYERS');
    ctx.roomOf(ROOMS[0] as string).opponentArrives();
    await flush();
    expect(ctx.state()).toMatchObject({ phase: 'playing', opponent: 'human', hosting: true });
    expect(ctx.flow.session()?.getSnapshot().status).toBe('IN_PROGRESS');
  });

  it('convidado entra direto na sala; jogar de novo vira fila rápida', async () => {
    const ctx = setup();
    ctx.flow.start({ kind: 'invite-guest', roomId: ROOMS[2] as string, timeControl: 'bullet' });
    await flush();
    expect(ctx.state()).toEqual({ phase: 'playing', roomId: ROOMS[2], timeControl: 'bullet', opponent: 'human', hosting: false });
    const s = ctx.flow.session();
    s?.submit(legalMoves(s.getSnapshot().state)[0] ?? { board: 0, cell: 0 });
    await flush();
    expect(s?.getSnapshot().sequence).toBe(2);
    ctx.flow.again();
    expect(ctx.state()).toMatchObject({ phase: 'searching', timeControl: 'bullet' });
  });

  it.each([
    [{ kind: 'drop' } as const, 'UNREACHABLE'],
    [{ kind: 'error', code: 'QUEUE_FULL' } as const, 'QUEUE_FULL'],
    [{ kind: 'error', code: 'BOT_UNAVAILABLE' } as const, 'BOT_UNAVAILABLE'],
  ])('falha do lobby %o ⇒ failed %s, guardando a entrada para tentar de novo', async (outcome, reason) => {
    const ctx = setup(outcome);
    ctx.flow.start({ kind: 'quick', timeControl: 'blitz' });
    await flush();
    expect(ctx.state()).toEqual({ phase: 'failed', reason, entry: { kind: 'quick', timeControl: 'blitz' } });
    expect(ctx.phases).toEqual(['searching', 'failed']);
  });

  it('retomada (F5) reabre a sala com o tipo de oponente guardado; jogar de novo vira fila', async () => {
    const ctx = setup();
    ctx.flow.start({ kind: 'resume', roomId: ROOMS[1] as string, timeControl: 'rapid', opponent: 'bot' });
    expect(ctx.state()).toEqual({ phase: 'playing', roomId: ROOMS[1], timeControl: 'rapid', opponent: 'bot', hosting: false });
    await flush();
    expect(ctx.roomOf(ROOMS[1] as string).received.some((e) => e.type === 'JOIN_ROOM')).toBe(true);
    ctx.flow.again();
    expect(ctx.state()).toMatchObject({ phase: 'searching', timeControl: 'rapid' });
  });

  it('sala cheia antes do jogo ⇒ ROOM_FULL', async () => {
    const ctx = setup(undefined, { waitForOpponent: true });
    ctx.flow.start({ kind: 'invite-guest', roomId: ROOMS[1] as string, timeControl: 'blitz' });
    await flush();
    ctx.roomOf(ROOMS[1] as string).emit({ type: 'ERROR', code: 'ROOM_FULL' });
    await flush();
    expect(ctx.state()).toMatchObject({ phase: 'failed', reason: 'ROOM_FULL' });
    expect(ctx.flow.session()).toBeNull();
  });
});
