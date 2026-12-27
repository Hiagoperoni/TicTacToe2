/** Guarda a ação que largaria uma partida em andamento até o jogador confirmar. */

import { useState } from 'react';

export interface Leave {
  readonly asking: boolean;
  /** Faz já, ou pergunta antes quando há o que perder. */
  readonly ask: (action: () => void) => void;
  readonly stay: () => void;
  readonly go: () => void;
}

export function useLeave(atStake: boolean): Leave {
  const [pending, setPending] = useState<{ readonly action: () => void } | null>(null);
  return {
    asking: pending !== null,
    ask: (action) => (atStake ? setPending({ action }) : action()),
    stay: () => setPending(null),
    go: () => {
      setPending(null);
      pending?.action();
    },
  };
}
