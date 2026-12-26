import { describe, expect, it } from 'vitest';
import { LobbyServerEventSchema } from '@ttt/shared/contracts';
import { LOBBY_CONFIG, type Ticket } from '../src/lobby/pairing';
import { nextLobbyAlarm, onAlarm, onBotRoom, onClientFrame, onJoin, onLeave, type LobbyContext, type LobbyEffect } from '../src/lobby/reducer';

const ROOM_A = 'c0b00000-0000-4000-8000-00000000000a';
const ROOM_B = 'c0b00000-0000-4000-8000-00000000000b';

function ctxAt(now: number, over: Partial<LobbyContext> = {}): LobbyContext {
  const ids = [ROOM_A, ROOM_B];
  let seeds = 100;
  return { now, timeControl: 'blitz', newRoomId: () => ids.shift() ?? ROOM_B, newSeed: () => (seeds += 1), ...over };
}

const sends = (effects: readonly LobbyEffect[]) =>
  effects.flatMap((e) => (e.kind === 'send' ? [{ to: e.to, event: LobbyServerEventSchema.parse(e.event) }] : []));
const closes = (effects: readonly LobbyEffect[]) => effects.flatMap((e) => (e.kind === 'close' ? [[e.to, e.code]] : []));
const scheduled = (effects: readonly LobbyEffect[]) => effects.find((e) => e.kind === 'schedule');

describe('lobby — pareamento FIFO (SPEC-008 invariante 1)', () => {
  it('sozinho: entra na fila com QUEUE_STATUS e alarme no prazo do fallback', () => {
    const fx = onJoin([], { conn: 'a', joinedAt: 1_000 }, ctxAt(1_000));
    expect(sends(fx)).toEqual([{ to: 'a', event: { type: 'QUEUE_STATUS', timeControl: 'blitz', fallbackInMs: LOBBY_CONFIG.fallbackAfterMs } }]);
    expect(scheduled(fx)).toEqual({ kind: 'schedule', at: 1_000 + LOBBY_CONFIG.fallbackAfterMs });
    expect(closes(fx)).toEqual([]);
  });

  it('dois tickets: o mesmo roomId para ambos, marcados e fechados com 1000', () => {
    const fx = onJoin([{ conn: 'a', joinedAt: 1_000 }], { conn: 'b', joinedAt: 2_000 }, ctxAt(2_000));
    expect(sends(fx)).toEqual([
      { to: 'a', event: { type: 'MATCH_FOUND', roomId: ROOM_A, timeControl: 'blitz', opponent: 'human' } },
      { to: 'b', event: { type: 'MATCH_FOUND', roomId: ROOM_A, timeControl: 'blitz', opponent: 'human' } },
    ]);
    expect(fx.filter((e) => e.kind === 'mark').map((e) => (e.kind === 'mark' ? e.conn : ''))).toEqual(['a', 'b']);
    expect(closes(fx)).toEqual([['a', 1000], ['b', 1000]]);
    expect(scheduled(fx)).toEqual({ kind: 'schedule', at: null });
  });

  it('pareia com o mais antigo; ticket já marcado não é pareado de novo', () => {
    const tickets: Ticket[] = [
      { conn: 'velho-pareado', joinedAt: 500, matched: true },
      { conn: 'b', joinedAt: 2_000 },
      { conn: 'a', joinedAt: 1_000 },
    ];
    const fx = onJoin(tickets, { conn: 'c', joinedAt: 3_000 }, ctxAt(3_000));
    expect(sends(fx).map((s) => s.to)).toEqual(['a', 'c']);
    expect(scheduled(fx)).toEqual({ kind: 'schedule', at: 2_000 + LOBBY_CONFIG.fallbackAfterMs });
  });

  it('canPair injetável recusa o par (ponto de extensão do ΔMMR)', () => {
    const fx = onJoin([{ conn: 'a', joinedAt: 0 }], { conn: 'b', joinedAt: 10 }, ctxAt(10, { canPair: () => false }));
    expect(sends(fx)[0]?.event.type).toBe('QUEUE_STATUS');
  });

  it('fila cheia ⇒ QUEUE_FULL + 1013', () => {
    const config = { fallbackAfterMs: 15_000, maxWaiting: 1 };
    const fx = onJoin([{ conn: 'a', joinedAt: 0 }], { conn: 'b', joinedAt: 1 }, ctxAt(1, { config, canPair: () => false }));
    expect(sends(fx)).toEqual([{ to: 'b', event: { type: 'ERROR', code: 'QUEUE_FULL' } }]);
    expect(closes(fx)).toEqual([['b', 1013]]);
  });

  it('saída recalcula o alarme sem o ticket', () => {
    expect(onLeave([{ conn: 'a', joinedAt: 0 }], 'a', ctxAt(5))).toEqual([{ kind: 'schedule', at: null }]);
  });
});

describe('lobby — fallback do Ghost Bot (SPEC-008 invariante 2)', () => {
  it('alarme cria sala de bot só para os tickets vencidos e reagenda o resto', () => {
    const tickets: Ticket[] = [{ conn: 'a', joinedAt: 0 }, { conn: 'b', joinedAt: 10_000 }];
    const fx = onAlarm(tickets, ctxAt(LOBBY_CONFIG.fallbackAfterMs));
    expect(fx).toEqual([
      { kind: 'mark', conn: 'a' },
      { kind: 'spawn-bot', conn: 'a', roomId: ROOM_A, seed: 101 },
      { kind: 'schedule', at: 10_000 + LOBBY_CONFIG.fallbackAfterMs },
    ]);
  });

  it('alarme adiantado não faz nada além de reagendar', () => {
    const fx = onAlarm([{ conn: 'a', joinedAt: 0 }], ctxAt(100));
    expect(fx).toEqual([{ kind: 'schedule', at: LOBBY_CONFIG.fallbackAfterMs }]);
  });

  it('sala criada ⇒ MATCH_FOUND bot; falha ⇒ BOT_UNAVAILABLE + 1011', () => {
    expect(sends(onBotRoom('a', ROOM_B, true, ctxAt(0)))).toEqual([
      { to: 'a', event: { type: 'MATCH_FOUND', roomId: ROOM_B, timeControl: 'blitz', opponent: 'bot' } },
    ]);
    const failed = onBotRoom('a', ROOM_B, false, ctxAt(0));
    expect(sends(failed)).toEqual([{ to: 'a', event: { type: 'ERROR', code: 'BOT_UNAVAILABLE' } }]);
    expect(closes(failed)).toEqual([['a', 1011]]);
  });

  it('frame do cliente ⇒ BAD_MESSAGE + 1008; nextLobbyAlarm ignora marcados', () => {
    expect(closes(onClientFrame('a'))).toEqual([['a', 1008]]);
    expect(nextLobbyAlarm([{ conn: 'a', joinedAt: 0, matched: true }], LOBBY_CONFIG)).toBeNull();
  });
});
