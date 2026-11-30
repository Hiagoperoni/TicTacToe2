import { describe, expect, it } from 'vitest';
import { ServerEventSchema, decodeGameState, toMovePayload } from '@ttt/shared/contracts';
import { applyMove, createInitialState, decodeMove, legalMoves, moveCode, type GameState, type Move } from '@ttt/shared/domain';
import { createMemoryRoom } from '../src/adapters/memory';
import { playMove } from '../src/room/play';
import { TIME_CONTROLS, startClock } from '../src/clock/fischer';
import { createRoom, isBotSeat, snapshotEvent, type RoomSnapshot } from '../src/room/snapshot';

const ROOM = 'c0b00000-0000-4000-8000-0000000000cc';
const lastLegal = (state: GameState): Move => {
  const all = legalMoves(state);
  const m = all[all.length - 1];
  if (m === undefined) throw new Error('sem jogada');
  return m;
};

async function botRoom() {
  const clock = { t: 10_000 };
  let ids = 0;
  const room = createMemoryRoom({
    roomId: ROOM,
    secret: 'segredo',
    timeControl: 'bullet',
    now: () => clock.t,
    random: () => 0.9,
    newId: () => `humano-${(ids += 1)}`,
    brain: (state) => legalMoves(state)[0] ?? lastLegal(state),
  });
  await room.engine.seedGhost(77);
  const send = (event: unknown) => room.engine.message('h', JSON.stringify(event));
  await send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
  await send({ type: 'READY' });
  const snap = (): RoomSnapshot => {
    const s = room.engine.snapshot();
    if (s === null) throw new Error('sala encerrada');
    return s;
  };
  const fireAlarm = async () => {
    const at = room.scheduler.alarmAt;
    if (at === null) return;
    clock.t = Math.max(clock.t, at);
    await room.engine.alarm();
  };
  return { room, clock, send, snap, fireAlarm };
}

describe('histórico autoritativo da sala (SPEC-009 I12, servidor)', () => {
  it('grava jogadas do humano e do bot em ordem; o snapshot as devolve', async () => {
    const ctx = await botRoom();
    const human = isBotSeat(ctx.snap().seats[0]) ? 2 : 1;
    let expected = createInitialState();
    const codes: number[] = [];
    for (let turn = 0; turn < 8; turn++) {
      const s = ctx.snap();
      const state = decodeGameState(s.game);
      if (state.player === human) {
        const move = lastLegal(state);
        await ctx.send({ type: 'SUBMIT_MOVE', sequence: s.seq + 1, clientTime: 0, payload: toMovePayload(move) });
      } else await ctx.fireAlarm();
      const after = ctx.snap();
      expect(after.history).toHaveLength(after.seq);
      const code = after.history?.at(-1) as number;
      codes.push(code);
      expected = applyMove(expected, decodeMove(code));
      expect(decodeGameState(after.game).moveCount).toBe(expected.moveCount);
    }
    const event = snapshotEvent(ctx.snap(), ctx.clock.t);
    expect(ServerEventSchema.parse(event)).toMatchObject({ type: 'ROOM_STATE_SNAPSHOT', history: codes });
    const replayed = codes.map(decodeMove).reduce(applyMove, createInitialState());
    expect(replayed.moveCount).toBe(decodeGameState(ctx.snap().game).moveCount);
  });

  it('quem volta à sala recebe o histórico completo no ROOM_STATE_SNAPSHOT', async () => {
    const ctx = await botRoom();
    const s = ctx.snap();
    const state = decodeGameState(s.game);
    const human = isBotSeat(s.seats[0]) ? 2 : 1;
    if (state.player !== human) await ctx.fireAlarm();
    const before = ctx.snap();
    const move = lastLegal(decodeGameState(before.game));
    await ctx.send({ type: 'SUBMIT_MOVE', sequence: before.seq + 1, clientTime: 0, payload: toMovePayload(move) });
    const inbox = ctx.room.transport.inbox('h');
    const snapshots = inbox.filter((e) => e.type === 'ROOM_STATE_SNAPSHOT');
    expect(snapshots.length).toBeGreaterThan(0);
    expect(ctx.snap().history?.at(-1)).toBe(moveCode(move));
  });

  it('sala antiga sem o campo: snapshot com [] e a próxima jogada começa a lista', () => {
    const fresh = createRoom(ROOM, 'bullet');
    const legacy: RoomSnapshot = { ...fresh, status: 'IN_PROGRESS', clock: startClock(TIME_CONTROLS.bullet, 1, 0) };
    expect('history' in legacy).toBe(false);
    expect(snapshotEvent(legacy, 0)).toMatchObject({ history: [] });
    const played = playMove(legacy, 0, toMovePayload({ board: 4, cell: 4 }), { now: 100, random: () => 0 });
    expect(played.snapshot?.history).toEqual([moveCode({ board: 4, cell: 4 })]);
  });
});
