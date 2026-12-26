import { describe, expect, it } from 'vitest';
import { decodeGameState, toMovePayload, type ServerEvent } from '@ttt/shared/contracts';
import { legalMoves, type GameState, type Move } from '@ttt/shared/domain';
import { createMemoryRoom } from '../src/adapters/memory';
import { GHOST_BOT_CONFIG } from '../src/bot/config';
import { ROOM_TIMINGS, isBotSeat, type RoomSnapshot } from '../src/room/snapshot';

const ROOM = 'c0b00000-0000-4000-8000-0000000000bb';
const firstLegal = (state: GameState): Move => {
  const m = legalMoves(state)[0];
  if (m === undefined) throw new Error('sem jogada');
  return m;
};

/** Sala criada pelo lobby com o bot; `random` decide o sorteio de lado no READY. */
async function setup(random = 0.9) {
  const clock = { t: 10_000 };
  const thoughts: number[] = [];
  let ids = 0;
  const room = createMemoryRoom({
    roomId: ROOM,
    secret: 'segredo',
    timeControl: 'bullet',
    now: () => clock.t,
    random: () => random,
    newId: () => `humano-${(ids += 1)}`,
    brain: (state, seed) => (thoughts.push(seed), firstLegal(state)),
  });
  expect(await room.engine.seedGhost(1234)).toBe(true);
  const send = (event: unknown, conn = 'h') => room.engine.message(conn, JSON.stringify(event));
  const snap = (): RoomSnapshot | null => room.engine.snapshot();
  const inbox = (conn = 'h'): readonly ServerEvent[] => room.transport.inbox(conn);
  /** Avança o relógio até o alarme e dispara. */
  const fireAlarm = async () => {
    const at = room.scheduler.alarmAt;
    if (at === null) throw new Error('sem alarme');
    clock.t = Math.max(clock.t, at);
    await room.engine.alarm();
  };
  return { room, clock, send, snap, inbox, fireAlarm, thoughts };
}

type Ctx = Awaited<ReturnType<typeof setup>>;

async function start(ctx: Ctx) {
  await ctx.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
  expect(ctx.snap()?.status).toBe('READY_CHECK');
  await ctx.send({ type: 'READY' });
  expect(ctx.snap()?.status).toBe('IN_PROGRESS');
}

const humanIndex = (s: RoomSnapshot) => (isBotSeat(s.seats[0]) ? 1 : 0);
const myTurn = (s: RoomSnapshot) => s.game.player === humanIndex(s) + 1;

