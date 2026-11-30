/// <reference types="vite/client" />

/** Variáveis de build do frontend (SPEC-004 §4.2 · SPEC-008 §4.3). */
interface ImportMetaEnv {
  readonly VITE_ROOM_SERVER_URL?: string;
  readonly VITE_ONLINE_TRANSPORT?: string;
}
