/**
 * Protocolo do lobby de matchmaking (SPEC-008 §2.2 · ADR-010). O cliente não envia
 * mensagens: conectar em `/lobby?tc=` entra na fila, fechar sai.
 */

import { z } from 'zod';
import { TimeControlIdSchema } from './time-control';

export const OpponentKindSchema = z.enum(['human', 'bot']);

/** Códigos de `ERROR` do lobby. */
export const LOBBY_ERRORS = {
  queueFull: 'QUEUE_FULL',
  badMessage: 'BAD_MESSAGE',
  botUnavailable: 'BOT_UNAVAILABLE',
} as const;

export const LobbyServerEventSchema = z.discriminatedUnion('type', [
  /** Ao entrar: quanto falta para o fallback do bot (o cliente conta localmente). */
  z.object({ type: z.literal('QUEUE_STATUS'), timeControl: TimeControlIdSchema, fallbackInMs: z.number().int().nonnegative() }),
  /** Seguido de fechamento 1000 pelo servidor. */
  z.object({ type: z.literal('MATCH_FOUND'), roomId: z.string().uuid(), timeControl: TimeControlIdSchema, opponent: OpponentKindSchema }),
  z.object({ type: z.literal('ERROR'), code: z.string() }),
]);

export type OpponentKind = z.infer<typeof OpponentKindSchema>;
export type LobbyServerEvent = z.infer<typeof LobbyServerEventSchema>;
