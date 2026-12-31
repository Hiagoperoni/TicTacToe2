/** Luz do sol, da lua e do abajur sobre o papel, em continuação do cenário (SPEC-022 §2.3). */

import { useEffect, useRef } from 'react';
import { lightNow, PIXEL_WIDE } from './AtticScene';
import { pageLight, type Light, type SceneId } from './lights';
import { COLORS, RGB } from './palette';
import { useSky } from './sky';

interface Props {
  readonly scene: SceneId;
  readonly light?: Light;
  /** Peça dentro do pai que recebe a luz; sem ela, o pai inteiro. */
  readonly on?: string;
  /** Quanto o papel passa da peça, em pixels do jogo. */
  readonly bleed?: number;
}

/** Canto da peça dentro do pai, sem contar a animação de entrada. */
export function cornerIn(parent: HTMLElement, page: HTMLElement): readonly [number, number] {
  let [x, y] = [0, 0];
  for (let at: HTMLElement | null = page; at !== null && at !== parent; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return [x, y];
}

export function PageLight({ scene, light = lightNow(), on, bleed = 0 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useSky();
  useEffect(() => {
    const target = canvas.current;
    const parent = target?.parentElement;
    const page = on === undefined ? parent : parent?.querySelector<HTMLElement>(on);
    if (target === null || !parent || !page) return;
    let frame = 0;
    const draw = () => {
      const u = window.matchMedia?.(PIXEL_WIDE).matches ? 3 : 2;
      const outer = parent.getBoundingClientRect();
      const [left, top] = cornerIn(parent, page).map((v) => v - bleed * u) as [number, number];
      const area = {
        x: Math.round((outer.left + window.scrollX + left) / u),
        y: Math.round((outer.top + window.scrollY + top) / u),
        width: Math.ceil(page.clientWidth / u) + bleed * 2,
        height: Math.ceil(page.clientHeight / u) + bleed * 2,
      };
      const context = target.getContext('2d');
      if (area.width === 0 || area.height === 0 || context === null) return;
      target.width = area.width;
      target.height = area.height;
      target.style.width = `${area.width * u}px`;
      target.style.height = `${area.height * u}px`;
      target.style.left = `${left}px`;
      target.style.top = `${top}px`;
      const image = context.createImageData(area.width, area.height);
      pageLight(area, scene, { width: Math.ceil(window.innerWidth / u), height: Math.ceil(window.innerHeight / u) }, light, sky).forEach((color, i) => {
        image.data.set([...RGB[COLORS.indexOf(color)]!, 255], i * 4);
      });
      context.putImageData(image, 0, 0);
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    draw();
    const watcher = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    watcher?.observe(page);
    window.addEventListener('resize', later);
    return () => {
      cancelAnimationFrame(frame);
      watcher?.disconnect();
      window.removeEventListener('resize', later);
    };
  }, [scene, light, on, bleed, sky]);
  return <canvas ref={canvas} className="page-light" aria-hidden="true" />;
}
