/** Mostruário dos desenhos de cena, só no ambiente de desenvolvimento: `/?lab=art`. */

import { PIECES } from '../battle/fx/set-pieces';
import { TOOLS } from '../battle/fx/tools';
import { ENEMY_SPRITES } from '../characters/enemies';
import { HERO_BODY } from '../characters/hero-body';
import { PixelSprite } from '../characters/PixelSprite';
import type { Sprite } from '../characters/types';

export function Art() {
  const all: [string, Sprite<string>][] = [['ana', HERO_BODY as Sprite<string>], ...Object.entries(ENEMY_SPRITES), ...Object.entries(TOOLS), ...Object.entries(PIECES)];
  return (
    <div className="lab-art-sheet" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 6, background: '#c9b48f', minHeight: '100vh', alignContent: 'flex-start' }}>
      <style>{'.lab-art-sheet svg { width: 146px; height: 146px; border: 0; border-radius: 0; background: none; box-shadow: none }'}</style>
      {all.flatMap(([id, sprite]) => Object.keys(sprite.poses).map((pose) => (
        <figure key={id + pose} style={{ margin: 0, width: 150, font: '11px monospace' }}>
          <PixelSprite sprite={sprite} pose={pose} className="lab-art" />
          <figcaption>{`${id} ${pose}`}</figcaption>
        </figure>
      )))}
    </div>
  );
}
