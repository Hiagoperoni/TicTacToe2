/**
 * Adaptador Web de hápticos (SPEC-005 A1) via `navigator.vibrate`.
 */

import type { HapticEvent, HapticsPort } from '@ttt/shared/contracts';

const PATTERN_BY_EVENT: Readonly<Record<HapticEvent, number | readonly number[]>> = {
  tap: 8,
  confirm: 14,
  quadrantWin: [18, 28, 24],
  victory: [24, 40, 36, 40, 50],
  error: [22, 24, 22],
};

export function createWebHaptics(isEnabled: () => boolean): HapticsPort {
  return {
    trigger: (event) => {
      if (!isEnabled()) return;
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      try {
        const pattern = PATTERN_BY_EVENT[event];
        navigator.vibrate(typeof pattern === 'number' ? pattern : [...pattern]);
      } catch {
        // Ignora silenciosamente navegadores que restringem vibrate.
      }
    },
  };
}
