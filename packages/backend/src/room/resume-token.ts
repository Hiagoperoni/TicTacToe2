/**
 * `resume_token` (SPEC-004 §1.4/§1.4.1): `base64url(JSON{m,p,e}) + "." + base64url(HMAC-SHA256)`.
 * Usa WebCrypto (`crypto.subtle`), disponível em Node ≥ 20 e no Workers — sem dependências.
 * Zero-PII: `player_id` é opaco.
 */

export interface ResumeClaims {
  readonly matchId: string;
  readonly playerId: string;
  readonly expiresAt: number;
}

const enc = new TextEncoder();

function toB64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function issueResumeToken(secret: string, claims: ResumeClaims): Promise<string> {
  const body = toB64Url(enc.encode(JSON.stringify({ m: claims.matchId, p: claims.playerId, e: claims.expiresAt })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body));
  return `${body}.${toB64Url(new Uint8Array(sig))}`;
}

/** Devolve o `playerId` se assinatura, sala e validade baterem; senão `null`. */
export async function verifyResumeToken(
  secret: string,
  token: string,
  matchId: string,
  now: number,
): Promise<{ readonly playerId: string } | null> {
  const [body, sig, extra] = token.split('.');
  if (body === undefined || sig === undefined || extra !== undefined) return null;
  const sigBytes = fromB64Url(sig);
  const bodyBytes = fromB64Url(body);
  if (sigBytes === null || bodyBytes === null) return null;
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), sigBytes, enc.encode(body));
  if (!ok) return null;
  try {
    const claims = JSON.parse(new TextDecoder().decode(bodyBytes)) as { m?: unknown; p?: unknown; e?: unknown };
    if (claims.m !== matchId || typeof claims.p !== 'string' || typeof claims.e !== 'number') return null;
    return claims.e > now ? { playerId: claims.p } : null;
  } catch {
    return null;
  }
}
