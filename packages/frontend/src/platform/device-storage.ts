/**
 * Tudo o que o jogo guarda no aparelho passa por aqui (SPEC-037). Ler é sempre imediato, no
 * `localStorage`; no aplicativo, cada gravação vai também para o armazenamento nativo, porque o
 * sistema pode apagar os dados do WebView. Uma revisão diz qual das duas cópias é a mais nova.
 */

export interface NativeStore {
  readonly all: () => Promise<ReadonlyMap<string, string>>;
  readonly set: (key: string, value: string) => Promise<void>;
  readonly remove: (key: string) => Promise<void>;
}

/** `web`: sem cópia nativa · `local`: valeu a do navegador · `restored`: a nativa a repôs · `failed`: sem resposta. */
export type OpenResult = 'web' | 'local' | 'restored' | 'failed';

export const REVISION_KEY = 'ttt2:revision:v1';
const PREFIXES = ['ttt2:', 'ttt.puzzles.'];
const TIMEOUT_MS = 3000;

let mirror: NativeStore | null = null;

const isOurs = (key: string): boolean => key !== REVISION_KEY && PREFIXES.some((p) => key.startsWith(p));
const revisionOf = (raw: string | null | undefined): number => {
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
};
const quiet = (job: Promise<void>): void => void job.catch(() => {});

/** O dado vai antes da revisão: interrompida no meio, a cópia nativa nunca parece mais nova do que é. */
function mirrored(write: (native: NativeStore) => Promise<void>): void {
  if (mirror === null) return;
  const revision = String(revisionOf(localStorage.getItem(REVISION_KEY)) + 1);
  quiet(write(mirror));
  quiet(mirror.set(REVISION_KEY, revision));
  try {
    localStorage.setItem(REVISION_KEY, revision);
  } catch {
    // Cheio: o dado em si já está gravado nas duas cópias.
  }
}

/** Como o `localStorage`, pode lançar erro se o navegador bloquear ou estiver cheio. */
export const deviceStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => {
    localStorage.setItem(key, value);
    mirrored((native) => native.set(key, value));
  },
  removeItem: (key) => {
    localStorage.removeItem(key);
    mirrored((native) => native.remove(key));
  },
};

const localKeys = (): string[] => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '').filter(isOurs);

function within<T>(job: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('armazenamento nativo sem resposta')), ms);
    job.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Uma vez, antes de a primeira tela ler qualquer coisa. */
export async function openDeviceStorage(native: NativeStore | null, timeoutMs = TIMEOUT_MS): Promise<OpenResult> {
  mirror = null;
  if (native === null) return 'web';
  try {
    const saved = await within(native.all(), timeoutMs);
    const nativeRevision = revisionOf(saved.get(REVISION_KEY));
    const localRevision = revisionOf(localStorage.getItem(REVISION_KEY));

    if (nativeRevision > localRevision) {
      for (const key of localKeys()) if (!saved.has(key)) localStorage.removeItem(key);
      for (const [key, value] of saved) if (isOurs(key)) localStorage.setItem(key, value);
      localStorage.setItem(REVISION_KEY, String(nativeRevision));
      mirror = native;
      return 'restored';
    }

    // A do navegador vale: a nativa recebe só o que estiver diferente.
    const kept = localKeys();
    for (const key of saved.keys()) if (isOurs(key) && !kept.includes(key)) quiet(native.remove(key));
    for (const key of kept) {
      const value = localStorage.getItem(key)!;
      if (saved.get(key) !== value) quiet(native.set(key, value));
    }
    const revision = String(Math.max(1, localRevision));
    if (saved.get(REVISION_KEY) !== revision) quiet(native.set(REVISION_KEY, revision));
    localStorage.setItem(REVISION_KEY, revision);
    mirror = native;
    return 'local';
  } catch {
    // Sem espelho nesta sessão: a cópia nativa fica como estava, para a próxima abertura.
    return 'failed';
  }
}
