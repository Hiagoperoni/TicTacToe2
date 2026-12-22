/**
 * Dica da luta (SPEC-014 I18): aparece com o mouse em cima, no toque ou com o foco do
 * teclado. Fica presa à linha que a contém (`.tip-row`), então nunca sai da tela.
 */

import { useId, useState, type ReactNode } from 'react';

export interface TipProps {
  readonly title: string;
  readonly lines: readonly string[];
  readonly className?: string;
  readonly children: ReactNode;
}

export function Tip({ title, lines, className = '', children }: TipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span
      className={`tip-host ${className}`}
      aria-describedby={open ? id : undefined}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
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
