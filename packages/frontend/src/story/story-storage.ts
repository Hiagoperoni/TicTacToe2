/** O que a história já mostrou neste aparelho: a abertura (SPEC-017 §2.4) e quem já foi enfrentado (SPEC-030). */

import type { EnemyId } from '@ttt/shared/contracts';
import { deviceStorage } from '../platform/device-storage';

const KEY = 'ttt2:story:v1';
const TOLD_KEY = 'ttt2:told:v1';
const FACED_KEY = 'ttt2:faced:v1';

export function introSeen(): boolean {
  try {
    return deviceStorage.getItem(KEY) !== null;
  } catch {
    return true; // Sem armazenamento, melhor não repetir a cada visita.
  }
}

export function markIntroSeen(): void {
  try {
    deviceStorage.setItem(KEY, '1');
  } catch {
    // A abertura só volta a aparecer.
  }
}

/** O final já lido desta história: fechar o jogo no meio dele não o perde (SPEC-036 §6). */
export function endingTold(seed: number): boolean {
  try {
    return deviceStorage.getItem(TOLD_KEY) === String(seed);
  } catch {
    return true;
  }
}

export function markEndingTold(seed: number): void {
  try {
    deviceStorage.setItem(TOLD_KEY, String(seed));
  } catch {
    // O final só volta a aparecer.
  }
}

function faced(): readonly string[] {
  try {
    const saved: unknown = JSON.parse(deviceStorage.getItem(FACED_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export const hasFaced = (enemy: EnemyId): boolean => faced().includes(enemy);

export function markFaced(enemy: EnemyId): void {
  if (hasFaced(enemy)) return;
  try {
    deviceStorage.setItem(FACED_KEY, JSON.stringify([...faced(), enemy]));
  } catch {
    // O chefe só se apresenta de novo.
  }
}
