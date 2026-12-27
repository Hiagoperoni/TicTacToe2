/** Foco do teclado (SPEC-016 §2.5): para onde vai ao trocar de tela e ao fechar um diálogo. */

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea, [tabindex="0"]';

export const focusablesIn = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.tabIndex >= 0);

export const focusLost = (): boolean => document.activeElement === null || document.activeElement === document.body;

/** O primeiro que não está coberto por outra camada. */
const open = (root: ParentNode, selector: string): HTMLElement | undefined =>
  Array.from(root.querySelectorAll<HTMLElement>(selector)).find((el) => el.closest('[inert]') === null);

/** Casa do tabuleiro que recebe o Tab; na falta dela, a própria tela. */
export function focusPlay(root: ParentNode = document): void {
  const target = open(root, '.ttt-cell[tabindex="0"]') ?? open(root, '[data-screen]');
  target?.focus({ preventScroll: true });
}

/** Tela que acabou de abrir recebe o foco, e o leitor de tela diz o nome dela. */
export function useScreenFocus<T extends HTMLElement>(): RefObject<T> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const screen = ref.current;
    if (screen !== null && !screen.contains(document.activeElement)) screen.focus({ preventScroll: true });
  }, []);
  return ref;
}

/** Foco não morre com o botão usado: se ele sumiu ou travou, volta para a tela. */
export function useKeepFocus(ref: RefObject<HTMLElement>, change: unknown): void {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (focusLost() || document.activeElement?.matches(':disabled') === true) ref.current?.focus({ preventScroll: true });
  }, [change, ref]);
}
