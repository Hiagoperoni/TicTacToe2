/** Um quadro da história em pixels, na abertura e nos finais. */

import { useEffect, useRef } from 'react';
import { STORY_HEIGHT, STORY_WIDTH } from '../pixel/story-art';
import type { Surface } from '../pixel/surface';

export function StoryScene({ id, draw }: { readonly id: string; readonly draw: () => Surface }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current !== null) draw().paint(canvas.current);
  }, [id]);
  return (
    <div className="story-scene" data-testid="story-scene" data-frame={id} aria-hidden="true">
      <canvas ref={canvas} width={STORY_WIDTH} height={STORY_HEIGHT} />
    </div>
  );
}
