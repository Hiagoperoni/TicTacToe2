/** Janela sobre a tela (SPEC-016 §2.5): prende o foco, fecha com Esc e devolve o foco. */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { focusLost, focusPlay, focusablesIn } from './focus';

export interface DialogProps {
  /** `id` do título. */
  readonly labelledBy: string;
  readonly testId: string;
  /** Sem ela, a janela só fecha pelos próprios botões. */
  readonly onClose?: () => void;
  readonly outcome?: string;
  readonly className?: string;
  readonly children: ReactNode;
}

export function Dialog({ labelledBy, testId, onClose, outcome, className, children }: DialogProps) {
  const root = useRef<HTMLDivElement>(null);
  // Lido no primeiro desenho, antes de um `autoFocus` de dentro mudar o foco.
  const [opener] = useState(() => document.activeElement);
  const first = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const dialog = root.current!;
    // O `autoFocus` só vale na primeira vez; remontada, ou aberta por cima de outra que fecha, a janela volta a ele.
    if (dialog.contains(document.activeElement)) first.current = document.activeElement as HTMLElement;
    else (first.current ?? dialog.querySelector<HTMLElement>('[data-first]') ?? focusablesIn(dialog)[0] ?? dialog).focus();
    // O foco num botão lá de baixo puxava a rolagem: a janela abre sempre pelo título.
    for (const el of [dialog, ...Array.from(dialog.children)]) el.scrollTop = 0;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && close.current !== undefined) {
        event.stopImmediatePropagation();
        close.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const all = focusablesIn(dialog);
      const [start, last] = [all[0], all[all.length - 1]];
      const inside = dialog.contains(document.activeElement);
      const edge = event.shiftKey ? start : last;
      if (inside && document.activeElement !== edge && document.activeElement !== dialog) return;
      event.preventDefault();
      (event.shiftKey ? last : start)?.focus();
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) opener.focus({ preventScroll: true });
      // Quem abriu pode estar coberto (`inert`) e não aceitar o foco.
      if (focusLost()) focusPlay();
    };
  }, [opener]);

  return (
    <div ref={root} className={`modal-backdrop px-ui${className === undefined ? '' : ` ${className}`}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} data-testid={testId} data-outcome={outcome}>
      {children}
    </div>
  );
}
