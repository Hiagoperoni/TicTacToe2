/** Esc volta (ADR-018): só na tela de cima, sem janela aberta e se ninguém de dentro já usou a tecla. */

import { useEffect, useRef, type RefObject } from 'react';

export function useEscape(screen: RefObject<HTMLElement>, onEscape: () => void): void {
  const latest = useRef(onEscape);
  latest.current = onEscape;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const covered = screen.current === null || screen.current.closest('[inert]') !== null;
      if (covered || document.querySelector('[role="dialog"]') !== null) return;
      latest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);
}
