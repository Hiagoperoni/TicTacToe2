/**
 * Avisos para leitor de tela (SPEC-016 §2.5): uma frase por acontecimento, na ordem.
 * As frases entram em uma única região viva; quem narra o jogo chama `announce`.
 */

import { useSyncExternalStore } from 'react';

interface Line {
  readonly id: number;
  readonly text: string;
}

/** Frases antigas saem do DOM; o leitor só fala o que entra. */
const KEPT = 8;

let lines: readonly Line[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

export function announce(...texts: readonly string[]): void {
  if (texts.length === 0) return;
  lines = [...lines, ...texts.map((text) => ({ id: ++lastId, text }))].slice(-KEPT);
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const read = () => lines;

export function Announcer() {
  const shown = useSyncExternalStore(subscribe, read, read);
  return (
    <div className="ttt-visually-hidden" role="log" aria-live="polite" aria-relevant="additions" data-testid="announcer" data-live>
      {shown.map((line) => (
        <p key={line.id}>{line.text}</p>
      ))}
    </div>
  );
}
