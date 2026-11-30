/**
 * Configuração do cliente multiplayer (SPEC-004 §4.2 itens 2–3). Valores de
 * política ficam aqui, nunca espalhados pelo código.
 */

export const ROOM_CLIENT_CONFIG = {
  /** Espera entre tentativas de reconexão; a última se repete. */
  backoffMs: [250, 500, 1_000, 2_000, 4_000, 8_000],
  /** Janela de graça do servidor (R4.4): depois dela a sala já deu W.O. */
  reconnectWindowMs: 30_000,
  /** Fechamentos sem retry: sala encerrou/outra aba (1000), política (1008), frame (1009). */
  noRetryCloseCodes: [1000, 1008, 1009],
  /** Erros do servidor que invalidam o token guardado. */
  tokenInvalidatingErrors: ['BAD_TOKEN', 'UNKNOWN_PLAYER'],
  tokenKeyPrefix: 'ttt.resume.',
  /** Servidor local do `wrangler dev` (packages/backend/README.md). */
  devServerUrl: 'ws://127.0.0.1:8787',
} as const;

/** URL do servidor: configurada (ex.: `VITE_ROOM_SERVER_URL`) ou a de dev. */
export function resolveRoomServerUrl(configured: string | undefined): string {
  const value = configured?.trim();
  return value ? value : ROOM_CLIENT_CONFIG.devServerUrl;
}

/** `ws(s)://host/room/<roomId>?tc=<controle>`; aceita base com ou sem `/` final. */
export function roomUrl(serverUrl: string, roomId: string, timeControl?: string): string {
  const base = serverUrl.endsWith('/') ? serverUrl : `${serverUrl}/`;
  const url = new URL(`room/${encodeURIComponent(roomId)}`, base);
  if (timeControl) url.searchParams.set('tc', timeControl);
  return url.toString();
}
