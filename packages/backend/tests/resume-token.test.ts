import { describe, expect, it } from 'vitest';
import { issueResumeToken, verifyResumeToken } from '../src/room/resume-token';

const SECRET = 'segredo-de-teste-nao-usar-em-producao';
const MATCH = 'c0b00000-0000-4000-8000-000000000001';

describe('resume_token HMAC-SHA256 (SPEC-004 §1.4)', () => {
  it('emite e verifica (match, player, validade)', async () => {
    const token = await issueResumeToken(SECRET, { matchId: MATCH, playerId: 'p-1', expiresAt: 10_000 });
    await expect(verifyResumeToken(SECRET, token, MATCH, 5_000)).resolves.toEqual({ playerId: 'p-1' });
  });

  it('rejeita token adulterado, expirado, de outra sala ou outro segredo', async () => {
    const token = await issueResumeToken(SECRET, { matchId: MATCH, playerId: 'p-1', expiresAt: 10_000 });
    const [body, sig] = token.split('.');
    const forged = `${body}x.${sig}`;
    await expect(verifyResumeToken(SECRET, forged, MATCH, 5_000)).resolves.toBeNull();
    await expect(verifyResumeToken(SECRET, token, MATCH, 10_001)).resolves.toBeNull();
    await expect(verifyResumeToken(SECRET, token, 'c0b00000-0000-4000-8000-000000000002', 5_000)).resolves.toBeNull();
    await expect(verifyResumeToken('outro', token, MATCH, 5_000)).resolves.toBeNull();
    await expect(verifyResumeToken(SECRET, 'lixo', MATCH, 5_000)).resolves.toBeNull();
  });

  it('troca de player_id no corpo invalida a assinatura', async () => {
    const token = await issueResumeToken(SECRET, { matchId: MATCH, playerId: 'p-1', expiresAt: 10_000 });
    const other = await issueResumeToken(SECRET, { matchId: MATCH, playerId: 'p-2', expiresAt: 10_000 });
    const mixed = `${other.split('.')[0]}.${token.split('.')[1]}`;
    await expect(verifyResumeToken(SECRET, mixed, MATCH, 5_000)).resolves.toBeNull();
  });
});
