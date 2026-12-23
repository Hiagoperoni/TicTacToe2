/** Bancas da loja (SPEC-023 §2.5): toldo com o nome e as cartas embaixo. */

import type { ReactNode } from 'react';
import type { StallId } from '@ttt/shared/contracts';
import { Grid } from '../characters/grid';
import { palette } from '../characters/palette';
import { PixelSprite } from '../characters/PixelSprite';
import type { Sprite } from '../characters/types';
import { useT } from '../i18n/use-i18n';

/** Barraca de feira: a mesma do mapa, em tamanho de retrato. */
const BOOTH: Sprite<'item'> = (() => {
  const g = new Grid(24).rect(3, 9, 2, 13, 'B').rect(19, 9, 2, 13, 'B').rect(2, 14, 20, 8, 'O').rect(2, 14, 20, 2, 'o').rect(2, 21, 20, 1, 'B');
  for (let i = 0; i < 6; i++) g.rect(i * 4, 3, 4, 7 + (i % 2), i % 2 === 0 ? 'r' : 'w').rect(i * 4, 3, 4, 1, i % 2 === 0 ? 'p' : 'w').rect(i * 4, 9 + (i % 2), 4, 1, i % 2 === 0 ? 'R' : 's');
  g.rect(9, 11, 5, 3, 'g').rect(10, 10, 3, 1, 'g').rect(13, 12, 1, 2, 'G').rect(6, 17, 12, 1, 'B').rect(6, 19, 12, 1, 'B');
  return { palette: palette('BOorwRspgG'), poses: { item: g.rows } };
})();

export const StallArt = () => <PixelSprite sprite={BOOTH} pose="item" />;

export function Stall({ id, children }: { readonly id: StallId; readonly children: ReactNode }) {
  const t = useT();
  return (
    <section className={`stall stall--${id}`} aria-labelledby={`stall-${id}`} data-testid={`stall-${id}`}>
      <header className="stall__awning">
        <h3 id={`stall-${id}`}>{t(`stall.${id}.name`)}</h3>
        <p>{t(`stall.${id}.text`)}</p>
      </header>
      <div className="shop-cards">{children}</div>
    </section>
  );
}
