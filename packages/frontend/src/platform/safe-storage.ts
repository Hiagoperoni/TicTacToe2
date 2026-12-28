/**
 * Armazenamento que nunca derruba a tela (SPEC-036 §6): bloqueado ou cheio, guarda só em memória
 * até a página fechar.
 */

import { deviceStorage } from './device-storage';

export type SafeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function safeStorage(kind: 'localStorage' | 'sessionStorage'): SafeStorage {
  const memory = new Map<string, string>();
  const real = (): SafeStorage | null => {
    try {
      return kind === 'localStorage' ? deviceStorage : window[kind];
    } catch {
      return null;
    }
  };
  return {
    getItem(key) {
      if (memory.has(key)) return memory.get(key)!;
      try {
        return real()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        const store = real();
        if (store === null) throw new Error('sem armazenamento');
        store.setItem(key, value);
        memory.delete(key);
      } catch {
        memory.set(key, value);
      }
    },
    removeItem(key) {
      memory.delete(key);
      try {
        real()?.removeItem(key);
      } catch {
        // Nada gravado, nada a apagar.
      }
    },
  };
}
