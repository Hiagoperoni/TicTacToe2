/**
 * Camada Canvas 2D leve (60 FPS) para partículas discretas de celebração
 * na conquista de quadrante e vitória global (SPEC-005 A4).
 */

import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

export interface FxCanvasProps {
  readonly burstKey: number;
  readonly boardIndex: number | null;
  readonly color: string;
  readonly intensity?: 'quadrant' | 'victory';
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

export function FxCanvas({ burstKey, boardIndex, color, intensity = 'quadrant' }: FxCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (burstKey === 0 || prefersReducedMotion()) return;
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (ctx === null) return;

    const width = canvas.clientWidth || 360;
    const height = canvas.clientHeight || 360;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const originX =
      boardIndex === null ? width / 2 : ((boardIndex % 3) + 0.5) * (width / 3);
    const originY =
      boardIndex === null ? height / 2 : (Math.floor(boardIndex / 3) + 0.5) * (height / 3);
    const count = intensity === 'victory' ? 28 : 14;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (i % 3) * 0.14;
      const speed = (intensity === 'victory' ? 2.6 : 1.7) + (i % 4) * 0.55;
      particlesRef.current.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: intensity === 'victory' ? 4 : 3,
        alpha: 0.9,
        color,
      });
    }

    if (rafRef.current !== null) return;

    const tick = () => {
      const target = canvasRef.current;
      const context = target === null ? null : target.getContext('2d');
      if (target === null || context === null) {
        rafRef.current = null;
        return;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.alpha -= 0.032;
        if (p.alpha > 0.02) {
          context.globalAlpha = p.alpha;
          context.fillStyle = p.color;
          context.beginPath();
          context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          context.fill();
          alive.push(p);
        }
      }
      context.globalAlpha = 1;
      particlesRef.current = alive;
      if (alive.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        context.clearRect(0, 0, width, height);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [burstKey, boardIndex, color, intensity]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return <canvas ref={canvasRef} className="fx-canvas" aria-hidden="true" data-testid="fx-canvas" />;
}
