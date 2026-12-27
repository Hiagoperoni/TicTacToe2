/**
 * Estatísticas locais contra a IA (SPEC-005 · extraído do App na SPEC-008 A4 para o
 * App caber no limite de 300 linhas). Persistência pela `PreferencesPort`.
 */

import { useCallback, useState } from 'react';
import type { LocalStats, PreferencesPort, RuleSet } from '@ttt/shared/contracts';

export type StatsOutcome = 'win' | 'loss' | 'draw';

export function nextStats(prev: LocalStats, outcome: StatsOutcome): LocalStats {
  const currentStreak = outcome === 'win' ? prev.currentStreak + 1 : outcome === 'draw' ? prev.currentStreak : 0;
  return {
    wins: prev.wins + (outcome === 'win' ? 1 : 0),
    losses: prev.losses + (outcome === 'loss' ? 1 : 0),
    draws: prev.draws + (outcome === 'draw' ? 1 : 0),
    currentStreak,
    bestStreak: Math.max(prev.bestStreak, currentStreak),
  };
}

export function useLocalStats(port: PreferencesPort, rules?: RuleSet) {
  const [stats, setStats] = useState<LocalStats>(() => port.loadStats(rules));
  const record = useCallback(
    (outcome: StatsOutcome) =>
      setStats((prev) => {
        const next = nextStats(prev, outcome);
        port.saveStats(next, rules);
        return next;
      }),
    [port, rules],
  );
  return { stats, record };
}
