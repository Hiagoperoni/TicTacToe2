/** Movimento das técnicas e do golpe do chefe (SPEC-014 I17 · SPEC-019 I7): o quadrante mostra o que mudou. */

import type { StrikePlan } from '@ttt/shared/contracts';
import { motionReduced } from '../platform/motion';

const DURATION = 620;
const EASING = 'cubic-bezier(0.2, 0, 0, 1)';

export function animateTechnique(root: HTMLElement | null, use: StrikePlan): void {
  if (root === null || motionReduced()) return;
  const find = (board: number) => root.querySelector<HTMLElement>(`.ttt-quadrant[data-board="${board}"]`);
  const run = (el: HTMLElement | null, from: string, mid?: string) => {
    const frames = [from, ...(mid === undefined ? [] : [mid]), 'none'].map((transform) => ({ transform, zIndex: 3 }));
    // jsdom e navegadores antigos não têm `animate`; o tabuleiro já está certo sem ele.
    el?.animate?.(frames, { duration: DURATION, easing: EASING });
  };
  if (use.id === 'nibble') {
    // A casa já está vazia: a mordida balança em volta dela.
    run(root.querySelector<HTMLElement>(`.ttt-cell[data-board="${use.board}"][data-cell="${use.cell}"]`), 'scale(1.5) rotate(-14deg)', 'scale(0.6) rotate(12deg)');
  } else if (use.id === 'redirect') run(find(use.board), 'translateY(-26px) scale(1.06)', 'translateY(5px) scale(0.97)');
  else if (use.id === 'erase') run(find(use.board), 'scale(1.14, 0.2)', 'translateX(-10px) scaleX(0.94)');
  else if (use.id === 'swap') {
    const [a, b] = [find(use.a), find(use.b)];
    if (a === null || b === null) return;
    const [ra, rb] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
    const [dx, dy] = [rb.left - ra.left, rb.top - ra.top];
    run(a, `translate(${dx}px, ${dy}px)`);
    run(b, `translate(${-dx}px, ${-dy}px)`);
  } else if (use.id === 'rotate') run(find(use.board), 'rotate(-90deg)', 'rotate(-40deg) scale(0.86)');
  else run(find(use.board), 'perspective(600px) rotateY(180deg)', 'perspective(600px) rotateY(90deg) scale(1.08)');
}
