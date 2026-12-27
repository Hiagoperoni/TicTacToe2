import { describe, expect, it } from 'vitest';
import type { ConnectionState } from '@ttt/shared/contracts';
import { ROOM_CLIENT_CONFIG, resolveRoomServerUrl, roomUrl } from '../../src/net/config';
import { createRoomClient, memoryTokenStore, storageTokenStore, type SocketHandlers, type Timers } from '../../src/net/room-client';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const SNAPSHOT = {
  type: 'ROOM_STATE_SNAPSHOT',
  roomId: ROOM,
  state: { x: [0, 0, 0, 0, 0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0, 0, 0, 0, 0], activeBoard: null, player: 1, moveCount: 0 },
  turn: 1,
  clocks: { p1: 1, p2: 1 },
  sequence: 0,
  status: 'WAITING_PLAYERS',
};

/** Socket roteirizado: o teste decide quando abre, fecha ou chega mensagem. */
function setup() {
  const clock = { t: 0 };
  const sockets: Array<{ url: string; h: SocketHandlers; sent: string[]; closed: number | null }> = [];
  const pending: Array<{ fn: () => void; ms: number; id: number }> = [];
  let ids = 0;
  const timers: Timers = {
    setTimeout: (fn, ms) => {
      const id = (ids += 1);
      pending.push({ fn, ms, id });
      return id;
    },
    clearTimeout: (id) => {
      const i = pending.findIndex((p) => p.id === id);
      if (i !== -1) pending.splice(i, 1);
    },
  };
  const tokens = memoryTokenStore();
  const states: ConnectionState[] = [];
  const client = createRoomClient({
    serverUrl: 'wss://edge.test',
    roomId: ROOM,
    timeControl: 'bullet',
    socketFactory: (url, h) => {
      const s = { url, h, sent: [] as string[], closed: null as number | null };
      sockets.push(s);
      return { send: (d) => s.sent.push(d), close: (c) => void (s.closed = c ?? 1005) };
    },
    tokens,
    timers,
    now: () => clock.t,
  });
  client.onConnection((s) => states.push(s));
  const sock = () => {
    const s = sockets.at(-1);
    if (s === undefined) throw new Error('sem socket');
    return s;
  };
  /** Dispara o próximo timer de reconexão, avançando o relógio. */
  const tick = () => {
    const next = pending.shift();
    if (next === undefined) throw new Error('nenhum timer');
    clock.t += next.ms;
    next.fn();
    return next.ms;
  };
  return { client, sockets, sock, tokens, states, pending, tick, clock };
}

