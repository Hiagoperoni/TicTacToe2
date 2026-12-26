/** O desenho do mapa (SPEC-023 §2.7). Tocar num ponto também escolhe; os botões ao lado dizem tudo. */

import { useEffect, useRef, type MouseEvent } from 'react';
import type { MapView } from '@ttt/shared/contracts';
import { sfx } from '../audio/foley';
import { PIXEL_WIDE } from '../pixel/AtticScene';
import { drawMapArt, layoutOf } from '../pixel/map-art';
import { PageLight } from '../pixel/PageLight';

export interface MapPictureProps {
  readonly view: MapView;
  readonly resting: boolean;
  readonly chosen: number | null;
  /** Dona Ana está indo ao ponto escolhido; avisa quando chega. */
  readonly walking?: boolean;
  readonly onArrive?: () => void;
  readonly onPick: (choice: number) => void;
}

const unit = (): number => (window.matchMedia?.(PIXEL_WIDE).matches ? 3 : 2);
/** Até onde um toque ainda conta como sendo no ponto, em pixels do jogo. */
const REACH = 24;

/** Passos da caminhada e quanto dura cada um. */
const STEPS = 16;
const STEP_MS = 42;

export function MapPicture({ view, resting, chosen, walking = false, onArrive, onPick }: MapPictureProps) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = () => {
    // O observador ainda pode avisar uma última vez depois que o mapa saiu da tela.
    const { clientWidth, clientHeight } = frame.current ?? { clientWidth: 0, clientHeight: 0 };
    return [Math.floor(clientWidth / unit()), Math.floor(clientHeight / unit())] as const;
  };

  useEffect(() => {
    const draw = () => {
      const [width, height] = size();
      if (width === 0 || height === 0 || canvas.current === null) return;
      drawMapArt({ view, resting, chosen }, width, height).paint(canvas.current);
      canvas.current.style.width = `${width * unit()}px`;
      canvas.current.style.height = `${height * unit()}px`;
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const watcher = new ResizeObserver(draw);
    watcher.observe(frame.current!);
    return () => watcher.disconnect();
  }, [view, resting, chosen]);

  useEffect(() => {
    if (!walking) return;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      if (step > STEPS) {
        clearInterval(timer);
        onArrive?.();
        return;
      }
      if (step % 4 === 1) sfx('tap', { pitch: step % 8 === 1 ? 1 : 1.15 });
      if (canvas.current !== null) drawMapArt({ view, resting, chosen, walk: step / STEPS }, ...size()).paint(canvas.current);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [walking]);

  const pick = (event: MouseEvent) => {
    if (walking) return;
    const box = frame.current!.getBoundingClientRect();
    const [x, y] = [(event.clientX - box.left) / unit(), (event.clientY - box.top) / unit()];
    const { choices } = layoutOf(view, resting, ...size());
    const [near] = choices.map((p, i) => ({ i, far: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.far - b.far);
    if (near !== undefined && near.far <= REACH) onPick(near.i);
  };

  return (
    <div ref={frame} className="map-picture" aria-hidden="true" onClick={pick}>
      <canvas ref={canvas} />
      <PageLight scene="desk" />
    </div>
  );
}
