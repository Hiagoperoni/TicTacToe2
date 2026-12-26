/** Setas em um grupo de opções: andam e já escolhem, como em rádios nativos. */

import type { KeyboardEvent } from 'react';

const STEP: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function radioKeys(event: KeyboardEvent<HTMLElement>): void {
  const step = STEP[event.key];
  if (step === undefined) return;
  const all = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'));
  const at = all.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  event.preventDefault();
  const sideways = event.key === 'ArrowRight' || event.key === 'ArrowLeft';
  const mirrored = sideways && document.documentElement.dir === 'rtl' ? -step : step;
  const next = all[(at + mirrored + all.length) % all.length]!;
  next.focus();
  next.click();
}
