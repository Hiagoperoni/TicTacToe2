/** Movimento das técnicas e do golpe do chefe (SPEC-014 I17): o quadrante mostra o que mudou. */

import type { TechniqueUse } from '@ttt/shared/contracts';

const DURATION = 620;
const EASING = 'cubic-bezier(0.2, 0, 0, 1)';

const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function animateTechnique(root: HTMLElement | null, use: TechniqueUse): void {
  if (root === null || reduced()) return;
  const find = (board: number) => root.querySelector<HTMLElement>(`.ttt-quadrant[data-board="${board}"]`);
  const run = (el: HTMLElement | null, from: string, mid?: string) => {
    const frames = [from, ...(mid === undefined ? [] : [mid]), 'none'].map((transform) => ({ transform, zIndex: 3 }));
    // jsdom e navegadores antigos não têm `animate`; o tabuleiro já está certo sem ele.
    el?.animate?.(frames, { duration: DURATION, easing: EASING });
  };
  if (use.id === 'swap') {
    const [a, b] = [find(use.a), find(use.b)];
    if (a === null || b === null) return;
    const [ra, rb] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
    const [dx, dy] = [rb.left - ra.left, rb.top - ra.top];
    run(a, `translate(${dx}px, ${dy}px)`);
    run(b, `translate(${-dx}px, ${-dy}px)`);
  } else if (use.id === 'rotate') run(find(use.board), 'rotate(-90deg)', 'rotate(-40deg) scale(0.86)');
  else run(find(use.board), 'perspective(600px) rotateY(180deg)', 'perspective(600px) rotateY(90deg) scale(1.08)');
}
