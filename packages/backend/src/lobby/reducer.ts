/**
 * Núcleo do lobby de matchmaking (SPEC-008 §4.1). Puro: tickets (derivados dos
 * sockets hibernáveis) + entrada ⇒ efeitos. O adaptador `LobbyDO` executa os efeitos,
 * inclusive a criação assíncrona da sala do Ghost Bot.
 */

import { LOBBY_ERRORS, type LobbyServerEvent, type TimeControlId } from '@ttt/shared/contracts';
import type { ConnectionId } from '../ports';
import { LOBBY_CONFIG, fifo, waiting, type CanPair, type LobbyConfig, type Ticket } from './pairing';

/** 1000 = pareado; 1008 = frame do cliente; 1011 = falha ao criar sala; 1013 = fila cheia. */
export type LobbyCloseCode = 1000 | 1008 | 1011 | 1013;

export type LobbyEffect =
  | { readonly kind: 'send'; readonly to: ConnectionId; readonly event: LobbyServerEvent }
  | { readonly kind: 'close'; readonly to: ConnectionId; readonly code: LobbyCloseCode }
  /** Marca o ticket como fora da fila (attachment), antes de qualquer `await`. */
  | { readonly kind: 'mark'; readonly conn: ConnectionId }
  | { readonly kind: 'spawn-bot'; readonly conn: ConnectionId; readonly roomId: string; readonly seed: number }
  | { readonly kind: 'schedule'; readonly at: number | null };

export interface LobbyContext {
  readonly now: number;
  readonly timeControl: TimeControlId;
  readonly newRoomId: () => string;
  /** Semente positiva de 31 bits para o Ghost Bot. */
  readonly newSeed: () => number;
  readonly config?: LobbyConfig;
  readonly canPair?: CanPair;
}

const cfgOf = (ctx: LobbyContext): LobbyConfig => ctx.config ?? LOBBY_CONFIG;

/** Próximo prazo de fallback entre os tickets na fila. */
export function nextLobbyAlarm(tickets: readonly Ticket[], cfg: LobbyConfig): number | null {
  const queue = waiting(tickets);
  return queue.length === 0 ? null : Math.min(...queue.map((t) => t.joinedAt)) + cfg.fallbackAfterMs;
}

const schedule = (tickets: readonly Ticket[], ctx: LobbyContext): LobbyEffect => ({
  kind: 'schedule',
  at: nextLobbyAlarm(tickets, cfgOf(ctx)),
});

const found = (to: ConnectionId, roomId: string, ctx: LobbyContext, opponent: 'human' | 'bot'): LobbyEffect[] => [
  { kind: 'mark', conn: to },
  { kind: 'send', to, event: { type: 'MATCH_FOUND', roomId, timeControl: ctx.timeControl, opponent } },
  { kind: 'close', to, code: 1000 },
];

const markMatched = (tickets: readonly Ticket[], conns: readonly ConnectionId[]): Ticket[] =>
  tickets.map((t) => (conns.includes(t.conn) ? { ...t, matched: true } : t));

/**
 * Ticket novo. `tickets` = os que já estavam no lobby (sem o novo).
 * Pareia com o primeiro da fila que `canPair` aceitar; senão entra na fila.
 */
export function onJoin(tickets: readonly Ticket[], ticket: Ticket, ctx: LobbyContext): LobbyEffect[] {
  const canPair = ctx.canPair ?? fifo;
  const queue = waiting(tickets).filter((t) => t.conn !== ticket.conn);
  const partner = queue.find((t) => canPair(t, ticket, ctx.now));
  if (partner !== undefined) {
    const roomId = ctx.newRoomId();
    const after = markMatched(tickets, [partner.conn]);
    return [...found(partner.conn, roomId, ctx, 'human'), ...found(ticket.conn, roomId, ctx, 'human'), schedule(after, ctx)];
  }
  const cfg = cfgOf(ctx);
  if (queue.length >= cfg.maxWaiting) {
    return [
      { kind: 'mark', conn: ticket.conn },
      { kind: 'send', to: ticket.conn, event: { type: 'ERROR', code: LOBBY_ERRORS.queueFull } },
      { kind: 'close', to: ticket.conn, code: 1013 },
    ];
  }
  const fallbackInMs = Math.max(0, ticket.joinedAt + cfg.fallbackAfterMs - ctx.now);
  return [
    { kind: 'send', to: ticket.conn, event: { type: 'QUEUE_STATUS', timeControl: ctx.timeControl, fallbackInMs } },
    schedule([...tickets, ticket], ctx),
  ];
}

/** Saída (socket fechou): só recalcula o alarme. */
export function onLeave(tickets: readonly Ticket[], conn: ConnectionId, ctx: LobbyContext): LobbyEffect[] {
  return [schedule(tickets.filter((t) => t.conn !== conn), ctx)];
}

/** Alarme: tickets vencidos ganham sala com o Ghost Bot (invariante 2). */
export function onAlarm(tickets: readonly Ticket[], ctx: LobbyContext): LobbyEffect[] {
  const cfg = cfgOf(ctx);
  const due = waiting(tickets).filter((t) => t.joinedAt + cfg.fallbackAfterMs <= ctx.now);
  const spawns = due.flatMap((t): LobbyEffect[] => [
    { kind: 'mark', conn: t.conn },
    { kind: 'spawn-bot', conn: t.conn, roomId: ctx.newRoomId(), seed: ctx.newSeed() },
  ]);
  return [...spawns, schedule(markMatched(tickets, due.map((t) => t.conn)), ctx)];
}

/** Resultado da criação da sala do bot. */
export function onBotRoom(conn: ConnectionId, roomId: string, ok: boolean, ctx: LobbyContext): LobbyEffect[] {
  if (ok) return found(conn, roomId, ctx, 'bot');
  return [
    { kind: 'send', to: conn, event: { type: 'ERROR', code: LOBBY_ERRORS.botUnavailable } },
    { kind: 'close', to: conn, code: 1011 },
  ];
}

/** Cliente não envia frames no lobby (SPEC-008 §2.2). */
export function onClientFrame(conn: ConnectionId): LobbyEffect[] {
  return [
    { kind: 'send', to: conn, event: { type: 'ERROR', code: LOBBY_ERRORS.badMessage } },
    { kind: 'close', to: conn, code: 1008 },
  ];
}