describe('RoomClient (SPEC-004 A1)', () => {
  it('conecta na URL da sala e envia JOIN_ROOM com token vazio ao abrir', () => {
    const ctx = setup();
    ctx.client.connect();
    expect(ctx.sock().url).toBe(`wss://edge.test/room/${ROOM}?tc=bullet`);
    expect(ctx.client.connection()).toBe('connecting');
    ctx.sock().h.onOpen();
    expect(ctx.states).toEqual(['connecting', 'open']);
    expect(JSON.parse(ctx.sock().sent[0] ?? '')).toEqual({ type: 'JOIN_ROOM', roomId: ROOM, token: '' });
  });

  it('entrega eventos válidos; descarta e conta frames fora do contrato', () => {
    const ctx = setup();
    const got: string[] = [];
    ctx.client.onEvent((e) => got.push(e.type));
    ctx.client.connect();
    ctx.sock().h.onOpen();
    ctx.sock().h.onMessage(JSON.stringify(SNAPSHOT));
    ctx.sock().h.onMessage('não é json');
    ctx.sock().h.onMessage(JSON.stringify({ type: 'MOVE_ACCEPTED', sequence: -1 }));
    expect(got).toEqual(['ROOM_STATE_SNAPSHOT']);
    expect(ctx.client.protocolErrors()).toBe(2);
  });

  it('guarda o token do SESSION_ISSUED, usa na reconexão e apaga no GAME_OVER', () => {
    const ctx = setup();
    ctx.client.connect();
    ctx.sock().h.onOpen();
    ctx.sock().h.onMessage(JSON.stringify({ type: 'SESSION_ISSUED', player: 2, resumeToken: 'tok' }));
    expect(ctx.tokens.get(ROOM)).toBe('tok');
    ctx.sock().h.onClose(1006);
    expect(ctx.client.connection()).toBe('reconnecting');
    ctx.tick();
    ctx.sock().h.onOpen();
    expect(JSON.parse(ctx.sock().sent[0] ?? '')).toMatchObject({ token: 'tok' });
    ctx.sock().h.onMessage(JSON.stringify({ type: 'GAME_OVER', winner: 1, reason: 'WIN' }));
    expect(ctx.tokens.get(ROOM)).toBeNull();
    ctx.sock().h.onClose(1006);
    expect(ctx.client.connection()).toBe('closed'); // fim de jogo: sem retry
  });

  it('ERROR BAD_TOKEN apaga o token; 1008 não reconecta', () => {
    const ctx = setup();
    ctx.tokens.set(ROOM, 'velho');
    ctx.client.connect();
    ctx.sock().h.onOpen();
    ctx.sock().h.onMessage(JSON.stringify({ type: 'ERROR', code: 'BAD_TOKEN' }));
    ctx.sock().h.onClose(1008);
    expect(ctx.tokens.get(ROOM)).toBeNull();
    expect(ctx.client.connection()).toBe('closed');
    expect(ctx.pending).toEqual([]);
  });

  it.each(ROOM_CLIENT_CONFIG.noRetryCloseCodes)('código %i encerra sem retry', (code) => {
    const ctx = setup();
    ctx.client.connect();
    ctx.sock().h.onOpen();
    ctx.sock().h.onClose(code);
    expect(ctx.client.connection()).toBe('closed');
    expect(ctx.sockets).toHaveLength(1);
  });

  it('SPEC-036 Q17: depois de desistir, conectar de novo recomeça a contagem', () => {
    const ctx = setup();
    ctx.client.connect();
    ctx.sock().h.onOpen();
    for (let i = 0; i < 100 && ctx.client.connection() !== 'closed'; i += 1) {
      ctx.sock().h.onClose(1006);
      if (ctx.client.connection() !== 'closed') ctx.clock.t += ctx.tick() ?? 0;
    }
    expect(ctx.client.connection()).toBe('closed');
    ctx.client.connect();
    expect(ctx.client.connection()).toBe('connecting');
    ctx.sock().h.onClose(1006);
    expect(ctx.client.connection()).toBe('reconnecting');
    expect(ctx.tick()).toBe(ROOM_CLIENT_CONFIG.backoffMs[0]);
  });

  it('queda anormal: backoff configurado, zera ao reabrir e desiste após a janela de graça', () => {
    const ctx = setup();
    ctx.client.connect();
    ctx.sock().h.onOpen();
    ctx.sock().h.onClose(1006);
    expect(ctx.tick()).toBe(ROOM_CLIENT_CONFIG.backoffMs[0]);
    ctx.sock().h.onClose(1006);
    expect(ctx.tick()).toBe(ROOM_CLIENT_CONFIG.backoffMs[1]);
    ctx.sock().h.onOpen(); // voltou: contador zera
    ctx.sock().h.onClose(1006);
    expect(ctx.tick()).toBe(ROOM_CLIENT_CONFIG.backoffMs[0]);
    const delays: number[] = [];
    while (ctx.client.connection() === 'reconnecting') {
      ctx.sock().h.onClose(1006);
      if (ctx.client.connection() !== 'reconnecting') break;
      delays.push(ctx.tick());
    }
    expect(ctx.client.connection()).toBe('closed');
    expect(delays.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(ROOM_CLIENT_CONFIG.reconnectWindowMs - 8_000);
    expect(Math.max(...delays)).toBe(ROOM_CLIENT_CONFIG.backoffMs.at(-1));
  });

  it('close() do usuário cancela retry pendente e ignora eventos do socket antigo', () => {
    const ctx = setup();
    const got: string[] = [];
    ctx.client.onEvent((e) => got.push(e.type));
    ctx.client.connect();
    const first = ctx.sock();
    first.h.onOpen();
    first.h.onClose(1006);
    ctx.client.close();
    expect(ctx.pending).toEqual([]);
    first.h.onMessage(JSON.stringify(SNAPSHOT));
    expect(got).toEqual([]);
    expect(ctx.client.connection()).toBe('closed');
  });

  it('send: false sem conexão aberta; evento fora do contrato lança (bug do chamador)', () => {
    const ctx = setup();
    expect(ctx.client.send({ type: 'READY' })).toBe(false);
    ctx.client.connect();
    ctx.sock().h.onOpen();
    expect(ctx.client.send({ type: 'READY' })).toBe(true);
    expect(() => ctx.client.send({ type: 'PING_SYNC' } as never)).toThrow();
  });

  it('storageTokenStore usa prefixo por sala; config resolve URL', () => {
    const data = new Map<string, string>();
    const store = storageTokenStore({
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    });
    store.set(ROOM, 't');
    expect([...data.keys()]).toEqual([`${ROOM_CLIENT_CONFIG.tokenKeyPrefix}${ROOM}`]);
    expect(resolveRoomServerUrl(undefined)).toBe(ROOM_CLIENT_CONFIG.devServerUrl);
    expect(resolveRoomServerUrl(' wss://x.example ')).toBe('wss://x.example');
    expect(roomUrl('wss://x.example/', ROOM)).toBe(`wss://x.example/room/${ROOM}`);
  });
});
