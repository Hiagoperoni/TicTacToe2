/** A camada das marcas, por cima da folha (SPEC-030 §2.3). */

import { useLayoutEffect, useRef } from 'react';
import { drawScar, type Scar } from './scars';

/** Pontos por lado do tabuleiro: o mesmo grão em qualquer tela. */
const GRAIN = 156;

/** `boardKey`: o tabuleiro trocou de lugar na tela, e a camada vai atrás. */
export function ScarLayer({ scars, boardKey }: { readonly scars: readonly Scar[]; readonly boardKey: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext?.('2d') ?? null;
    if (canvas === null || ctx === null) return;
    canvas.width = canvas.height = GRAIN;
    for (const scar of scars) drawScar(ctx, scar, GRAIN);
  }, [scars]);
  useLayoutEffect(() => {
    const [canvas, grid] = [ref.current, ref.current?.parentElement?.querySelector<HTMLElement>('.ttt-board__grid') ?? null];
    if (canvas === null || grid === null || typeof ResizeObserver === 'undefined') return;
    const follow = (): void => {
      let [x, y] = [0, 0];
      for (let el: HTMLElement | null = grid; el !== null && el !== canvas.parentElement; el = el.offsetParent as HTMLElement | null) [x, y] = [x + el.offsetLeft, y + el.offsetTop];
      Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${grid.offsetWidth}px`, height: `${grid.offsetHeight}px` });
    };
    const eye = new ResizeObserver(follow);
    [grid, canvas.parentElement!].forEach((el) => eye.observe(el));
    follow();
    return () => eye.disconnect();
  }, [boardKey]);
  return <canvas ref={ref} className="board-scars" data-testid="scars" data-count={scars.length} aria-hidden="true" />;
}
