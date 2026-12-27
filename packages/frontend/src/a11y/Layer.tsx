/**
 * Camada de tela cheia: enquanto está aberta, o que fica por baixo sai do Tab e do
 * leitor de tela (`inert`). Ao fechar, o foco volta para quem a abriu.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { focusLost, focusPlay } from './focus';

export function Layer({ className, children }: { readonly className: string; readonly children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [opener] = useState(() => document.activeElement);
  useEffect(() => {
    const layer = root.current!;
    const covered = Array.from(layer.parentElement?.children ?? []).filter(
      (el) => el !== layer && !el.hasAttribute('inert') && !el.hasAttribute('data-live'),
    );
    covered.forEach((el) => el.setAttribute('inert', ''));
    return () => {
      covered.forEach((el) => el.removeAttribute('inert'));
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
      if (focusLost()) focusPlay();
    };
  }, [opener]);
  return <div ref={root} className={className}>{children}</div>;
}
