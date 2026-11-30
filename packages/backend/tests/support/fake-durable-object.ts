/**
 * Fakes do runtime Cloudflare para testes do B7 (SPEC-004 §4.1). Semântica:
 * storage com structured clone, alarme único, sockets fechados somem de
 * `getWebSockets()` e lançam no `send`, como no runtime real.
 */

import type { ServerEvent } from '@ttt/shared/contracts';
import { ServerEventSchema } from '@ttt/shared/contracts';
import type { RoomRuntime } from '../../src/adapters/durable-object';
import type { DurableObjectStateLike, DurableStorageLike, HibernatableSocket } from '../../src/runtime/cf';

export class FakeSocket implements HibernatableSocket {
  readonly sent: string[] = [];
  closedWith: number | null = null;
  private attachment: unknown = undefined;

  send(data: string): void {
    if (this.closedWith !== null) throw new Error('socket fechado');
    this.sent.push(data);
  }
  close(code?: number): void {
    this.closedWith = code ?? 1005;
  }
  serializeAttachment(value: unknown): void {
    this.attachment = structuredClone(value);
  }
  deserializeAttachment(): unknown {
    return structuredClone(this.attachment);
  }
  /** Eventos recebidos, validados contra o contrato. */
  events(): ServerEvent[] {
    return this.sent.map((raw) => ServerEventSchema.parse(JSON.parse(raw)));
  }
  last(type: ServerEvent['type']): ServerEvent | undefined {
    return [...this.events()].reverse().find((e) => e.type === type);
  }
}

export class FakeStorage implements DurableStorageLike {
  readonly data = new Map<string, unknown>();
  alarm: number | null = null;
  writes = 0;

  async get<T>(key: string): Promise<T | undefined> {
    return this.data.has(key) ? (structuredClone(this.data.get(key)) as T) : undefined;
  }
  async put<T>(key: string, value: T): Promise<void> {
    this.writes += 1;
    this.data.set(key, structuredClone(value));
  }
  async deleteAll(): Promise<void> {
    this.data.clear(); // como no runtime: não apaga o alarme
  }
  async setAlarm(at: number): Promise<void> {
    this.alarm = at;
  }
  async deleteAlarm(): Promise<void> {
    this.alarm = null;
  }
}

export class FakeState implements DurableObjectStateLike {
  readonly storage = new FakeStorage();
  readonly sockets: FakeSocket[] = [];

  acceptWebSocket(ws: HibernatableSocket): void {
    this.sockets.push(ws as FakeSocket);
  }
  getWebSockets(): HibernatableSocket[] {
    return this.sockets.filter((s) => s.closedWith === null);
  }
}

export const UPGRADED = 299; // 101 não é construível no Node; status de marcação

export function fakeRuntime(clock: { t: number }, random = 0.9): RoomRuntime & { readonly pairs: FakeSocket[] } {
  let ids = 0;
  const pairs: FakeSocket[] = [];
  return {
    pairs,
    now: () => clock.t,
    random: () => random,
    newId: () => `id-${(ids += 1)}`,
    pair: () => {
      const server = new FakeSocket();
      pairs.push(server);
      return [{ client: pairs.length }, server];
    },
    upgrade: () => new Response(null, { status: UPGRADED }),
  };
}
