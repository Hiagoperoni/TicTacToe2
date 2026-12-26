/**
 * Lógica do Worker de borda (SPEC-004 B7 · §4.1 item 8 · ADR-009). Valida rota, upgrade,
 * origem e 5 conexões/s por chave opaca; encaminha ao `RoomDO` por `idFromName` (ou ao `LobbyDO` do modo — SPEC-008).
 * Nunca loga nem persiste IP (R4.8).
 */

import { LIMITS, createRateWindow, hit, type RateWindow } from './net/limits';
import { lobbyName, parseRoute, resolveTimeControl } from './http/route';
import type { Now } from './ports';
import type { RoomEnv } from './runtime/cf';

/** Teto de chaves no limitador do isolate antes de varrer as expiradas. */
export const MAX_TRACKED_KEYS = 10_000;
const KEY_HEX_CHARS = 32;

const reply = (status: number, code: string, headers?: Record<string, string>): Response =>
  new Response(code, { status, headers: { 'content-type': 'text/plain; charset=utf-8', ...headers } });

/** Chave opaca do limitador: SHA-256(segredo ‖ ip) truncado — o IP não fica na memória. */
export async function opaqueKey(secret: string, ip: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}|${ip}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, KEY_HEX_CHARS);
}

export function originAllowed(origin: string | null, allowed: string | undefined): boolean {
  if (!allowed) return true;
  const list = allowed.split(',').map((o) => o.trim()).filter((o) => o !== '');
  return origin !== null && list.includes(origin);
}

export interface WorkerDeps {
  readonly now: Now;
  /** Padrão `MAX_TRACKED_KEYS`; menor só em teste. */
  readonly maxTrackedKeys?: number;
}

export function createWorker(deps: WorkerDeps) {
  const windows = new Map<string, RateWindow>();
  const cap = deps.maxTrackedKeys ?? MAX_TRACKED_KEYS;

  const sweep = (now: number) => {
    if (windows.size < cap) return;
    for (const [key, w] of windows) {
      if (w.hits.every((t) => now - t >= LIMITS.windowMs)) windows.delete(key);
    }
  };

  return {
    /** Chaves vivas no limitador (observabilidade e teste). */
    trackedKeys: (): number => windows.size,

    async fetch(request: Request, env: RoomEnv): Promise<Response> {
      const route = parseRoute(new URL(request.url));
      if (route.kind === 'health') return reply(200, 'OK');
      if (route.kind === 'error') return reply(route.status, route.code);
      if (request.method !== 'GET') return reply(405, 'METHOD_NOT_ALLOWED', { allow: 'GET' });
      if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
        return reply(426, 'UPGRADE_REQUIRED', { upgrade: 'websocket' });
      }
      const secret = env.RESUME_SECRET;
      if (!secret) return reply(500, 'MISCONFIGURED');
      if (!originAllowed(request.headers.get('origin'), env.ALLOWED_ORIGINS)) return reply(403, 'FORBIDDEN_ORIGIN');

      const now = deps.now();
      sweep(now);
      const key = await opaqueKey(secret, request.headers.get('cf-connecting-ip') ?? 'unknown');
      const rate = hit(windows.get(key) ?? createRateWindow(), now, LIMITS.connectionsPerSecondPerIp);
      windows.set(key, rate.window);
      if (!rate.allowed) return reply(429, 'TOO_MANY_CONNECTIONS', { 'retry-after': '1' });

      if (route.kind === 'lobby') {
        if (env.LOBBY === undefined) return reply(500, 'MISCONFIGURED');
        const tc = resolveTimeControl(route.timeControl, env.DEFAULT_TIME_CONTROL);
        return env.LOBBY.get(env.LOBBY.idFromName(lobbyName(tc))).fetch(request);
      }
      return env.ROOM.get(env.ROOM.idFromName(route.roomId)).fetch(request);
    },
  };
}
