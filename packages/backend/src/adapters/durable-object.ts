/**
 * Adaptador Durable Object (SPEC-004 B7 · §4.1 · ADR-009 §3–4). Liga o engine puro
 * à Hibernation API: sockets ⇒ `ConnectionId` por attachment, alarme único do DO,
 * snapshot no storage (sobrevive à hibernação) e `purge` total no fim (R4.8).
 */

import type { ServerEvent } from '@ttt/shared/contracts';
import type { TimeControlId } from '../clock/fischer';
import { GHOST_PATH, parseRoute, resolveTimeControl } from '../http/route';
import { parseGhostRequest } from './ghost-request';
import type { CloseCode, ConnectionId, Now, RoomScheduler, RoomStore, RoomTransport } from '../ports';
import { createRoomEngine, type RoomEngine } from '../room/engine';
import type { RoomSnapshot } from '../room/snapshot';
import type { DurableObjectStateLike, DurableStorageLike, HibernatableSocket, RoomEnv } from '../runtime/cf';

export const STORAGE_KEYS = { meta: 'meta', snapshot: 'snapshot' } as const;

export interface RoomMeta {
  readonly roomId: string;
  readonly timeControl: TimeControlId;
}

/** Globais do runtime, injetáveis para teste em Node. */
export interface RoomRuntime {
  readonly now: Now;
  readonly random: () => number;
  readonly newId: () => string;
  /** `new WebSocketPair()` ⇒ `[client, server]`. */
  pair(): readonly [unknown, HibernatableSocket];
  /** Resposta `101 Switching Protocols` com o socket do cliente. */
  upgrade(client: unknown): Response;
}

type PairCtor = new () => { 0: unknown; 1: HibernatableSocket };

export function cloudflareRuntime(): RoomRuntime {
  return {
    now: () => Date.now(),
    random: () => Math.random(),
    newId: () => crypto.randomUUID(),
    pair: () => {
      const pair = new (globalThis as unknown as { WebSocketPair: PairCtor }).WebSocketPair();
      return [pair[0], pair[1]];
    },
    upgrade: (client) => new Response(null, { status: 101, webSocket: client } as ResponseInit),
  };
}

export function connectionOf(ws: HibernatableSocket): ConnectionId | null {
  const value = ws.deserializeAttachment();
  if (typeof value !== 'object' || value === null) return null;
  const conn = (value as { conn?: unknown }).conn;
  return typeof conn === 'string' ? conn : null;
}

export function trySend(ws: HibernatableSocket, raw: string): void {
  try {
    ws.send(raw);
  } catch {
    // socket fechado entre o evento e o envio; o close chega pelo handler
  }
}

export class SocketTransport implements RoomTransport {
  constructor(private readonly ctx: DurableObjectStateLike) {}

  private find(conn: ConnectionId): HibernatableSocket | undefined {
    return this.ctx.getWebSockets().find((ws) => connectionOf(ws) === conn);
  }

  send(to: ConnectionId, event: ServerEvent): void {
    const ws = this.find(to);
    if (ws !== undefined) trySend(ws, JSON.stringify(event));
  }

  broadcast(event: ServerEvent): void {
    const raw = JSON.stringify(event);
    for (const ws of this.ctx.getWebSockets()) trySend(ws, raw);
  }

  close(to: ConnectionId, code: CloseCode): void {
    try {
      this.find(to)?.close(code, '');
    } catch {
      // socket já fechando: nada a fazer
    }
  }
}

export class StorageScheduler implements RoomScheduler {
  constructor(private readonly storage: DurableStorageLike) {}
  async setAlarm(at: number | null): Promise<void> {
    if (at === null) await this.storage.deleteAlarm();
    else await this.storage.setAlarm(at);
  }
}

export class StorageStore implements RoomStore<RoomSnapshot> {
  constructor(private readonly storage: DurableStorageLike) {}
  async load(): Promise<RoomSnapshot | null> {
    return (await this.storage.get<RoomSnapshot>(STORAGE_KEYS.snapshot)) ?? null;
  }
  async save(snapshot: RoomSnapshot): Promise<void> {
    await this.storage.put(STORAGE_KEYS.snapshot, snapshot);
  }
  async purge(): Promise<void> {
    await this.storage.deleteAll();
    await this.storage.deleteAlarm();
  }
}

