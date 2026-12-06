/**
 * Adaptador em memória (SPEC-004 B6 · ADR-009 §3): sockets simulados, alarme e
 * storage em memória, para TDD e dev sem rede. Valida todo evento de saída contra o
 * contrato Zod — o teste falha se o servidor emitir algo fora do protocolo.
 */

import { ServerEventSchema, type ServerEvent } from '@ttt/shared/contracts';
import type { TimeControlId } from '../clock/fischer';
import type { CloseCode, ConnectionId, Now, RoomScheduler, RoomStore, RoomTransport } from '../ports';
import type { BotBrain } from '../bot/brain';
import { createRoomEngine, type RoomEngine } from '../room/engine';
import type { RoomSnapshot } from '../room/snapshot';

export class MemoryTransport implements RoomTransport {
  private readonly inboxes = new Map<ConnectionId, ServerEvent[]>();
  private readonly closed = new Map<ConnectionId, CloseCode>();

  register(conn: ConnectionId): void {
    if (!this.inboxes.has(conn)) this.inboxes.set(conn, []);
  }

  send(to: ConnectionId, event: ServerEvent): void {
    if (this.closed.has(to)) return;
    this.register(to);
    this.inboxes.get(to)?.push(ServerEventSchema.parse(event));
  }

  broadcast(event: ServerEvent): void {
    for (const conn of this.inboxes.keys()) this.send(conn, event);
  }

  close(to: ConnectionId, code: CloseCode): void {
    if (!this.closed.has(to)) this.closed.set(to, code);
  }

  inbox(conn: ConnectionId): readonly ServerEvent[] {
    return this.inboxes.get(conn) ?? [];
  }

  closedWith(conn: ConnectionId): CloseCode | undefined {
    return this.closed.get(conn);
  }
}

export class MemoryScheduler implements RoomScheduler {
  alarmAt: number | null = null;
  async setAlarm(at: number | null): Promise<void> {
    this.alarmAt = at;
  }
}

export class MemoryStore implements RoomStore<RoomSnapshot> {
  private data: string | null = null;
  async load(): Promise<RoomSnapshot | null> {
    return this.data === null ? null : (JSON.parse(this.data) as RoomSnapshot);
  }
  async save(snapshot: RoomSnapshot): Promise<void> {
    this.data = JSON.stringify(snapshot); // força serialização real, como no DO
  }
  async purge(): Promise<void> {
    this.data = null;
  }
}

export interface MemoryRoomOptions {
  readonly roomId: string;
  readonly secret: string;
  readonly timeControl: TimeControlId;
  readonly now: Now;
  readonly random: () => number;
  readonly newId: () => string;
  /** SPEC-008: cérebro do bot injetável (teste determinístico e barato). */
  readonly brain?: BotBrain;
}

export function createMemoryRoom(opts: MemoryRoomOptions) {
  const transport = new MemoryTransport();
  const scheduler = new MemoryScheduler();
  const store = new MemoryStore();
  const build = (): RoomEngine => {
    const inner = createRoomEngine({ ...opts, transport, scheduler, store });
    return {
      ...inner,
      message: (conn, raw) => {
        transport.register(conn);
        return inner.message(conn, raw);
      },
    };
  };
  let engine = build();
  return {
    get engine(): RoomEngine {
      return engine;
    },
    transport,
    scheduler,
    store,
    /** Simula hibernação: descarta a memória e mantém o storage. */
    rehydrate(): void {
      engine = build();
    },
  };
}
