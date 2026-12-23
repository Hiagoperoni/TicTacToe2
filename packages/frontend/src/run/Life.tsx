/** Vida da run em corações, como na luta. */

import { PixelSprite } from '../characters/PixelSprite';
import { useT } from '../i18n/use-i18n';
import { HEART } from '../pixel/hud-sprites';

export function Life({ now, max }: { readonly now: number; readonly max: number }) {
  const t = useT();
  return (
    <span className="life" role="img" aria-label={t('battle.playerLife', { now, max })} data-testid="run-life" data-life={now}>
      {Array.from({ length: max }, (_, i) => <PixelSprite key={i} sprite={HEART} pose={i < now ? 'full' : 'lost'} className="life__heart" />)}
    </span>
  );
}
