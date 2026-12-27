/**
 * Dica da luta (SPEC-014 I18): aparece com o mouse em cima, no toque ou com o foco do
 * teclado; o segundo toque, ou um toque fora, fecha. Fica presa à linha que a contém (`.tip-row`), então nunca sai da tela.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export interface TipProps {
  readonly title: string;
  readonly lines: readonly string[];
  readonly className?: string;
  readonly children: ReactNode;
}

export function Tip({ title, lines, className = '', children }: TipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLSpanElement>(null);
  /** Como estava quando o dedo encostou: o foco abre antes de o toque terminar. `null` = mouse ou teclado. */
  const touched = useRef<boolean | null>(null);

  // A descrição é do controle, não da moldura: é ele que o leitor de tela lê.
  useEffect(() => {
    const control = host.current?.querySelector('button, [tabindex]');
    if (!open || control == null) return;
    control.setAttribute('aria-describedby', id);
    return () => control.removeAttribute('aria-describedby');
  }, [open, id]);
  // Aberta com o mouse, a dica não tem o foco: o Esc chega pela página.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  // Nem todo navegador tira o foco ao tocar fora.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!host.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return (
    <span
      ref={host}
      className={`tip-host ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onPointerDown={(e) => {
        touched.current = e.pointerType === 'mouse' ? null : open;
      }}
      onClick={() => {
        if (touched.current !== null) setOpen(!touched.current);
        touched.current = null;
      }}
    >
      {children}
      {open ? (
        <span id={id} role="tooltip" className="tip" data-testid="tip">
          <strong>{title}</strong>
          {lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      ) : null}
    </span>
  );
}
