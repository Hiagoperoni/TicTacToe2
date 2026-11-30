import { describe, expect, it } from 'vitest';
import { buildInviteLink, newInviteRoomId, parseInvite } from '../../src/net/room-link';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';

describe('convite por link (SPEC-008 R8.8)', () => {
  it('ida e volta: monta o link sem query antiga e lê o convite do hash', () => {
    const link = buildInviteLink('https://jogo.example/app/?utm=x#velho', { roomId: ROOM, timeControl: 'bullet' });
    expect(link).toBe(`https://jogo.example/app/#room=${ROOM}&tc=bullet`);
    expect(parseInvite(new URL(link).hash)).toEqual({ roomId: ROOM, timeControl: 'bullet' });
  });

  it('tc ausente ⇒ modo padrão; maiúsculas normalizadas', () => {
    expect(parseInvite(`#room=${ROOM.toUpperCase()}`)).toEqual({ roomId: ROOM, timeControl: 'blitz' });
  });

  it.each(['', '#', '#room=abc', `#room=${ROOM}&tc=hyper`, `#room=${ROOM}&tc=toString`, '#room=c0b00000-0000-1000-8000-0000000000aa'])(
    'inválido ⇒ null: %s',
    (hash) => {
      expect(parseInvite(hash)).toBeNull();
    },
  );

  it('sala nova é UUID v4 em minúsculas', () => {
    expect(newInviteRoomId(() => ROOM.toUpperCase())).toBe(ROOM);
    expect(parseInvite(`#room=${newInviteRoomId()}`)).not.toBeNull();
  });
});
