/**
 * Inclinação 3D sutil do tabuleiro seguindo o ponteiro (SPEC-012 A5).
 * Escreve `--tx`/`--ty` ∈ [-1, 1] no elemento; o CSS converte em ≤ 3° de rotação
 * e desloca a sombra no chão no sentido oposto (contra-movimento de ~25%).
 * Desligada em toque, sem hover fino e com movimento reduzido.
 */

import { useCallback, useRef } from 'react';
import { motionReduced } from '../../platform/motion';

function media(query: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
}

export function tiltEnabled(): boolean {
  return media('(hover: hover) and (pointer: fine)') && !motionReduced();
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function useTilt(): (el: HTMLElement | null) => void {
  const cleanupRef = useRef<(() => void) | null>(null);

  return useCallback((el: HTMLElement | null) => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    if (el === null || !tiltEnabled()) return;

    let frame: number | null = null;
    let next = { x: 0, y: 0 };
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
    const write = () => {
      frame = null;
      el.style.setProperty('--tx', next.x.toFixed(3));
      el.style.setProperty('--ty', next.y.toFixed(3));
    };
    const schedule = (x: number, y: number) => {
      next = { x, y };
      if (raf === null) return write();
      if (frame === null) frame = raf(write);
    };
    const onMove = (event: Event) => {
      const e = event as PointerEvent;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      schedule(clamp(((e.clientX - r.left) / r.width) * 2 - 1), clamp(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const onLeave = () => schedule(0, 0);

    el.dataset.tilt = 'on';
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    cleanupRef.current = () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      delete el.dataset.tilt;
    };
  }, []);
}
