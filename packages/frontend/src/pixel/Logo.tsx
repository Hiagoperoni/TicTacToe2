/** Logo (SPEC-022 §2.8): as palavras em letra de pixel e o X de tinta, igual em toda língua. */

import { PixelSprite } from '../characters/PixelSprite';
import type { Sprite } from '../characters/types';
import { useT } from '../i18n/use-i18n';

const SIZE = 42;
const ARM = 34;
const THICK = 7;

/** X em diagonal, com brilho, sombra de papel e pingos. */
function inkRows(): readonly string[] {
  const grid = Array.from({ length: SIZE }, () => Array<string>(SIZE).fill('.'));
  const put = (x: number, y: number, w: number, h: number, c: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (grid[j]?.[i] !== undefined) grid[j]![i] = c;
  };
  const arms = (x: number, y: number, c: string, thick: number) => {
    for (let i = 0; i <= ARM - THICK; i++) {
      put(x + i, y + i, thick, thick, c);
      put(x + ARM - THICK - i, y + i, thick, thick, c);
    }
  };
  arms(4, 2, 's', THICK);
  arms(2, 0, 'k', THICK);
  // O veio passa pelo miolo de cada braço: os dois se cruzam no centro do X.
  const core = (THICK - 1) / 2;
  for (let i = 0; i <= ARM - THICK; i++) {
    put(2 + core + i, core + i, 1, 1, 'l');
    put(2 + ARM - THICK - i + core, core + i, 1, 1, 'l');
  }
  for (const [x, y, w, h] of [[3, 34, 3, 5], [30, 34, 3, 8], [34, 34, 2, 4], [38, 2, 2, 2], [0, 28, 2, 2], [39, 25, 3, 3]] as const) put(x, y, w, h, 'k');
  return grid.map((row) => row.join(''));
}

const INK_X: Sprite<'ink'> = {
  palette: { k: 'var(--px-ink)', l: 'var(--px-lilac)', s: 'var(--px-paper2)' },
  poses: { ink: inkRows() },
};

export function Logo() {
  const name = useT()('app.name');
  const cut = name.lastIndexOf(' ');
  const last = name.slice(cut + 1);
  return (
    <h1 className="logo">
      <span className="ttt-visually-hidden">{name}</span>
      <span className="logo__art" aria-hidden="true" dir="ltr">
        <span className="logo__top">{name.slice(0, cut)}</span>
        <PixelSprite sprite={INK_X} pose="ink" className="logo__x" />
        {/* Em português o nome acaba no próprio X desenhado. */}
        {last === 'X' ? null : <span className="logo__last">{last}</span>}
      </span>
    </h1>
  );
}
