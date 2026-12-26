/** Desenho em pixel art como SVG: nítido em qualquer tamanho e sem arquivo de imagem. */

import { memo } from 'react';
import type { Sprite } from './types';

export interface PixelSpriteProps<Pose extends string> {
  readonly sprite: Sprite<Pose>;
  readonly pose: Pose;
  readonly className?: string;
}

/** Vizinhos da mesma cor viram um retângulo só: menos nós e nenhuma fresta. */
function runsOf(rows: readonly string[]): { readonly x: number; readonly y: number; readonly width: number; readonly color: string }[] {
  return rows.flatMap((row, y) => Array.from(row.matchAll(/([^.])\1*/g), (m) => ({ x: m.index, y, width: m[0].length, color: m[1]! })));
}

function PixelSpriteView<Pose extends string>({ sprite, pose, className = '' }: PixelSpriteProps<Pose>) {
  return (
    <svg className={`pixel-sprite ${className}`} viewBox={`0 0 ${sprite.poses[pose].length} ${sprite.poses[pose].length}`} shapeRendering="crispEdges" aria-hidden="true" data-pose={pose}>
      {/* O grupo deixa o CSS mover o desenho inteiro com um nó só. */}
      <g>
        {runsOf(sprite.poses[pose]).map(({ x, y, width, color }) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={width} height={1} style={{ fill: sprite.palette[color] }} />
        ))}
      </g>
    </svg>
  );
}

export const PixelSprite = memo(PixelSpriteView) as typeof PixelSpriteView;
