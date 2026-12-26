import { describe, expect, it } from 'vitest';
import { LIMITS, checkFrame, createRateWindow, hit } from '../src/net/limits';

describe('limites de rede (SPEC-004 R4.6)', () => {
  it('frame acima de 16 KB fecha com 1009', () => {
    expect(checkFrame('a'.repeat(LIMITS.maxFrameBytes))).toBeNull();
    expect(checkFrame('a'.repeat(17 * 1024))).toBe(1009);
    expect(checkFrame('é'.repeat(9_000))).toBe(1009); // conta bytes UTF-8, não caracteres
  });

  it('11ª mensagem no mesmo segundo é bloqueada; janela desliza', () => {
    let w = createRateWindow();
    for (let i = 0; i < LIMITS.messagesPerSecond; i += 1) {
      const r = hit(w, 1_000 + i, LIMITS.messagesPerSecond);
      expect(r.allowed).toBe(true);
      w = r.window;
    }
    expect(hit(w, 1_500, LIMITS.messagesPerSecond).allowed).toBe(false);
    expect(hit(w, 2_001, LIMITS.messagesPerSecond).allowed).toBe(true);
  });

  it('6ª conexão por segundo do mesmo IP é recusada (sem guardar o IP em claro)', () => {
    let w = createRateWindow();
    for (let i = 0; i < LIMITS.connectionsPerSecondPerIp; i += 1) w = hit(w, i, LIMITS.connectionsPerSecondPerIp).window;
    expect(hit(w, 10, LIMITS.connectionsPerSecondPerIp).allowed).toBe(false);
  });
});
