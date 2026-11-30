/**
 * Adaptador do lobby (SPEC-008 B4 · §4.1 · ADR-010 §1). Um `LobbyDO` por modo de
 * tempo. Os tickets vivem nos attachments dos sockets hibernáveis (nada de storage
 * além da meta); o alarme único dispara o fallback do Ghost Bot.
 */

import type { LobbyServerEvent, TimeControlId } from '@ttt/shared/contracts';
import { GHOST_PATH, parseRoute, resolveTimeControl } from '../http/route';
import type { Ticket } from '../lobby/pairing';
import { onAlarm, onBotRoom, onClientFrame, onJoin, onLeave, type LobbyContext, type LobbyEffect } from '../lobby/reducer';
import type { ConnectionId } from '../ports';
import type { DurableObjectStateLike, HibernatableSocket, RoomEnv } from '../runtime/cf';
import { cloudflareRuntime, connectionOf, trySend, type RoomRuntime } from './durable-object';
import type { GhostRoomRequest } from './ghost-request';

export const LOBBY_STORAGE_KEYS = { meta: 'lobby-meta' } as const;

/** Host fictício do pedido interno ao stub da sala (nunca sai da Cloudflare). */
const INTERNAL_ORIGIN = 'https://room.internal';
const SEED_RANGE = 2 ** 31 - 1;

export interface LobbyRuntime extends RoomRuntime {
  /** UUID v4 da sala nova (o contrato exige UUID). */
  newRoomId(): string;
}

export function cloudflareLobbyRuntime(): LobbyRuntime {
  return { ...cloudflareRuntime(), newRoomId: () => crypto.randomUUID() };
}

function ticketOf(ws: HibernatableSocket): Ticket | null {
  const value = ws.deserializeAttachment();
  const conn = connectionOf(ws);
  if (conn === null || typeof value !== 'object' || value === null) return null;
  const { joinedAt, matched } = value as { joinedAt?: unknown; matched?: unknown };
  return typeof joinedAt === 'number' ? { conn, joinedAt, matched: matched === true } : null;
}

const plain = (status: number, code: string): Response => new Response(code, { status });

export class LobbyDO {
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly ctx: DurableObjectStateLike,
    private readonly env: RoomEnv,
    private readonly runtime: LobbyRuntime = cloudflareLobbyRuntime(),
  ) {}

  async fetch(request: Request): Promise<Response> {
    const route = parseRoute(new URL(request.url));
    if (route.kind !== 'lobby') return plain(400, 'BAD_ROUTE');
    const timeControl = resolveTimeControl(route.timeControl, this.env.DEFAULT_TIME_CONTROL);
    if ((await this.ctx.storage.get<TimeControlId>(LOBBY_STORAGE_KEYS.meta)) === undefined) {
      await this.ctx.storage.put(LOBBY_STORAGE_KEYS.meta, timeControl);
    }
    const [client, server] = this.runtime.pair();
    const ticket: Ticket = { conn: this.runtime.newId(), joinedAt: this.runtime.now() };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ conn: ticket.conn, joinedAt: ticket.joinedAt });
    await this.serial(async (ctx) => {
      const others = this.tickets().filter((t) => t.conn !== ticket.conn);
      await this.run(onJoin(others, ticket, ctx), ctx);
    });
    return this.runtime.upgrade(client);
  }

  webSocketMessage(ws: HibernatableSocket): Promise<void> {
    const conn = connectionOf(ws);
    return conn === null ? Promise.resolve() : this.serial((ctx) => this.run(onClientFrame(conn), ctx));
  }

  webSocketClose(ws: HibernatableSocket): Promise<void> {
    const conn = connectionOf(ws);
    return conn === null ? Promise.resolve() : this.serial((ctx) => this.run(onLeave(this.tickets(), conn, ctx), ctx));
  }

  webSocketError(ws: HibernatableSocket): Promise<void> {
    return this.webSocketClose(ws);
  }

  alarm(): Promise<void> {
    return this.serial((ctx) => this.run(onAlarm(this.tickets(), ctx), ctx));
  }

  private tickets(): Ticket[] {
    return this.ctx.getWebSockets().flatMap((ws) => {
      const t = ticketOf(ws);
      return t === null ? [] : [t];
    });
  }

  private find(conn: ConnectionId): HibernatableSocket | undefined {
    return this.ctx.getWebSockets().find((ws) => connectionOf(ws) === conn);
  }

  private async context(): Promise<LobbyContext> {
    const stored = await this.ctx.storage.get<TimeControlId>(LOBBY_STORAGE_KEYS.meta);
    return {
      now: this.runtime.now(),
      timeControl: resolveTimeControl(stored ?? null, this.env.DEFAULT_TIME_CONTROL),
      newRoomId: () => this.runtime.newRoomId(),
      newSeed: () => Math.floor(this.runtime.random() * SEED_RANGE) + 1,
    };
  }

  /** Fila serial: a criação da sala do bot faz `await` de rede no meio. */
  private serial(fn: (ctx: LobbyContext) => Promise<void>): Promise<void> {
    const run = this.queue.then(async () => fn(await this.context()));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async run(effects: readonly LobbyEffect[], ctx: LobbyContext): Promise<void> {
    for (const effect of effects) await this.execute(effect, ctx);
  }

  private async execute(effect: LobbyEffect, ctx: LobbyContext): Promise<void> {
    switch (effect.kind) {
      case 'send': {
        const ws = this.find(effect.to);
        if (ws !== undefined) trySend(ws, JSON.stringify(effect.event satisfies LobbyServerEvent));
        return;
      }
      case 'close':
        try {
          this.find(effect.to)?.close(effect.code, '');
        } catch {
          // já fechando
        }
        return;
      case 'mark': {
        const ws = this.find(effect.conn);
        const t = ws === undefined ? null : ticketOf(ws);
        if (ws !== undefined && t !== null) ws.serializeAttachment({ conn: t.conn, joinedAt: t.joinedAt, matched: true });
        return;
      }
      case 'schedule':
        if (effect.at === null) await this.ctx.storage.deleteAlarm();
        else await this.ctx.storage.setAlarm(effect.at);
        return;
      case 'spawn-bot': {
        const ok = await this.createBotRoom({ roomId: effect.roomId, timeControl: ctx.timeControl, seed: effect.seed });
        return this.run(onBotRoom(effect.conn, effect.roomId, ok, ctx), ctx);
      }
    }
  }

  private async createBotRoom(body: GhostRoomRequest): Promise<boolean> {
    try {
      const stub = this.env.ROOM.get(this.env.ROOM.idFromName(body.roomId));
      const res = await stub.fetch(new Request(`${INTERNAL_ORIGIN}${GHOST_PATH}`, { method: 'POST', body: JSON.stringify(body) }));
      return res.status === 201;
    } catch {
      return false;
    }
  }
}
