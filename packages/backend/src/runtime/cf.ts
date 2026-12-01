/**
 * Tipos estruturais mínimos do runtime Cloudflare (SPEC-004 §4.1 itens 1–2).
 * Só o subconjunto que os adaptadores usam: evita `@cloudflare/workers-types`
 * (conflita com `lib: DOM` do tsconfig raiz) e permite fakes nos testes.
 */

/** Socket aceito pela Hibernation API (`ctx.acceptWebSocket`). */
export interface HibernatableSocket {
  send(data: string): void;
  close(code?: number, reason?: string): void;
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
}

/** Storage transacional do DO (API KV, válida no backend SQLite). */
export interface DurableStorageLike {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  deleteAll(): Promise<void>;
  setAlarm(scheduledTime: number): Promise<void>;
  deleteAlarm(): Promise<void>;
}

export interface DurableObjectStateLike {
  readonly storage: DurableStorageLike;
  acceptWebSocket(ws: HibernatableSocket): void;
  getWebSockets(): HibernatableSocket[];
}

export interface DurableObjectStubLike {
  fetch(request: Request): Promise<Response>;
}

export interface DurableObjectNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): DurableObjectStubLike;
}

/** Bindings e variáveis do Worker (`wrangler.toml` + `wrangler secret`). */
export interface RoomEnv {
  readonly ROOM: DurableObjectNamespaceLike;
  /** SPEC-008: lobby de matchmaking (um DO por modo de tempo). */
  readonly LOBBY?: DurableObjectNamespaceLike;
  /** Segredo do HMAC do `resume_token`: só via `wrangler secret put` / `.dev.vars`. */
  readonly RESUME_SECRET?: string;
  readonly DEFAULT_TIME_CONTROL?: string;
  /** Lista separada por vírgula; ausente = qualquer origem (apps Capacitor variam). */
  readonly ALLOWED_ORIGINS?: string;
}
