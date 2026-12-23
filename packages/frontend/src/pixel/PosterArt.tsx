/** Fundo do cartaz da campanha, do tamanho exato do botão. */

import { useEffect, useRef } from 'react';
import { PIXEL_WIDE } from './AtticScene';
import { drawPoster } from './poster-art';

/** Largura de um retrato com a sua folga, em pixels de tela. */
const SIDE = 62;

export function PosterArt() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current!;
    const box = target.parentElement!;
    const draw = () => {
      const u = window.matchMedia?.(PIXEL_WIDE).matches ? 3 : 2;
      const [width, height] = [Math.ceil(box.clientWidth / u), Math.ceil(box.clientHeight / u)];
      if (width === 0 || height === 0) return;
      drawPoster(width, height, Math.round(SIDE / u)).paint(target);
      target.style.width = `${width * u}px`;
      target.style.height = `${height * u}px`;
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const watcher = new ResizeObserver(draw);
    watcher.observe(box);
    return () => watcher.disconnect();
  }, []);
  return <canvas ref={canvas} className="menu-hero__art" aria-hidden="true" />;
}
