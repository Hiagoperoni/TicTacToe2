import { describe, expect, it } from 'vitest';
import { LOBBY_CLIENT_CONFIG, lobbyUrl, resolveOnlineTransport } from '../../src/net/config';
import { createLobbyClient, type LobbyFailure } from '../../src/net/lobby-client';
import type { SocketHandlers } from '../../src/net/room-client';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';

function setup() {
  const sockets: Array<{ url: string; h: SocketHandlers; closed: number | null }> = [];
  const client = createLobbyClient({
    serverUrl: 'wss://edge.test',
    timeControl: 'rapid',
    socketFactory: (url, h) => {
      const s = { url, h, closed: null as number | null };
      sockets.push(s);
      return { send: () => undefined, close: (c) => void (s.closed = c ?? 1005) };
    },
  });
  const events: string[] = [];
  const failures: LobbyFailure[] = [];
  client.onEvent((e) => events.push(e.type === 'MATCH_FOUND' ? `${e.type}:${e.opponent}` : e.type));
  client.onFailure((f) => failures.push(f));
  const sock = () => sockets.at(-1) ?? (() => { throw new Error('sem socket'); })();
  return { client, sockets, sock, events, failures };
}

describe('LobbyClient (SPEC-008 A1)', () => {
  it('conecta em /lobby?tc= e entrega QUEUE_STATUS e MATCH_FOUND validados; fecha sozinho no match', () => {
    const ctx = setup();
    ctx.client.start();
    expect(ctx.sock().url).toBe('wss://edge.test/lobby?tc=rapid');
    ctx.sock().h.onOpen();
    ctx.sock().h.onMessage(JSON.stringify({ type: 'QUEUE_STATUS', timeControl: 'rapid', fallbackInMs: 15_000 }));
    ctx.sock().h.onMessage(JSON.stringify({ type: 'MATCH_FOUND', roomId: ROOM, timeControl: 'rapid', opponent: 'bot' }));
    expect(ctx.events).toEqual(['QUEUE_STATUS', 'MATCH_FOUND:bot']);
    expect(ctx.sock().closed).toBe(1000);
    ctx.sock().h.onClose(1000); // close do servidor depois do match não é falha
    expect(ctx.failures).toEqual([]);
  });

  it('descarta e conta frames fora do contrato', () => {
    const ctx = setup();
    ctx.client.start();
    ctx.sock().h.onMessage('lixo');
    ctx.sock().h.onMessage(JSON.stringify({ type: 'MATCH_FOUND', roomId: 'x', timeControl: 'rapid', opponent: 'human' }));
    expect(ctx.events).toEqual([]);
    expect(ctx.client.protocolErrors()).toBe(2);
  });

  it('queda antes do match ⇒ UNREACHABLE (uma vez)', () => {
    const ctx = setup();
    ctx.client.start();
    ctx.sock().h.onClose(1006);
    ctx.sock().h.onClose(1006);
    expect(ctx.failures).toEqual(['UNREACHABLE']);
  });

  it.each([
    ['QUEUE_FULL', 'QUEUE_FULL'],
    ['BOT_UNAVAILABLE', 'BOT_UNAVAILABLE'],
    ['BAD_MESSAGE', 'UNREACHABLE'],
  ] as const)('ERROR %s ⇒ falha %s e fecha', (code, failure) => {
    const ctx = setup();
    ctx.client.start();
    ctx.sock().h.onMessage(JSON.stringify({ type: 'ERROR', code }));
    expect(ctx.failures).toEqual([failure]);
    expect(ctx.sock().closed).toBe(1000);
  });

  it('cancel fecha sem falha; start de novo abre outro socket', () => {
    const ctx = setup();
    ctx.client.start();
    ctx.client.start(); // idempotente enquanto aberto
    expect(ctx.sockets).toHaveLength(1);
    ctx.client.cancel();
    ctx.sock().h.onClose(1000);
    expect(ctx.failures).toEqual([]);
    ctx.client.start();
    expect(ctx.sockets).toHaveLength(2);
  });

  it('config: transporte e URL do lobby', () => {
    expect(resolveOnlineTransport(undefined)).toBe('ws');
    expect(resolveOnlineTransport(' MOCK ')).toBe('mock');
    expect(resolveOnlineTransport('outro')).toBe('ws');
    expect(lobbyUrl('ws://127.0.0.1:8787/', 'bullet')).toBe('ws://127.0.0.1:8787/lobby?tc=bullet');
    expect(LOBBY_CLIENT_CONFIG.defaultFallbackMs).toBeGreaterThan(0);
  });
});