const decoder = new TextDecoder();
export const textOf = (message: string | ArrayBuffer): string => (typeof message === 'string' ? message : decoder.decode(message));
const asText = textOf;
const plain = (status: number, code: string): Response => new Response(code, { status });

export class RoomDO {
  private engine: RoomEngine | null = null;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly ctx: DurableObjectStateLike,
    private readonly env: RoomEnv,
    private readonly runtime: RoomRuntime = cloudflareRuntime(),
  ) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === GHOST_PATH) return this.seedGhost(request);
    const route = parseRoute(url);
    if (route.kind !== 'room') return plain(400, 'BAD_ROUTE');
    if (!this.env.RESUME_SECRET) return plain(500, 'MISCONFIGURED');
    const stored = await this.ctx.storage.get<RoomMeta>(STORAGE_KEYS.meta);
    if (stored === undefined) {
      const timeControl = resolveTimeControl(route.timeControl, this.env.DEFAULT_TIME_CONTROL);
      await this.ctx.storage.put<RoomMeta>(STORAGE_KEYS.meta, { roomId: route.roomId, timeControl });
      this.engine = null; // sala nova (ou após purge): engine reconstruído com a meta nova
    }
    const [client, server] = this.runtime.pair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ conn: this.runtime.newId() });
    return this.runtime.upgrade(client);
  }

  /**
   * SPEC-008 §4.2: o lobby cria a sala já com o Ghost Bot. Só via stub interno
   * (o Worker público responde 404/405 a este caminho). Sala existente ⇒ 409.
   */
  private async seedGhost(request: Request): Promise<Response> {
    if (request.method !== 'POST') return plain(405, 'METHOD_NOT_ALLOWED');
    if (!this.env.RESUME_SECRET) return plain(500, 'MISCONFIGURED');
    const body = parseGhostRequest(await request.text());
    if (body === null) return plain(400, 'BAD_GHOST_REQUEST');
    return this.serialValue(async () => {
      if ((await this.ctx.storage.get<RoomMeta>(STORAGE_KEYS.meta)) !== undefined) return plain(409, 'ROOM_EXISTS');
      await this.ctx.storage.put<RoomMeta>(STORAGE_KEYS.meta, { roomId: body.roomId, timeControl: body.timeControl });
      this.engine = null;
      const engine = await this.ensureEngine();
      if (engine === null || !(await engine.seedGhost(body.seed))) return plain(409, 'ROOM_EXISTS');
      return plain(201, 'CREATED');
    });
  }

  webSocketMessage(ws: HibernatableSocket, message: string | ArrayBuffer): Promise<void> {
    return this.serial(ws, (engine, conn) => engine.message(conn, asText(message)));
  }

  webSocketClose(ws: HibernatableSocket): Promise<void> {
    return this.serial(ws, (engine, conn) => engine.close(conn));
  }

  webSocketError(ws: HibernatableSocket): Promise<void> {
    return this.serial(ws, (engine, conn) => engine.close(conn));
  }

  alarm(): Promise<void> {
    return this.serial(null, (engine) => engine.alarm());
  }

  /** Fila serial: o input gate do DO não cobre o `await` do WebCrypto (§4.1 item 5). */
  private serial(ws: HibernatableSocket | null, fn: (engine: RoomEngine, conn: ConnectionId) => Promise<void>): Promise<void> {
    const run = this.queue.then(async () => {
      const conn = ws === null ? '' : connectionOf(ws);
      if (conn === null) return;
      const engine = await this.ensureEngine();
      if (engine !== null) await fn(engine, conn);
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Mesma fila serial, devolvendo um valor (criação da sala do bot). */
  private serialValue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async ensureEngine(): Promise<RoomEngine | null> {
    if (this.engine !== null) return this.engine;
    const meta = await this.ctx.storage.get<RoomMeta>(STORAGE_KEYS.meta);
    const secret = this.env.RESUME_SECRET;
    if (meta === undefined || !secret) return null;
    this.engine = createRoomEngine({
      roomId: meta.roomId,
      secret,
      timeControl: meta.timeControl,
      now: this.runtime.now,
      random: this.runtime.random,
      newId: this.runtime.newId,
      transport: new SocketTransport(this.ctx),
      scheduler: new StorageScheduler(this.ctx.storage),
      store: new StorageStore(this.ctx.storage),
    });
    return this.engine;
  }
}
