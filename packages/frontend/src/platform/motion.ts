/**
 * Movimento reduzido (SPEC-016 §2.5): a escolha da pessoa vence o sistema. O resultado
 * fica em `<html data-motion>`, lido pelo CSS e por quem anima em JavaScript.
 */

import type { ReducedMotionChoice } from '@ttt/shared/contracts';

const QUERY = '(prefers-reduced-motion: reduce)';
const system = (): MediaQueryList | null => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null);

let choice: ReducedMotionChoice = 'auto';
let watching = false;

function write(): void {
  const reduce = choice === 'on' || (choice === 'auto' && system()?.matches === true);
  document.documentElement.dataset.motion = reduce ? 'reduce' : 'full';
}

export function applyMotion(next: ReducedMotionChoice): void {
  choice = next;
  write();
  if (watching) return;
  watching = true;
  system()?.addEventListener?.('change', write);
}

export function motionReduced(): boolean {
  const applied = typeof document === 'undefined' ? undefined : document.documentElement.dataset.motion;
  return applied === undefined ? system()?.matches === true : applied === 'reduce';
}
