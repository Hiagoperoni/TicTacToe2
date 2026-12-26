import { describe, expect, it } from 'vitest';
import { ACTIVE_ROOM_KEY, clearActiveRoom, resumableRoom, saveActiveRoom } from '../../src/online/active-room';
import { memoryTokenStore } from '../../src/net/room-client';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';

function storage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('partida ativa da aba — retomada no F5 (SPEC-008 A5)', () => {
  it('retoma só com registro válido e token vivo', () => {
    const s = storage();
    const tokens = memoryTokenStore();
    saveActiveRoom(s, { roomId: ROOM, timeControl: 'bullet', opponent: 'bot' });
    expect(resumableRoom(s, tokens)).toBeNull(); // sem token: partida acabou
    expect(s.data.has(ACTIVE_ROOM_KEY)).toBe(false);

    saveActiveRoom(s, { roomId: ROOM, timeControl: 'bullet', opponent: 'bot' });
    tokens.set(ROOM, 'tok');
    expect(resumableRoom(s, tokens)).toEqual({ roomId: ROOM, timeControl: 'bullet', opponent: 'bot' });
    clearActiveRoom(s);
    expect(resumableRoom(s, tokens)).toBeNull();
  });

  it.each(['lixo', '{"roomId":"x","timeControl":"bullet","opponent":"bot"}', `{"roomId":"${ROOM}","timeControl":"hyper","opponent":"bot"}`])(
    'registro corrompido é descartado: %s',
    (raw) => {
      const s = storage();
      s.setItem(ACTIVE_ROOM_KEY, raw);
      const tokens = memoryTokenStore();
      tokens.set(ROOM, 'tok');
      expect(resumableRoom(s, tokens)).toBeNull();
      expect(s.data.has(ACTIVE_ROOM_KEY)).toBe(false);
    },
  );
});
