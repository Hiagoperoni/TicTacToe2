/** Luta em andamento (SPEC-030 §2.9): só as ações. Fechar o jogo no meio não perde nem desfaz nada. */

import type { BattleAction } from '@ttt/shared/contracts';

const KEY = 'ttt2:battle:v1';

export function loadBattle(seed: number): readonly BattleAction[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    // As ações em si são conferidas ao refazer a luta: uma ilegal descarta tudo.
    return typeof saved === 'object' && saved !== null && 'seed' in saved && saved.seed === seed && 'actions' in saved && Array.isArray(saved.actions) ? (saved.actions as BattleAction[]) : [];
  } catch {
    return [];
  }
}

export function saveBattle(seed: number, actions: readonly BattleAction[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ seed, actions }));
  } catch {
    // Sem armazenamento: a luta recomeça se a página fechar.
  }
}
