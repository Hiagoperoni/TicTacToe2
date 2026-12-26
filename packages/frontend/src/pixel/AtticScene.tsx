/** Cenário de fundo, desenhado no tamanho da janela em múltiplo inteiro de pixel (SPEC-022 §2.1). */

import { useEffect, useRef } from 'react';
import { drawAttic, drawDesk, drawStall, type Light } from './attic';
import { useSky } from './sky';

/** Quantos px de tela cada pixel do jogo ocupa. O CSS usa a mesma regra em `--u`. */
export const PIXEL_WIDE = '(min-width: 1100px) and (min-height: 700px)';

/** `attic` é o sótão da entrada; `desk`, a mesa vista de perto na luta; `stall`, a mesa da loja. */
const SCENES = { attic: drawAttic, desk: drawDesk, stall: drawStall } as const;

/** Dia no tema claro, noite no escuro. */
export const lightNow = (): Light => (document.documentElement.dataset['theme'] === 'dark' ? 'night' : 'day');

export function AtticScene({ light = lightNow(), scene = 'attic' }: { readonly light?: Light; readonly scene?: keyof typeof SCENES }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useSky();
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const size = window.matchMedia?.(PIXEL_WIDE).matches ? 3 : 2;
      const [width, height] = [Math.ceil(window.innerWidth / size), Math.ceil(window.innerHeight / size)];
      const target = canvas.current;
      if (target === null) return;
      target.style.width = `${width * size}px`;
      target.style.height = `${height * size}px`;
      SCENES[scene](width, height, light, sky).paint(target);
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
  }, [light, scene, sky]);
  return <canvas ref={canvas} className="attic" aria-hidden="true" />;
}
