/** Guarda a ação que largaria uma partida em andamento até o jogador confirmar. */

import { useEffect, useState } from 'react';

export interface Leave {
  readonly asking: boolean;
  /** Faz já, ou pergunta antes quando há o que perder. */
  readonly ask: (action: () => void) => void;
  readonly stay: () => void;
  readonly go: () => void;
}

export function useLeave(atStake: boolean): Leave {
  const [pending, setPending] = useState<{ readonly action: () => void } | null>(null);
  // A partida acabou com a pergunta aberta: não há mais o que abandonar.
  useEffect(() => {
    if (!atStake) setPending(null);
  }, [atStake]);
  return {
    asking: pending !== null && atStake,
    ask: (action) => (atStake ? setPending({ action }) : action()),
    stay: () => setPending(null),
    go: () => {
      setPending(null);
      pending?.action();
    },
  };
}