describe('Ghost Bot na sala (SPEC-008 B2)', () => {
  it('seedGhost só cria sala nova; sala do bot espera o humano com prazo e expira', async () => {
    const ctx = await setup();
    expect(await ctx.room.engine.seedGhost(1)).toBe(false);
    expect(ctx.snap()).toMatchObject({ status: 'WAITING_PLAYERS', botSeed: 1234 });
    expect(ctx.room.scheduler.alarmAt).toBe(10_000 + ROOM_TIMINGS.botRoomJoinMs);
    await ctx.fireAlarm(); // humano nunca veio
    expect(ctx.snap()).toBeNull();
    expect(await ctx.room.store.load()).toBeNull();
  });

  it('humano × bot completa a partida pelo caminho autoritativo', async () => {
    const ctx = await setup();
    await start(ctx);
    for (let guard = 0; guard < 100; guard += 1) {
      const s = ctx.snap();
      if (s === null) break;
      if (myTurn(s)) {
        ctx.clock.t += 300;
        const payload = toMovePayload(firstLegal(decodeGameState(s.game)));
        await ctx.send({ type: 'SUBMIT_MOVE', sequence: s.seq + 1, clientTime: ctx.clock.t, payload });
      } else {
        expect(s.botMoveAt).not.toBeNull();
        expect(ctx.room.scheduler.alarmAt).toBe(s.botMoveAt);
        await ctx.fireAlarm();
      }
    }
    expect(ctx.snap()).toBeNull();
    expect(ctx.inbox().at(-1)).toMatchObject({ type: 'GAME_OVER', reason: 'WIN' });
    const seqs = ctx.inbox().flatMap((e) => (e.type === 'MOVE_ACCEPTED' ? [e.sequence] : []));
    expect(seqs).toEqual(seqs.map((_, i) => i + 1));
    expect(ctx.thoughts.length).toBeGreaterThan(0);
    expect(new Set(ctx.thoughts).size).toBe(ctx.thoughts.length); // semente varia por seq
  });

  it('bot como X joga primeiro; reflexão respeita o relógio e cobra tempo do bot', async () => {
    const ctx = await setup(0.1); // sorteio troca os assentos: bot vira X
    await start(ctx);
    const s = ctx.snap();
    if (s === null) throw new Error('sem sala');
    expect(isBotSeat(s.seats[0])).toBe(true);
    const wait = (s.botMoveAt ?? 0) - ctx.clock.t;
    expect(wait).toBeGreaterThanOrEqual(GHOST_BOT_CONFIG.minThinkMs);
    expect(wait).toBeLessThanOrEqual(60_000 * GHOST_BOT_CONFIG.maxClockFraction);
    await ctx.fireAlarm();
    const accepted = ctx.inbox().find((e) => e.type === 'MOVE_ACCEPTED');
    expect(accepted).toMatchObject({ sequence: 1, turn: 2, clocks: { p1: 60_000 - wait + 1_000 } });
  });

  it('humano cai: bot pausa na graça e retoma ao voltar; sem retorno ⇒ W.O. para o bot', async () => {
    const ctx = await setup(0.1);
    await start(ctx);
    const issued = ctx.inbox().find((e) => e.type === 'SESSION_ISSUED');
    const token = issued?.type === 'SESSION_ISSUED' ? issued.resumeToken : '';
    await ctx.room.engine.close('h');
    expect(ctx.snap()).toMatchObject({ status: 'DISCONNECTED_GRACE_PERIOD', botMoveAt: null });
    expect(ctx.room.scheduler.alarmAt).toBe(ctx.snap()?.graceDeadline);
    ctx.clock.t += 5_000;
    await ctx.send({ type: 'JOIN_ROOM', roomId: ROOM, token }, 'h2');
    expect(ctx.snap()?.status).toBe('IN_PROGRESS');
    expect(ctx.snap()?.botMoveAt).toBeGreaterThan(ctx.clock.t);
    await ctx.room.engine.close('h2');
    expect(ctx.snap()?.botMoveAt).toBeNull();
    await ctx.fireAlarm();
    expect(ctx.snap()).toBeNull();
    expect(await ctx.room.store.load()).toBeNull();
    expect(ctx.room.transport.closedWith('h2')).toBeUndefined();
  });

  it('W.O. na graça dá a vitória ao bot (presente), não empate', async () => {
    const ctx = await setup(0.9); // humano é X
    await start(ctx);
    const events: ServerEvent[] = [];
    const original = ctx.room.transport.broadcast.bind(ctx.room.transport);
    ctx.room.transport.broadcast = (e) => (events.push(e), original(e));
    await ctx.room.engine.close('h');
    await ctx.fireAlarm();
    expect(events.at(-1)).toEqual({ type: 'GAME_OVER', winner: 2, reason: 'WO' });
  });

  it('humano sai no READY_CHECK: bot continua pronto e a sala volta a expirar', async () => {
    const ctx = await setup();
    await ctx.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    await ctx.room.engine.close('h');
    const s = ctx.snap();
    expect(s).toMatchObject({ status: 'WAITING_PLAYERS', readyDeadline: ctx.clock.t + ROOM_TIMINGS.botRoomJoinMs });
    expect(s?.seats.find((seat) => isBotSeat(seat))?.ready).toBe(true);
    await ctx.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' }, 'h3');
    await ctx.send({ type: 'READY' }, 'h3');
    expect(ctx.snap()?.status).toBe('IN_PROGRESS');
  });

  it('terceiro jogador não entra na sala do bot', async () => {
    const ctx = await setup();
    await ctx.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    await ctx.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' }, 'intruso');
    expect(ctx.inbox('intruso')).toEqual([{ type: 'ERROR', code: 'ROOM_FULL' }]);
  });

  it('snapshot antigo (sem kind/botSeed) continua sala de humanos', async () => {
    const ctx = await setup();
    const { botSeed: _seed, botMoveAt: _at, ...rest } = ctx.snap() as RoomSnapshot;
    const legacy = { ...rest, seats: [null, null], readyDeadline: null };
    await ctx.room.store.save(JSON.parse(JSON.stringify(legacy)) as RoomSnapshot);
    ctx.room.rehydrate();
    await ctx.room.engine.message('a', JSON.stringify({ type: 'JOIN_ROOM', roomId: ROOM, token: '' }));
    await ctx.room.engine.message('b', JSON.stringify({ type: 'JOIN_ROOM', roomId: ROOM, token: '' }));
    await ctx.room.engine.message('a', JSON.stringify({ type: 'READY' }));
    await ctx.room.engine.message('b', JSON.stringify({ type: 'READY' }));
    expect(ctx.room.engine.snapshot()).toMatchObject({ status: 'IN_PROGRESS' });
    expect(ctx.room.engine.snapshot()?.botMoveAt ?? null).toBeNull();
  });
});
