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
      aria-describedby={open ? id : undefined}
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
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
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
