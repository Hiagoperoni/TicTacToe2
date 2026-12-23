/** Teclado para os testes: jsdom não move o Tab nem aciona botão com Enter. */

import { fireEvent } from '@testing-library/react';
import { focusablesIn } from '../../src/a11y/focus';

export function press(key: string, options: { readonly shiftKey?: boolean } = {}): void {
  const from = document.activeElement ?? document.body;
  const allowed = fireEvent.keyDown(from, { key, ...options });
  if (!allowed) return;
  if (key === 'Enter' && from instanceof HTMLButtonElement && !from.disabled) fireEvent.click(from);
  if (key !== 'Tab') return;
  const all = focusablesIn(document.body).filter((el) => el.closest('[inert]') === null);
  const at = all.indexOf(from as HTMLElement);
  // Fora da ordem (a tela em si, `tabindex="-1"`): segue do ponto em que o foco está.
  const after = all.findIndex((el) => (from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0);
  const next = options.shiftKey === true ? at - 1 : at >= 0 ? at + 1 : Math.max(0, after);
  all[(next + all.length) % all.length]?.focus();
}

/** Anda com Tab até o elemento; falha se ele não estiver no caminho. */
export function tabTo(testId: string): void {
  for (let i = 0; i < 150; i += 1) {
    if (document.activeElement?.getAttribute('data-testid') === testId) return;
    press('Tab');
  }
  throw new Error(`o Tab nunca chega em ${testId}`);
}

const place = (el: Element): [number, number] => {
  const [b, c] = [Number(el.getAttribute('data-board')), Number(el.getAttribute('data-cell'))];
  return [Math.floor(b / 3) * 3 + Math.floor(c / 3), (b % 3) * 3 + (c % 3)];
};

/** Com Tab até o tabuleiro e setas até a célula. */
export function walkTo(cell: Element): void {
  for (let i = 0; i < 60 && document.activeElement?.classList.contains('ttt-cell') !== true; i += 1) press('Tab');
  const [row, col] = place(cell);
  for (let i = 0; i < 20 && document.activeElement !== cell; i += 1) {
    const [r, c] = place(document.activeElement!);
    press(r < row ? 'ArrowDown' : r > row ? 'ArrowUp' : c < col ? 'ArrowRight' : 'ArrowLeft');
  }
  if (document.activeElement !== cell) throw new Error('as setas não chegam na célula');
}
