/**
 * Orquestrador da sala (SPEC-004 B6 · ADR-009 §2–3). Fronteira de entrada: aplica
 * limites de rede, valida com Zod, verifica o `resume_token` (async) e então chama o
 * reducer puro. Executa os efeitos pelas portas. Não conhece Cloudflare nem Node.
 */

import { ClientEventSchema, decodeGameState } from '@ttt/shared/contracts';
import { createMctsBrain, type BotBrain } from '../bot/brain';
import type { TimeControlId } from '../clock/fischer';
import { LIMITS, checkFrame, createRateWindow, hit, type RateWindow } from '../net/limits';
import type { ConnectionId, Now, RoomScheduler, RoomStore, RoomTransport } from '../ports';
import { nextAlarm, reduce, type RoomInput } from './reducer';
import { issueResumeToken, verifyResumeToken } from './resume-token';
import { botSearchSeed } from './bot-turn';
import { ROOM_TIMINGS, createBotRoom, createRoom, type InternalEffect, type RoomSnapshot } from './snapshot';

export interface RoomEngineDeps {
  readonly roomId: string;
  readonly secret: string;
  readonly timeControl: TimeControlId;
  readonly now: Now;
  readonly random: () => number;
  /** Gera `player_id` opaco (ex.: `crypto.randomUUID`). */
  readonly newId: () => string;
  readonly transport: RoomTransport;
  readonly scheduler: RoomScheduler;
  readonly store: RoomStore<RoomSnapshot>;
  /** SPEC-008: cérebro do Ghost Bot (padrão: MCTS com teto de iterações). */
  readonly brain?: BotBrain;
}

export interface RoomEngine {
  message(conn: ConnectionId, raw: string): Promise<void>;
  close(conn: ConnectionId): Promise<void>;
  alarm(): Promise<void>;
  /** Snapshot em memória (`null` antes de carregar ou após o fim). */
  snapshot(): RoomSnapshot | null;
  /** SPEC-008: cria a sala já com o Ghost Bot; `false` se a sala já existe. */
  seedGhost(seed: number): Promise<boolean>;
}

export function createRoomEngine(deps: RoomEngineDeps): RoomEngine {
  let current: RoomSnapshot | null = null;
  let loaded = false;
  const rates = new Map<ConnectionId, RateWindow>();
  const brain = deps.brain ?? createMctsBrain();

  const ensureLoaded = async () => {
    if (!loaded) {
      current = await deps.store.load();
      loaded = true;
    }
  };

  const reject = (conn: ConnectionId, code: string, closeWith?: 1008) => {
    deps.transport.send(conn, { type: 'ERROR', code });
    if (closeWith !== undefined) deps.transport.close(conn, closeWith);
  };

  const execute = async (effect: InternalEffect) => {
    switch (effect.kind) {
      case 'send':
        return deps.transport.send(effect.to, effect.event);
      case 'broadcast':
        return deps.transport.broadcast(effect.event);
      case 'close':
        return deps.transport.close(effect.to, effect.code);
      case 'schedule':
        return deps.scheduler.setAlarm(effect.at);
      case 'purge':
        return deps.store.purge();
      case 'issue-token': {
        const resumeToken = await issueResumeToken(deps.secret, {
          matchId: deps.roomId,
          playerId: effect.playerId,
          expiresAt: deps.now() + ROOM_TIMINGS.resumeTokenTtlMs,
        });
        return deps.transport.send(effect.to, { type: 'SESSION_ISSUED', player: effect.player, resumeToken });
      }
      case 'bot-think': {
        if (current === null) return undefined;
        const move = brain(decodeGameState(current.game), botSearchSeed(current));
        return apply(current, { kind: 'bot-move', move });
      }
    }
  };

  const apply = async (base: RoomSnapshot, input: RoomInput): Promise<void> => {
    const result = reduce(base, input, { now: deps.now(), random: deps.random });
    current = result.snapshot;
    if (current !== null) await deps.store.save(current);
    for (const effect of result.effects) await execute(effect);
  };

  return {
    snapshot: () => current,

    async seedGhost(seed) {
      await ensureLoaded();
      if (current !== null) return false;
      current = createBotRoom(deps.roomId, deps.timeControl, seed, deps.now());
      await deps.store.save(current);
      await deps.scheduler.setAlarm(nextAlarm(current));
      return true;
    },

    async message(conn, raw) {
      const tooBig = checkFrame(raw);
      if (tooBig !== null) return deps.transport.close(conn, tooBig);
      const rate = hit(rates.get(conn) ?? createRateWindow(), deps.now(), LIMITS.messagesPerSecond);
      rates.set(conn, rate.window);
      if (!rate.allowed) return reject(conn, 'RATE_LIMITED', 1008);

      let json: unknown;
      try {
        json = JSON.parse(raw);
      } catch {
        return reject(conn, 'BAD_MESSAGE');
      }
      const parsed = ClientEventSchema.safeParse(json);
      if (!parsed.success) return reject(conn, 'BAD_MESSAGE');
      const event = parsed.data;

      await ensureLoaded();
      if (event.type !== 'JOIN_ROOM') {
        if (current === null) return reject(conn, 'NOT_JOINED');
        return apply(current, { kind: 'client', conn, event });
      }
      if (event.roomId !== deps.roomId) return reject(conn, 'WRONG_ROOM', 1008);
      let playerId = deps.newId();
      const resumed = event.token !== '';
      if (resumed) {
        const claims = await verifyResumeToken(deps.secret, event.token, deps.roomId, deps.now());
        if (claims === null) return reject(conn, 'BAD_TOKEN', 1008);
        playerId = claims.playerId;
      }
      return apply(current ?? createRoom(deps.roomId, deps.timeControl), { kind: 'join', conn, playerId, resumed });
    },

    async close(conn) {
      rates.delete(conn);
      await ensureLoaded();
      if (current !== null) await apply(current, { kind: 'close', conn });
    },

    async alarm() {
      await ensureLoaded();
      if (current !== null) await apply(current, { kind: 'alarm' });
    },
  };
}
