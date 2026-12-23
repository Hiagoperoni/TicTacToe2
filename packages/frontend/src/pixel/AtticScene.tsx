/** Cenário de fundo, desenhado no tamanho da janela em múltiplo inteiro de pixel (SPEC-022 §2.1). */

import { useEffect, useRef } from 'react';
import { drawAttic, type Light } from './attic';

/** Quantos px de tela cada pixel do jogo ocupa. O CSS usa a mesma regra em `--u`. */
export const PIXEL_WIDE = '(min-width: 1100px) and (min-height: 700px)';

export function AtticScene({ light }: { readonly light: Light }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const size = window.matchMedia?.(PIXEL_WIDE).matches ? 3 : 2;
      const [width, height] = [Math.ceil(window.innerWidth / size), Math.ceil(window.innerHeight / size)];
      const target = canvas.current;
      if (target === null) return;
      target.style.width = `${width * size}px`;
      target.style.height = `${height * size}px`;
      drawAttic(width, height, light).paint(target);
    };
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, [light]);
  return <canvas ref={canvas} className="attic" aria-hidden="true" />;
}
