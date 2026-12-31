/** Cenário de fundo, desenhado no tamanho da janela em múltiplo inteiro de pixel (SPEC-022 §2.1). */

import { useEffect, useRef } from 'react';
import { drawAttic, drawDesk, drawStall, type Light } from './attic';
import type { Area } from './places/place-art';
import type { Place } from './places/places';
import { useSky } from './sky';

/** Quantos px de tela cada pixel do jogo ocupa. O CSS usa a mesma regra em `--u`. */
export const PIXEL_WIDE = '(min-width: 1100px) and (min-height: 700px)';

/** `attic` é o sótão da entrada; `desk`, a mesa vista de perto na luta; `stall`, a mesa da loja. */
const SCENES = { attic: drawAttic, desk: drawDesk, stall: drawStall } as const;

/** Dia no tema claro, noite no escuro. */
export const lightNow = (): Light => (document.documentElement.dataset['theme'] === 'dark' ? 'night' : 'day');

/** Respiro em volta de cada peça da tela, em pixels do jogo. */
const ROOM = 6;
/** O que a luta ocupa na tela: o tabuleiro e os painéis, irmãos do cenário. */
const busyAround = (canvas: HTMLElement, size: number): readonly Area[] =>
  Array.from(canvas.parentElement?.querySelectorAll(':scope > .battle__top, :scope > .battle__board, :scope > .me, :scope > .battle__panel') ?? []).map((part) => {
    // O palco é mais largo que o tabuleiro; a moldura passa da grade.
    const grid = part.querySelector('.ttt-board__grid');
    const room = grid === null ? ROOM : ROOM * 2;
    const { left, top, width, height } = (grid ?? part).getBoundingClientRect();
    return { x: left / size - room, y: top / size - room, w: width / size + room * 2, h: height / size + room * 2 };
  });

interface Props {
  readonly light?: Light;
  readonly scene?: keyof typeof SCENES;
  /** Só na luta: a mesa vira a do chefe (SPEC-040). */
  readonly place?: Place;
}

export function AtticScene({ light = lightNow(), scene = 'attic', place }: Props) {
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
      SCENES[scene](width, height, light, sky, place === undefined ? undefined : { place, busy: busyAround(target, size) }).paint(target);
    };
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    draw();
    // As peças da luta assentam depois da primeira pintura (letra que chega, recado que cresce).
    const watcher = place === undefined || typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
    canvas.current?.parentElement?.querySelectorAll(':scope > .battle__board, :scope > .battle__panel').forEach((part) => watcher?.observe(part));
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      watcher?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [light, scene, sky, place]);
  return <canvas ref={canvas} className="attic" aria-hidden="true" />;
}
