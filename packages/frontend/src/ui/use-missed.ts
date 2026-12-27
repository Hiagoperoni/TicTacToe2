/** Toque fora do lugar: o quadrante certo pisca e o leitor de tela ouve onde jogar (SPEC-036 §6 e §9). */

import { useEffect, useState } from 'react';
import type { GameState } from '@ttt/shared/domain';
import { announce } from '../a11y/announcer';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';

export function useMissed(state: GameState): { readonly missed: 'a' | 'b' | undefined; readonly miss: () => void } {
  const t = useT();
  const [count, setCount] = useState(0);
  useEffect(() => setCount(0), [state]);
  return {
    missed: count === 0 ? undefined : count % 2 === 0 ? 'a' : 'b',
    miss: () => {
      setCount((n) => n + 1);
      announce(state.activeBoard === null ? t('hint.free') : t('hint.playIn', { quadrant: quadrantName(t, state.activeBoard) }));
    },
  };
}
