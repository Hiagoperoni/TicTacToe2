import { describe, expect, it } from 'vitest';
import { FALLBACK_TIME_CONTROL, GHOST_PATH, lobbyName, parseRoute, resolveTimeControl } from '../src/http/route';

const ROOM = 'c0b00000-0000-4000-8000-0000000000aa';
const at = (path: string) => parseRoute(new URL(`https://edge.test${path}`));

describe('rota do Worker (SPEC-004 §4.1 item 8)', () => {
  it('reconhece /health e /room/:uuid-v4 com controle de tempo opcional', () => {
    expect(at('/health')).toEqual({ kind: 'health' });
    expect(at(`/room/${ROOM}`)).toEqual({ kind: 'room', roomId: ROOM, timeControl: null });
    expect(at(`/room/${ROOM}?tc=bullet`)).toEqual({ kind: 'room', roomId: ROOM, timeControl: 'bullet' });
  });

  it('404 para caminhos fora do contrato (inclusive UUID não-v4 ou em maiúsculas)', () => {
    for (const path of ['/', '/room', `/room/${ROOM}/x`, '/room/not-a-uuid', `/room/${ROOM.toUpperCase()}`, '/room/c0b00000-0000-1000-8000-0000000000aa']) {
      expect(at(path)).toMatchObject({ kind: 'error', status: 404 });
    }
  });

  it('400 para `?tc=` desconhecido (inclusive chaves herdadas de Object)', () => {
    expect(at(`/room/${ROOM}?tc=hyper`)).toMatchObject({ kind: 'error', status: 400, code: 'BAD_TIME_CONTROL' });
    expect(at(`/room/${ROOM}?tc=toString`)).toMatchObject({ kind: 'error', status: 400 });
  });

  it('resolve o controle de tempo: pedido > configurado válido > padrão', () => {
    expect(resolveTimeControl('rapid', 'bullet')).toBe('rapid');
    expect(resolveTimeControl(null, 'bullet')).toBe('bullet');
    expect(resolveTimeControl(null, 'inexistente')).toBe(FALLBACK_TIME_CONTROL);
    expect(resolveTimeControl(null, undefined)).toBe(FALLBACK_TIME_CONTROL);
  });

  it('SPEC-008: /lobby com tc opcional; caminho interno do bot nunca é rota pública', () => {
    expect(at('/lobby')).toEqual({ kind: 'lobby', timeControl: null });
    expect(at('/lobby?tc=rapid')).toEqual({ kind: 'lobby', timeControl: 'rapid' });
    expect(at('/lobby?tc=x')).toMatchObject({ kind: 'error', status: 400 });
    expect(at('/lobby/x')).toMatchObject({ kind: 'error', status: 404 });
    expect(at(GHOST_PATH)).toMatchObject({ kind: 'error', status: 404 });
    expect(lobbyName('blitz')).toBe('lobby:blitz');
  });
});
