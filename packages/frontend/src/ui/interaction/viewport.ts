/**
 * Detecção segura de viewport compacto para ergonomia adaptativa (PC vs Mobile).
 */

import { useEffect, useState } from 'react';

const COMPACT_QUERY = '(max-width: 680px)';

function readCompact(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(COMPACT_QUERY).matches;
}

export function useIsCompactViewport(): boolean {
  const [compact, setCompact] = useState<boolean>(readCompact);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(COMPACT_QUERY);
    const onChange = (event: MediaQueryListEvent) => setCompact(event.matches);
    setCompact(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return compact;
}
