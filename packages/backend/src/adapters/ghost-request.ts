/**
 * Pedido interno lobby ⇒ sala do Ghost Bot (SPEC-008 §2.5). Validado na chegada
 * mesmo vindo de dentro: o corpo atravessa uma fronteira de rede (stub do DO).
 */

import { z } from 'zod';
import { TimeControlIdSchema, type TimeControlId } from '@ttt/shared/contracts';

export interface GhostRoomRequest {
  readonly roomId: string;
  readonly timeControl: TimeControlId;
  readonly seed: number;
}

const GhostRoomRequestSchema = z
  .object({
    roomId: z.string().uuid(),
    timeControl: TimeControlIdSchema,
    seed: z.number().int().positive().max(2 ** 31),
  })
  .strict();

export function parseGhostRequest(raw: string): GhostRoomRequest | null {
  try {
    const parsed = GhostRoomRequestSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
