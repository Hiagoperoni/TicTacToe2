/** Seta de pontos da casa jogada até o quadrante que ela escolhe (SPEC-026 §2.5). */

import { useLayoutEffect, useState } from 'react';

export interface RouteProps {
  readonly from: string;
  readonly to: string;
  /** Seta de tentativa errada. */
  readonly bad?: boolean;
}

interface Seat { readonly a: DOMRect; readonly b: DOMRect }

const STEP = 13;
const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const box = (r: DOMRect) => ({ left: r.left, top: r.top, width: r.width, height: r.height });

export function Route({ from, to, bad = false }: RouteProps) {
  const [seat, setSeat] = useState<Seat | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const [a, b] = [document.querySelector(from), document.querySelector(to)];
      setSeat(a === null || b === null ? null : { a: a.getBoundingClientRect(), b: b.getBoundingClientRect() });
    };
    measure();
    const timer = setTimeout(measure, 350);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [from, to]);
  if (seat === null) return null;

  const [a, b] = [centre(seat.a), centre(seat.b)];
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  // Sai da beirada da casa, para não cobrir a peça.
  const start = seat.a.width * 0.6;
  const dots = Math.max(0, Math.floor((Math.hypot(dx, dy) - start - STEP) / STEP));
  const point = (d: number) => ({ left: a.x + (dx * d) / Math.hypot(dx, dy), top: a.y + (dy * d) / Math.hypot(dx, dy) });
  return (
    <div className="route" data-testid="route" data-bad={bad ? 'true' : undefined} aria-hidden="true">
      <span className="route__end" style={box(seat.b)} />
      <span className="route__start" style={box(seat.a)} />
      {Array.from({ length: dots }, (_, i) => <i key={i} style={{ ...point(start + i * STEP), animationDelay: `${200 + i * 45}ms` }} />)}
      {dots === 0 ? null : <b style={{ left: b.x, top: b.y, rotate: `${Math.atan2(dy, dx)}rad`, animationDelay: `${200 + dots * 45}ms` }} />}
    </div>
  );
}
