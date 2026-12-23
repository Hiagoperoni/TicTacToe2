/** A abertura aparece uma vez por aparelho (SPEC-017 §2.4). */

const KEY = 'ttt2:story:v1';

export function introSeen(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return true; // Sem armazenamento, melhor não repetir a cada visita.
  }
}

export function markIntroSeen(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // A abertura só volta a aparecer.
  }
}
