import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIME_CONTROL,
  LobbyServerEventSchema,
  TIME_CONTROL_IDS,
  TIME_CONTROLS,
  TimeControlIdSchema,
  isTimeControl,
} from '../../src/contracts';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';

describe('time-control (SPEC-008 §2.1)', () => {
  it('schema Zod, lista de ids e catálogo descrevem os mesmos modos', () => {
    expect([...TimeControlIdSchema.options].sort()).toEqual([...TIME_CONTROL_IDS].sort());
    expect(TIME_CONTROLS[DEFAULT_TIME_CONTROL]).toBeDefined();
    expect(TIME_CONTROLS.bullet).toEqual({ baseMs: 60_000, incrementMs: 1_000 });
  });

  it('isTimeControl não aceita protótipo nem tipos errados', () => {
    expect(isTimeControl('blitz')).toBe(true);
    expect(isTimeControl('toString')).toBe(false);
    expect(isTimeControl(undefined)).toBe(false);
    expect(isTimeControl(3)).toBe(false);
  });
});

describe('lobby-protocol (SPEC-008 §2.2)', () => {
  it.each([
    { type: 'QUEUE_STATUS', timeControl: 'blitz', fallbackInMs: 15_000 },
    { type: 'MATCH_FOUND', roomId: ROOM, timeControl: 'bullet', opponent: 'human' },
    { type: 'MATCH_FOUND', roomId: ROOM, timeControl: 'rapid', opponent: 'bot' },
    { type: 'ERROR', code: 'QUEUE_FULL' },
  ])('aceita %o', (event) => {
    expect(LobbyServerEventSchema.safeParse(event).success).toBe(true);
  });

  it.each([
    { type: 'QUEUE_STATUS', timeControl: 'hyper', fallbackInMs: 1 },
    { type: 'QUEUE_STATUS', timeControl: 'blitz', fallbackInMs: -1 },
    { type: 'MATCH_FOUND', roomId: 'nao-uuid', timeControl: 'blitz', opponent: 'human' },
    { type: 'MATCH_FOUND', roomId: ROOM, timeControl: 'blitz', opponent: 'alien' },
    { type: 'MATCH_FOUND', roomId: ROOM, timeControl: 'blitz' },
    { type: 'PING' },
  ])('rejeita %o', (event) => {
    expect(LobbyServerEventSchema.safeParse(event).success).toBe(false);
  });
});
