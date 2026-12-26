import { describe, expect, it } from 'vitest';
import { ServerEventSchema, type ServerEvent } from '@ttt/shared/contracts';
import { MockRoom } from '../../src/mocks/mock-room';
import { toMovePayload } from '../../src/net/move-payload';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const flush = () => new Promise((r) => setTimeout(r, 0));

function connect(room: MockRoom) {
  const events: ServerEvent[] = [];
  const closes: number[] = [];
  const handle = room.factory('ws://mock', {
    onOpen: () => undefined,
    onMessage: (raw) => events.push(ServerEventSchema.parse(JSON.parse(raw))),
    onClose: (code) => closes.push(code),
  });
  const send = (e: unknown) => handle.send(JSON.stringify(e));
  return { events, closes, send, types: () => events.map((e) => e.type) };
}

describe('MockRoom (SPEC-004 A2)', () => {
  it('fluxo completo dentro do contrato: join ⇒ ready ⇒ jogada ⇒ resposta do oponente', async () => {
    const room = new MockRoom({ roomId: ROOM });
    const c = connect(room);
    c.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    await flush();
    c.send({ type: 'READY' });
    await flush();
    c.send({ type: 'SUBMIT_MOVE', sequence: 1, clientTime: 0, payload: toMovePayload({ board: 4, cell: 4 }) });
    await flush();
    expect(c.types()).toEqual(['ROOM_STATE_SNAPSHOT', 'SESSION_ISSUED', 'ROOM_STATE_SNAPSHOT', 'MOVE_ACCEPTED', 'MOVE_ACCEPTED']);
  });

  it('valida a autoridade: sequência errada, jogada ilegal e token desconhecido', async () => {
    const room = new MockRoom({ roomId: ROOM });
    const c = connect(room);
    c.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    c.send({ type: 'READY' });
    c.send({ type: 'SUBMIT_MOVE', sequence: 5, clientTime: 0, payload: toMovePayload({ board: 0, cell: 0 }) });
    await flush();
    expect(c.events.at(-1)).toEqual({ type: 'ERROR', code: 'OUT_OF_ORDER' });
    c.send({ type: 'SUBMIT_MOVE', sequence: 1, clientTime: 0, payload: toMovePayload({ board: 0, cell: 0 }) });
    c.send({ type: 'SUBMIT_MOVE', sequence: 3, clientTime: 0, payload: toMovePayload({ board: 0, cell: 0 }) }); // oponente já jogou (seq 2); casa ocupada
    await flush();
    expect(c.events.at(-1)).toMatchObject({ type: 'MOVE_REJECTED', reason: 'ILLEGAL_MOVE' });

    const stranger = connect(room);
    stranger.send({ type: 'JOIN_ROOM', roomId: ROOM, token: 'forjado' });
    await flush();
    expect(stranger.events).toEqual([{ type: 'ERROR', code: 'BAD_TOKEN' }]);
    expect(stranger.closes).toEqual([1008]);
  });

  it('modo mock visual: relógio Fischer desconta quem pensa, soma o incremento e lê o modo da URL (SPEC-008)', async () => {
    const clock = { t: 0 };
    const room = new MockRoom({ roomId: ROOM, now: () => clock.t, clockFromUrl: true });
    const events: ServerEvent[] = [];
    const handle = room.factory(`ws://mock/room/${ROOM}?tc=bullet`, {
      onOpen: () => undefined,
      onMessage: (raw) => events.push(ServerEventSchema.parse(JSON.parse(raw))),
      onClose: () => undefined,
    });
    const send = (e: unknown) => handle.send(JSON.stringify(e));
    send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    send({ type: 'READY' });
    await flush();
    clock.t = 5_000;
    send({ type: 'SUBMIT_MOVE', sequence: 1, clientTime: 0, payload: toMovePayload({ board: 4, cell: 4 }) });
    await flush();
    const mine = events.find((e) => e.type === 'MOVE_ACCEPTED' && e.sequence === 1);
    expect(mine).toMatchObject({ clocks: { p1: 60_000 - 5_000 + 1_000, p2: 60_000 } });
  });

  it('emit valida o contrato (mock errado quebra o teste); humano O recebe a abertura do oponente', async () => {
    const room = new MockRoom({ roomId: ROOM, humanSide: 2 });
    expect(() => room.emit({ type: 'ERROR' } as never)).toThrow();
    const c = connect(room);
    c.send({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
    c.send({ type: 'READY' });
    await flush();
    expect(c.events.find((e) => e.type === 'SESSION_ISSUED')).toMatchObject({ player: 2 });
    expect(c.events.at(-1)).toMatchObject({ type: 'MOVE_ACCEPTED', sequence: 1, turn: 2 });
  });
});
